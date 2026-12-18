import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  computeStreakWithFreeze,
  computeTopicGraphAndLayout,
  computeTopicMastery,
  evaluateBadges,
  pickNextBestStep,
} from '../../packages/shared/atlas.js';
import { MASTERY_WEIGHTS } from '../../packages/shared/constants.js';
import discover from '../stages/01-discover.js';
import parse from '../stages/02-parse.js';
import validate from '../stages/03-validate.js';

describe('Mastery Atlas — Math, Streak+Freeze, Layout Determinism & Badges', () => {
  it('computes weighted topic mastery 0-100 with MASTERY_WEIGHTS', () => {
    assert.deepEqual(MASTERY_WEIGHTS, {
      commands: 0.3,
      practice: 0.25,
      review: 0.25,
      tasks: 0.1,
      workflows: 0.1,
    });

    const totals = { commands: 10, practice: 4, review: 4, tasks: 5, workflows: 2 };
    assert.equal(computeTopicMastery(totals, {}), 0);
    assert.equal(
      computeTopicMastery(totals, {
        commands: 10,
        practice: 4,
        review: 4,
        tasks: 5,
        workflows: 2,
      }),
      100
    );
    // 50% commands (0.15) + 50% practice (0.125) + 0 review + 0 tasks + 0 workflows = 27.5% -> 28
    assert.equal(computeTopicMastery(totals, { commands: 5, practice: 2 }), 28);
  });

  it('computes streak across midnight, DST boundaries, and 1 freeze per 7 days', () => {
    // 3 consecutive days + 1-day gap bridged by freeze + 2 more days = 5 active days streak
    const dates = ['2026-03-04', '2026-03-05', '2026-03-07', '2026-03-08', '2026-03-09'];
    const res = computeStreakWithFreeze(dates, new Date('2026-03-09T23:59:00'));
    assert.equal(res.currentStreak, 5);
    assert.equal(res.freezesUsed, 1);
    assert.equal(res.freezeAvailable, false);

    // Second gap within 7 days cannot use another freeze
    const twoGaps = ['2026-03-02', '2026-03-04', '2026-03-05', '2026-03-07', '2026-03-08'];
    const res2 = computeStreakWithFreeze(twoGaps, new Date('2026-03-08T12:00:00'));
    assert.equal(res2.currentStreak, 4);
    assert.equal(res2.freezesUsed, 1);

    // Gap >= 7 days allows a second freeze
    const farApart = [
      '2026-02-20',
      '2026-02-22',
      '2026-02-23',
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-03',
      '2026-03-04',
    ];
    const res3 = computeStreakWithFreeze(farApart, new Date('2026-03-04T12:00:00'));
    assert.equal(res3.currentStreak, 11);
    assert.equal(res3.freezesUsed, 2);
  });

  it('produces identical force-layout coordinates across repeated runs', () => {
    const records = [
      { type: 'category', slug: 'linux', frontmatter: { name: 'Linux' } },
      { type: 'category', slug: 'git', frontmatter: { name: 'Git' } },
      { type: 'category', slug: 'ssh', frontmatter: { name: 'SSH' } },
      {
        type: 'command',
        slug: 'grep',
        frontmatter: {
          category: 'linux',
          difficulty: 'beginner',
          relatedCommands: ['git-grep', 'ssh'],
        },
        body: '### Q1\nA\n**Problem 1**\nB',
      },
      {
        type: 'command',
        slug: 'git-grep',
        frontmatter: { category: 'git', difficulty: 'intermediate', relatedCommands: ['grep'] },
        body: '',
      },
      {
        type: 'command',
        slug: 'ssh',
        frontmatter: { category: 'ssh', difficulty: 'beginner', relatedCommands: ['grep'] },
        body: '',
      },
    ];

    const first = computeTopicGraphAndLayout(records);
    const second = computeTopicGraphAndLayout(records);
    assert.deepEqual(first, second);
    assert.equal(first.edges.find((e) => e.source === 'git' && e.target === 'linux')?.weight, 2);
  });

  it('evaluates badge rules and next-best-step deterministically', () => {
    const badges = [
      { id: 'b1', rule: { metric: 'commandsViewed', threshold: 1 } },
      { id: 'b2', rule: { metric: 'topicMastery', topic: 'ssh', threshold: 75 } },
    ];
    const evaluated = evaluateBadges(badges, {
      commandsViewed: 3,
      topicMasteryMap: { ssh: 80 },
    });
    assert.equal(evaluated[0].unlocked, true);
    assert.equal(evaluated[1].unlocked, true);

    const step = pickNextBestStep(
      { slug: 'ssh', name: 'SSH', firstBeginnerCommand: 'ssh', practiceCommandSlug: 'ssh' },
      { dueReviewByTopic: { ssh: 2 }, viewedCommands: new Set() }
    );
    assert.equal(step.kind, 'review');
  });

  it('validator rejects badges.yaml with unknown metric or unknown topic', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ca-badges-val-'));
    try {
      await fs.mkdir(path.join(tmpDir, 'categories'), { recursive: true });
      await fs.writeFile(
        path.join(tmpDir, 'categories', 'linux.md'),
        '---\nslug: linux\nname: Linux\ndescription: Linux\nparent: null\nstatus: draft\n---\n',
        'utf8'
      );
      await fs.writeFile(
        path.join(tmpDir, 'badges.yaml'),
        `badges:
  - id: bad-metric
    title: Bad Metric
    description: Bad
    rule:
      metric: unknownMetric
      threshold: 1
  - id: bad-topic
    title: Bad Topic
    description: Bad
    rule:
      metric: topicMastery
      topic: non-existent-topic
      threshold: 50
`,
        'utf8'
      );

      const ctx = { contentDir: tmpDir };
      await discover(ctx, {});
      await parse(ctx, {});
      await assert.rejects(
        () => validate(ctx, {}),
        (err) => {
          const rules = new Set(err.failures.map((f) => f.rule));
          assert.ok(rules.has('R20-badges-unknown-metric'));
          assert.ok(rules.has('R20-badges-unknown-topic'));
          return true;
        }
      );
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

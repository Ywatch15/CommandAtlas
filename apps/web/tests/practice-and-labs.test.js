import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parsePracticeProblems } from '../lib/markdown.js';
import { STATIC_PATHS } from '../lib/learningPathsData.js';
import { evaluateSandboxCommand } from '../lib/learningSandbox.js';
import tailwindConfig from '../tailwind.config.js';
import postcssConfig from '../postcss.config.js';
import { CATEGORY_GROUPS } from '../lib/categoryGroups.js';
import { computeActivityStats, toLocalDateKey } from '../lib/activityStats.js';

describe('Practice Problems Parser', () => {
  it('splits multi-problem markdown with **Problem:**, **Hint:**, and **Solution:** cleanly', () => {
    const sample = `**Problem:** Resume the most recent stopped job.
**Hint:** Use the job-control builtin.
**Solution:**

\`\`\`bash
bg
disown
\`\`\`

**Problem:** Background the job starting with wget.
**Hint:** Use a string jobspec.
**Solution:**

\`\`\`bash
bg %wget
\`\`\`
`;

    const problems = parsePracticeProblems(sample);
    assert.equal(problems.length, 2);
    assert.match(problems[0].problem, /Resume the most recent stopped job/);
    assert.match(problems[0].hint, /Use the job-control builtin/);
    assert.match(problems[0].solution, /disown/);
    assert.equal(problems[0].expectedCommand, 'bg');

    assert.match(problems[1].problem, /starting with wget/);
    assert.match(problems[1].hint, /string jobspec/);
    assert.equal(problems[1].expectedCommand, 'bg %wget');
  });

  it('falls back gracefully when no **Problem:** markers exist', () => {
    const problems = parsePracticeProblems('- List S3 buckets using AWS CLI.');
    assert.equal(problems.length, 1);
    assert.match(problems[0].problem, /List S3 buckets/);
    assert.equal(problems[0].hint, '');
    assert.equal(problems[0].solution, '');
  });
});

describe('Learning Paths Dataset & Sandbox', () => {
  it('defines all 8 learning paths with valid diagramType and sandbox step fields', () => {
    const paths = Object.values(STATIC_PATHS);
    assert.equal(paths.length, 8);

    const expectedSlugs = [
      'linux-fundamentals',
      'git-mastery',
      'docker-foundations',
      'networking-essentials',
      'kubernetes-operations',
      'shell-scripting-automation',
      'log-forensics-text-processing',
      'system-processes-performance',
    ];

    for (const slug of expectedSlugs) {
      assert.ok(STATIC_PATHS[slug], `Missing path ${slug}`);
      const p = STATIC_PATHS[slug];
      assert.ok(p.diagramType);
      assert.ok(Array.isArray(p.steps) && p.steps.length >= 3);
      for (const step of p.steps) {
        assert.ok(step.id);
        assert.ok(step.title);
        assert.ok(step.commandRef);
        assert.ok(step.sandboxCommand);
        assert.ok(step.expectedOutput);
        assert.ok(step.diagramState);
      }
    }
  });

  it('verifies every commandRef slug in STATIC_PATHS exists in generated command packs', () => {
    const packsDir = path.resolve(process.cwd(), 'apps/web/public/packs/commands');
    if (!fs.existsSync(packsDir)) return;

    const slugs = new Set(
      fs
        .readdirSync(packsDir)
        .filter((f) => f.endsWith('.json'))
        .flatMap((f) =>
          (JSON.parse(fs.readFileSync(path.join(packsDir, f), 'utf8')).commands || []).map(
            (c) => c.slug
          )
        )
    );

    for (const p of Object.values(STATIC_PATHS)) {
      for (const step of p.steps) {
        assert.ok(slugs.has(step.commandRef), `Missing commandRef "${step.commandRef}" in packs`);
      }
    }
  });

  it('evaluates sandbox command input with normalized whitespace matching', () => {
    const step = STATIC_PATHS['linux-fundamentals'].steps[0];
    const ok = evaluateSandboxCommand('  ls   -la   /var/log  ', step);
    assert.equal(ok.isSuccess, true);
    assert.equal(ok.output, step.expectedOutput);

    const err = evaluateSandboxCommand('pwd', step);
    assert.equal(err.isSuccess, false);
    assert.match(err.output, /Expected:/i);
  });
});

describe('UI Redesign Foundation Tokens & Config', () => {
  it('configures PostCSS and Tailwind CSS v3 with extended design tokens', () => {
    assert.ok(postcssConfig.plugins?.tailwindcss !== undefined);
    assert.ok(postcssConfig.plugins?.autoprefixer !== undefined);
    const colors = tailwindConfig.theme?.extend?.colors || {};
    assert.equal(colors['accent-primary'], 'var(--accent-primary)');
    assert.equal(colors['accent-foreground'], 'var(--accent-foreground)');
    assert.equal(colors['accent-soft'], 'var(--accent-soft)');
    assert.equal(colors['text-secondary'], 'var(--text-secondary)');
    assert.equal(colors['accent-2'], 'var(--accent-2)');
    assert.equal(colors['surface-hi'], 'var(--surface-hi)');
    assert.equal(
      tailwindConfig.theme?.extend?.backgroundImage?.['gradient-accent'],
      'var(--gradient-accent)'
    );
    assert.equal(tailwindConfig.theme?.extend?.backgroundImage?.['hero-glow'], 'var(--glow)');
    assert.deepEqual(tailwindConfig.theme?.extend?.fontFamily?.heading, ['var(--font-heading)']);
    assert.deepEqual(tailwindConfig.theme?.extend?.fontFamily?.ui, ['var(--font-ui)']);
    assert.deepEqual(tailwindConfig.theme?.extend?.fontFamily?.mono, ['var(--font-mono)']);
  });

  it('covers all 21 manifest categories in CATEGORY_GROUPS and validates Compare preset slugs', () => {
    const manifestPath = path.resolve(process.cwd(), 'apps/web/public/manifests/latest.json');
    const packsDir = path.resolve(process.cwd(), 'apps/web/public/packs/commands');
    if (!fs.existsSync(manifestPath) || !fs.existsSync(packsDir)) return;

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const groupedSlugs = new Set(CATEGORY_GROUPS.flatMap((g) => g.slugs));
    assert.equal(manifest.packs.length, 21);
    for (const entry of manifest.packs) {
      assert.ok(
        groupedSlugs.has(entry.packId),
        `Category "${entry.packId}" missing from CATEGORY_GROUPS`
      );
    }

    const commandSlugs = new Set(
      manifest.packs.flatMap((entry) =>
        (
          JSON.parse(fs.readFileSync(path.join(packsDir, `${entry.packId}.json`), 'utf8'))
            .commands || []
        ).map((c) => c.slug)
      )
    );
    for (const slug of [
      'grep',
      'awk',
      'find',
      'locate',
      'chmod',
      'chown',
      'ps',
      'top',
      'curl',
      'wget',
      'git-merge',
      'git-rebase',
    ]) {
      assert.ok(commandSlugs.has(slug), `Compare preset command "${slug}" missing from packs`);
    }
  });
});

describe('Profile Activity Streak & Heatmap Helpers', () => {
  it('computes currentStreak, longestStreak, and 12-week heatmap accurately', () => {
    const now = new Date(2026, 10, 28, 12, 0, 0); // 2026-11-28 local
    const counts = {
      '2026-11-10': 2,
      '2026-11-11': 4,
      '2026-11-12': 7,
      '2026-11-13': 1,
      '2026-11-26': 1,
      '2026-11-27': 3,
      '2026-11-28': 2,
    };

    const stats = computeActivityStats(counts, now);
    assert.equal(stats.currentStreak, 3);
    assert.equal(stats.longestStreak, 4);
    assert.equal(stats.totalActiveDays, 7);
    assert.equal(stats.totalEvents, 20);
    assert.equal(stats.weeks.length, 12);
    assert.equal(stats.weeks[11][6].date, '2026-11-28');
    assert.equal(stats.weeks[11][6].count, 2);
    assert.equal(stats.weeks[11][6].level, 2);
    assert.equal(toLocalDateKey(now), '2026-11-28');
  });

  it('keeps active streak when activity occurred yesterday and ignores invalid keys', () => {
    const now = new Date(2026, 10, 28, 12, 0, 0);
    const stats = computeActivityStats({ '2026-11-27': 5, 'bad-key': 9, '2026-11-26': 1 }, now);
    assert.equal(stats.currentStreak, 2);
    assert.equal(stats.longestStreak, 2);
    assert.equal(stats.totalActiveDays, 2);
  });
});

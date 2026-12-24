import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  computeCoverageMatrix,
  evaluateCoverageGates,
  formatCoverageMarkdown,
} from '../lib/coverage.js';
import { COVERAGE_THRESHOLDS } from '../lib/coverageConfig.js';
import discover from '../stages/01-discover.js';
import parse from '../stages/02-parse.js';
import genPacks from '../stages/05-gen-packs.js';
import genSearch from '../stages/06-gen-search.js';
import genManifest from '../stages/07-gen-manifest.js';
import genStats from '../stages/08-gen-stats.js';
import genCatmeta from '../stages/09-gen-catmeta.js';
import genAtlas from '../stages/10-gen-atlas.js';
import { REQUIRED_COMMAND_SECTIONS } from '../../packages/shared/constants.js';

function makeCommandBody(ivCount = 3, prCount = 2) {
  return REQUIRED_COMMAND_SECTIONS.map((h) => {
    if (h === 'Interview Questions') {
      return `## ${h}\n${Array.from({ length: ivCount }, (_, i) => `${i + 1}. Q${i + 1}?`).join('\n')}`;
    }
    if (h === 'Practice Problems') {
      return `## ${h}\n${Array.from({ length: prCount }, (_, i) => `${i + 1}. P${i + 1}.`).join('\n')}`;
    }
    return `## ${h}\nSample.`;
  }).join('\n\n');
}

function makeCommandRecord(slug, topic, { relatedCommands = [], iv = 3, pr = 2 } = {}) {
  return {
    type: 'command',
    slug,
    path: `content/commands/${topic}/${slug}.md`,
    frontmatter: {
      slug,
      name: slug,
      category: topic,
      difficulty: 'beginner',
      supportedOS: ['linux'],
      aliases: [],
      tags: [topic],
      relatedCommands,
      alternatives: [],
      status: 'published',
    },
    body: makeCommandBody(iv, pr),
    contentVersion: 1,
  };
}

test('computeCoverageMatrix computes per-command flags, inbound links, bidir warnings, and topic totals', () => {
  const records = [
    makeCommandRecord('cmd-a', 'bash', { relatedCommands: ['cmd-b', 'cmd-c'], iv: 3, pr: 2 }),
    makeCommandRecord('cmd-b', 'bash', { relatedCommands: ['cmd-a', 'cmd-c'], iv: 1, pr: 1 }),
    makeCommandRecord('cmd-c', 'git', { relatedCommands: ['cmd-a'], iv: 3, pr: 2 }),
    {
      type: 'task',
      slug: 'how-use-cmd-a',
      frontmatter: { slug: 'how-use-cmd-a', commands: ['cmd-a'] },
    },
    {
      type: 'error',
      slug: 'err-cmd-a',
      frontmatter: { slug: 'err-cmd-a', commands: ['cmd-a'] },
    },
    {
      type: 'builder',
      slug: 'cmd-a',
      frontmatter: { slug: 'cmd-a', command: 'cmd-a' },
    },
    {
      type: 'workflow',
      slug: 'wf-1',
      frontmatter: { slug: 'wf-1', steps: [{ command: 'cmd-a' }, { command: 'cmd-b' }] },
    },
  ];
  const visuals = [{ id: 'v1', commands: ['cmd-a'] }];
  const learningPathSlugs = new Set(['cmd-c']);

  const matrix = computeCoverageMatrix({ records, visuals, learningPathSlugs });
  assert.equal(matrix.summary.totalCommands, 3);
  assert.equal(matrix.summary.gatePassing, 1); // only cmd-a passes all gates

  const rowA = matrix.commands.find((r) => r.slug === 'cmd-a');
  assert.equal(rowA.hasTask, true);
  assert.equal(rowA.hasError, true);
  assert.equal(rowA.hasBuilder, true);
  assert.equal(rowA.hasVisual, true);
  assert.equal(rowA.inWorkflow, true);
  assert.equal(rowA.inboundRelatedCount, 2);
  assert.equal(rowA.passesGates, true);

  const rowB = matrix.commands.find((r) => r.slug === 'cmd-b');
  assert.equal(rowB.bidirectionalWarningCount, 1); // cmd-b -> cmd-c, but cmd-c does not link cmd-b
  assert.equal(rowB.passesGates, false);

  const bashTopic = matrix.byTopic.find((t) => t.topic === 'bash');
  assert.equal(bashTopic.totalCommands, 2);
  assert.equal(bashTopic.withTaskPct, 50);

  const md = formatCoverageMarkdown(matrix);
  assert.match(md, /# CommandAtlas Content Coverage Matrix/);
  assert.match(md, /\| cmd-a \| bash \| 1 \| 1 \| yes \| 1 \| 1 \| no \| 3 \| 2 \| 2 \| 2 \| 0 \|/);
});

test('evaluateCoverageGates distinguishes failing orphan/threshold fixtures from passing fixtures', () => {
  const passingRecords = [
    makeCommandRecord('p1', 'bash', { relatedCommands: ['p2', 'p3'], iv: 3, pr: 2 }),
    makeCommandRecord('p2', 'bash', { relatedCommands: ['p1', 'p3'], iv: 4, pr: 2 }),
    makeCommandRecord('p3', 'bash', { relatedCommands: ['p1', 'p2'], iv: 3, pr: 3 }),
    {
      type: 'workflow',
      slug: 'wf-pass',
      frontmatter: {
        slug: 'wf-pass',
        steps: [{ command: 'p1' }, { command: 'p2' }, { command: 'p3' }],
      },
    },
  ];
  const passMatrix = computeCoverageMatrix({ records: passingRecords });
  const passGate = evaluateCoverageGates(passMatrix);
  assert.equal(passGate.failures.length, 0);
  assert.equal(passGate.warnings.noTask.length, 3);
  assert.equal(passGate.warnings.noBuilder.length, 3);
  assert.equal(passGate.warnings.noVisual.length, 3);

  const failingRecords = [makeCommandRecord('bad', 'bash', { relatedCommands: [], iv: 1, pr: 0 })];
  const failMatrix = computeCoverageMatrix({ records: failingRecords });
  const failGate = evaluateCoverageGates(failMatrix);
  const rules = new Set(failGate.failures.map((f) => f.rule));
  assert.ok(rules.has('G01-min-interview'));
  assert.ok(rules.has('G02-min-practice'));
  assert.ok(rules.has('G03-orphan-command'));
  assert.ok(rules.has('G04-min-related'));
  assert.ok(rules.has('G05-min-inbound'));
  assert.equal(COVERAGE_THRESHOLDS.MIN_INTERVIEW_QUESTIONS, 3);
});

test('adding a fixture command auto-updates category counts, packs, search, manifest, coverage, and atlas', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ca-derived-'));
  const contentDir = path.join(tmpRoot, 'content');
  const genDir = path.join(tmpRoot, 'generated');
  await fs.mkdir(path.join(contentDir, 'commands', 'bash'), { recursive: true });
  await fs.mkdir(path.join(contentDir, 'categories'), { recursive: true });

  await fs.writeFile(
    path.join(contentDir, 'categories', 'bash.md'),
    `---\nslug: bash\nname: Bash\ndescription: Bash shell\norder: 1\nparent: null\nstatus: published\n---\n\nBash overview.\n`,
    'utf8'
  );

  const writeCmd = async (slug) => {
    await fs.writeFile(
      path.join(contentDir, 'commands', 'bash', `${slug}.md`),
      `---\nslug: ${slug}\nname: ${slug}\ncategory: bash\ndifficulty: beginner\nsupportedOS: [linux]\naliases: []\ntags: [bash]\nrelatedCommands: []\nalternatives: []\nstatus: published\n---\n\n${makeCommandBody(3, 2)}\n`,
      'utf8'
    );
  };

  await writeCmd('alpha-cmd');

  const runPipeline = async () => {
    const ctx = {
      contentDir,
      generatedDir: genDir,
      diff: { added: [], modified: [], removed: [] },
    };
    await discover(ctx, {});
    await parse(ctx, {});
    ctx.records = ctx.records.map((r) => ({ ...r, contentVersion: 1 }));
    await genPacks(ctx, {});
    await genSearch(ctx, {});
    await genManifest(ctx, {});
    await genStats(ctx, { learningPathSlugs: new Set() });
    await genCatmeta(ctx, {});
    await genAtlas(ctx, {});
    return ctx;
  };

  await runPipeline();
  const cov1 = JSON.parse(await fs.readFile(path.join(genDir, 'coverage.json'), 'utf8'));
  const pack1 = JSON.parse(
    await fs.readFile(path.join(genDir, 'packs', 'commands', 'bash.json'), 'utf8')
  );
  const search1 = JSON.parse(
    await fs.readFile(path.join(genDir, 'search-index', 'global.search-index.json'), 'utf8')
  );
  const manifest1 = JSON.parse(
    await fs.readFile(path.join(genDir, 'manifests', 'latest.json'), 'utf8')
  );
  const atlas1 = JSON.parse(await fs.readFile(path.join(genDir, 'atlas.json'), 'utf8'));

  assert.equal(cov1.summary.totalCommands, 1);
  assert.equal(pack1.commands.length, 1);

  // Add a second fixture command without hand-editing any derived output
  await writeCmd('beta-cmd');
  await runPipeline();

  const cov2 = JSON.parse(await fs.readFile(path.join(genDir, 'coverage.json'), 'utf8'));
  const pack2 = JSON.parse(
    await fs.readFile(path.join(genDir, 'packs', 'commands', 'bash.json'), 'utf8')
  );
  const search2 = JSON.parse(
    await fs.readFile(path.join(genDir, 'search-index', 'global.search-index.json'), 'utf8')
  );
  const manifest2 = JSON.parse(
    await fs.readFile(path.join(genDir, 'manifests', 'latest.json'), 'utf8')
  );
  const atlas2 = JSON.parse(await fs.readFile(path.join(genDir, 'atlas.json'), 'utf8'));

  assert.equal(cov2.summary.totalCommands, 2);
  assert.equal(cov2.byTopic.find((t) => t.topic === 'bash').totalCommands, 2);
  assert.equal(pack2.commands.length, 2);
  assert.ok(JSON.stringify(search2).length > JSON.stringify(search1).length);
  assert.notEqual(JSON.stringify(manifest2), JSON.stringify(manifest1));
  assert.equal(atlas1.nodes.find((t) => t.slug === 'bash').totals.commands, 1);
  assert.equal(atlas2.nodes.find((t) => t.slug === 'bash').totals.commands, 2);

  await fs.rm(tmpRoot, { recursive: true, force: true });
});

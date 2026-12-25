import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeRoadmapLayout,
  computeRoadmapProgress,
  LAYOUT_METRICS,
  migrateLegacyRoadmapProgress,
  roadmapItemKey,
  validateRoadmapRecord,
} from '../../packages/shared/roadmaps.js';

function makeValidRoadmap(overrides = {}) {
  const nodes = Array.from({ length: 14 }, (_, i) => ({
    id: `n${i}`,
    title: `Node ${i}`,
    milestone: i < 7 ? 'm1' : 'm2',
    minutes: 30,
    requires: i === 0 || i === 1 ? [] : [`n${i - 2}`],
    summary: `Summary ${i}`,
    why: `Why ${i}`,
    items: [
      { type: 'command', ref: 'ls', title: 'ls' },
      { type: 'command', ref: 'cd', title: 'cd' },
      { type: 'command', ref: 'pwd', title: 'pwd' },
    ],
  }));
  return {
    title: 'Sample Roadmap',
    milestones: [
      { id: 'm1', title: 'Foundations' },
      { id: 'm2', title: 'Core' },
    ],
    nodes,
    ...overrides,
  };
}

const VALID_REFS = {
  command: new Set(['ls', 'cd', 'pwd']),
  task: new Set(['how-find-files-by-name']),
  error: new Set(['err-permission-denied']),
  workflow: new Set(['free-up-disk-space']),
  visual: new Set(['chmod-644']),
  builder: new Set(['grep']),
  practice: new Set(['linux']),
};

test('validator passes a valid 14-node acyclic roadmap', () => {
  const res = validateRoadmapRecord(makeValidRoadmap(), VALID_REFS);
  assert.equal(res.errors.length, 0);
  assert.equal(res.warnings.length, 0);
});

test('validator catches cycle, bad milestone, unknown ref, and too few items', () => {
  const rm = makeValidRoadmap();
  // Cycle / self-require
  rm.nodes[2].requires = ['n2'];
  // Forward require
  rm.nodes[3].requires = ['n9'];
  // Bad milestone
  rm.nodes[4].milestone = 'does-not-exist';
  // Unknown required command ref
  rm.nodes[5].items[0] = { type: 'command', ref: 'not-a-real-cmd', title: 'fake' };
  // Unknown optional visual ref (warns only)
  rm.nodes[6].items[0] = { type: 'visual', ref: 'missing-visual', title: 'missing' };
  // Too few items
  rm.nodes[7].items = [{ type: 'command', ref: 'ls', title: 'ls' }];

  const res = validateRoadmapRecord(rm, VALID_REFS);
  const rules = new Set(res.errors.map((e) => e.rule));
  assert.ok(rules.has('roadmap-cycle'), 'expected roadmap-cycle');
  assert.ok(rules.has('roadmap-requires-earlier'), 'expected roadmap-requires-earlier');
  assert.ok(rules.has('roadmap-bad-milestone'), 'expected roadmap-bad-milestone');
  assert.ok(rules.has('roadmap-bad-ref'), 'expected roadmap-bad-ref');
  assert.ok(rules.has('roadmap-min-items'), 'expected roadmap-min-items');
  assert.equal(res.warnings.length, 1);
  assert.equal(res.warnings[0].rule, 'roadmap-optional-ref-missing');
});

test('layout is deterministic and produces zero overlapping nodes', () => {
  const rm = makeValidRoadmap();
  const l1 = computeRoadmapLayout(rm);
  const l2 = computeRoadmapLayout(rm);
  assert.deepEqual(l1.pos, l2.pos);
  assert.deepEqual(l1.order, l2.order);

  const { NW, NH } = LAYOUT_METRICS;
  const boxes = Object.entries(l1.pos).map(([id, p]) => ({ id, x: p.x, y: p.y }));
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const overlap = a.x < b.x + NW && a.x + NW > b.x && a.y < b.y + NH && a.y + NH > b.y;
      assert.equal(overlap, false, `Nodes ${a.id} and ${b.id} overlap`);
    }
  }
});

test('progress derivation computes item -> node -> roadmap and Suggested next', () => {
  const rm = makeValidRoadmap();
  const p0 = computeRoadmapProgress(
    rm,
    {},
    rm.nodes.map((n) => n.id)
  );
  assert.equal(p0.percent, 0);
  assert.equal(p0.suggestedNextId, 'n0');
  assert.equal(p0.nodes.n0.status, 'later');

  // Complete 1 item of n0 -> In progress
  const k0 = roadmapItemKey('n0', rm.nodes[0].items[0]);
  const p1 = computeRoadmapProgress(
    rm,
    { [k0]: 1 },
    rm.nodes.map((n) => n.id)
  );
  assert.equal(p1.nodes.n0.status, 'progress');
  assert.equal(p1.suggestedNextId, 'n0');

  // Complete all 3 items of n0 -> Done, Suggested next advances to n1
  const doneN0 = {};
  for (const it of rm.nodes[0].items) doneN0[roadmapItemKey('n0', it)] = 1;
  const p2 = computeRoadmapProgress(
    rm,
    doneN0,
    rm.nodes.map((n) => n.id)
  );
  assert.equal(p2.nodes.n0.status, 'done');
  assert.equal(p2.doneNodes, 1);
  assert.equal(p2.suggestedNextId, 'n1');
});

test('legacy 2-track progress migrates cleanly without dropping items', () => {
  const backendPack = JSON.parse(
    fs.readFileSync(path.resolve('generated/packs/roadmaps/backend.json'), 'utf8')
  );
  const migrated = migrateLegacyRoadmapProgress(['git-history-dag', 'unknown-old'], {
    backend: backendPack,
  });
  assert.ok(migrated.backend);
  assert.ok(Object.keys(migrated.backend).length >= 3);
});

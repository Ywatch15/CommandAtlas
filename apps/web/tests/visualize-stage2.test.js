import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  gitGraphEngine,
  getGitSceneGraph,
  describeState,
} from '../lib/visualize/engines/gitGraph.js';
import { runVisualScenario } from '../lib/visualize/runner.js';
import { validateAndBuildVisuals } from '../../../scripts/lib/visuals.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');

test('gitGraphEngine: deterministic branch, commit, merge --no-ff, rebase, reset, cherry-pick', () => {
  let s = gitGraphEngine.createInitialState();
  assert.equal(s.head.commitId, 'c1');
  assert.equal(s.branches.main, 'c1');

  s = gitGraphEngine.step(s, 'switch -c feat/api');
  s = gitGraphEngine.step(s, 'commit "add api"');
  assert.equal(s.branches['feat/api'], 'c2');
  assert.equal(s.branches.main, 'c1');

  s = gitGraphEngine.step(s, 'switch main');
  s = gitGraphEngine.step(s, 'commit "hotfix"');
  assert.equal(s.branches.main, 'c3');

  // Rebase feat/api onto main -> creates c4, leaves c2 orphaned
  let rebased = gitGraphEngine.step(s, 'switch feat/api');
  rebased = gitGraphEngine.step(rebased, 'rebase main');
  assert.equal(rebased.branches['feat/api'], 'c4');
  const graph = getGitSceneGraph(rebased);
  const c2Node = graph.nodes.find((n) => n.id === 'c2');
  assert.equal(c2Node.isOrphaned, true);

  // Merge --no-ff creates a 2-parent commit
  const merged = gitGraphEngine.step(s, 'merge --no-ff feat/api');
  const mergeCommit = merged.commits.find((c) => c.id === merged.head.commitId);
  assert.deepEqual(mergeCommit.parents, ['c3', 'c2']);

  // Reset --hard HEAD~1 moves main back to c3
  const reset = gitGraphEngine.step(merged, 'reset --hard HEAD~1');
  assert.equal(reset.branches.main, 'c3');

  // Cherry-pick c2 onto main at c3
  const picked = gitGraphEngine.step(s, 'cherry-pick c2');
  assert.equal(picked.head.commitId, 'c4');
  assert.match(describeState(picked), /HEAD -> main \(c4\)/);
});

test('validateAndBuildVisuals validates all 12 Stage 1 + Stage 2 scenarios with 0 failures', () => {
  const { scenarios, failures } = validateAndBuildVisuals(path.join(ROOT, 'content'));
  assert.equal(failures.length, 0, JSON.stringify(failures));
  assert.equal(scenarios.length, 12);

  const gitScenarios = scenarios.filter((s) => s.engine === 'git-graph');
  assert.equal(gitScenarios.length, 6);

  for (const sc of gitScenarios) {
    const sim = runVisualScenario(sc);
    assert.ok(sim.frames.length >= 3, `${sc.id} has >= 3 frames`);
  }
});

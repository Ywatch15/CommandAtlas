import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  processTreeEngine,
  getProcessSceneGraph,
  describeState,
} from '../lib/visualize/engines/processTree.js';
import { runVisualScenario } from '../lib/visualize/runner.js';
import { validateAndBuildVisuals } from '../../../scripts/lib/visuals.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');

test('processTreeEngine: PGID group kill, orphan reparenting, setsid, STOP/CONT, and zombie reap', () => {
  let s = processTreeEngine.createInitialState();
  s = processTreeEngine.step(s, 'spawn parent ppid=1 pgid=new state=S');
  s = processTreeEngine.step(s, 'spawn worker ppid=100 state=R');
  s = processTreeEngine.step(s, 'setsid daemon ppid=100');

  // Stop & resume worker
  s = processTreeEngine.step(s, 'kill -STOP 101');
  assert.equal(s.processes.find((p) => p.pid === 101).state, 'T');
  s = processTreeEngine.step(s, 'kill -CONT 101');
  assert.equal(s.processes.find((p) => p.pid === 101).state, 'R');

  // Kill PGID 100 -> stops parent (100) and worker (101), leaves daemon (102) reparented to PID 1
  const killedGroup = processTreeEngine.step(s, 'kill -TERM -- -100');
  assert.equal(killedGroup.processes.find((p) => p.pid === 100).state, 'X');
  assert.equal(killedGroup.processes.find((p) => p.pid === 101).state, 'X');
  const daemon = killedGroup.processes.find((p) => p.pid === 102);
  assert.equal(daemon.state, 'R');
  assert.equal(daemon.ppid, 1);
  assert.equal(daemon.reparented, true);

  // Zombie & reap
  let z = processTreeEngine.step(s, 'zombie 101');
  assert.equal(z.processes.find((p) => p.pid === 101).state, 'Z');
  assert.match(describeState(z), /1 zombie/);
  z = processTreeEngine.step(z, 'reap 100');
  assert.equal(z.processes.find((p) => p.pid === 101).state, 'X');

  const graph = getProcessSceneGraph(killedGroup);
  assert.ok(graph.nodes.length === 4);
  assert.ok(graph.edges.some((e) => e.isReparented));
});

test('validateAndBuildVisuals validates all 18 Stage 1-3 scenarios with 0 failures', () => {
  const { scenarios, failures } = validateAndBuildVisuals(path.join(ROOT, 'content'));
  assert.equal(failures.length, 0, JSON.stringify(failures));
  assert.equal(scenarios.length, 18);

  const procScenarios = scenarios.filter((s) => s.engine === 'process-tree');
  assert.equal(procScenarios.length, 6);

  for (const sc of procScenarios) {
    const sim = runVisualScenario(sc);
    assert.ok(sim.frames.length >= 4, `${sc.id} has >= 4 frames`);
  }
});

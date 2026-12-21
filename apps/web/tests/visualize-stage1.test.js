import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  permissionCubeEngine,
  toOctal,
  toSymbolic,
  getPermissionSceneGraph,
} from '../lib/visualize/engines/permissionCube.js';
import { runVisualScenario } from '../lib/visualize/runner.js';
import { shouldUse3DRenderer } from '../lib/displayPrefs.js';
import { validateAndBuildVisuals } from '../../../scripts/lib/visuals.js';

describe('Stage 1: permission-cube simulator & renderer selection', () => {
  it('computes real chmod and umask semantics with matching octal & symbolic readouts', () => {
    let s = permissionCubeEngine.createInitialState();
    assert.equal(toOctal(s), '644');
    assert.equal(toSymbolic(s), 'rw-r--r--');

    s = permissionCubeEngine.step(s, 'chmod 755');
    assert.equal(toOctal(s), '755');
    assert.equal(toSymbolic(s), 'rwxr-xr-x');

    s = permissionCubeEngine.step(s, 'chmod g-w');
    assert.equal(toOctal(s), '755');

    s = permissionCubeEngine.step(s, 'chmod 644');
    s = permissionCubeEngine.step(s, 'chmod u+x');
    assert.equal(toOctal(s), '744');
    assert.equal(toSymbolic(s), 'rwxr--r--');

    s = permissionCubeEngine.step(s, 'chmod 4755');
    assert.equal(toOctal(s), '4755');
    assert.equal(toSymbolic(s), 'rwsr-xr-x');

    s = permissionCubeEngine.step(s, 'umask 022');
    s = permissionCubeEngine.step(s, 'create-file 666');
    assert.equal(toOctal(s), '644');
    assert.equal(toSymbolic(s), 'rw-r--r--');
  });

  it('rejects invalid operations deterministically', () => {
    const s = permissionCubeEngine.createInitialState();
    assert.throws(() => permissionCubeEngine.step(s, ''), /Empty operation/);
    assert.throws(() => permissionCubeEngine.step(s, 'chmod 999'), /Invalid/);
    assert.throws(() => permissionCubeEngine.step(s, 'bogus op'), /Unknown/);
  });

  it('produces identical deterministic frames and valid scene graph', () => {
    const scenario = {
      id: 'det-test',
      engine: 'permission-cube',
      steps: [
        { op: 'init 000', caption: 'zero' },
        { op: 'chmod 755', caption: '755' },
      ],
    };
    const a = runVisualScenario(scenario);
    const b = runVisualScenario(scenario);
    assert.deepEqual(a, b);

    const sg = getPermissionSceneGraph(a.finalState);
    assert.equal(sg.cubes.length, 9);
    assert.equal(sg.specialRing.length, 3);
    assert.equal(sg.octal, '755');
  });

  it('selects 3D vs 2D SVG fallback accurately', () => {
    assert.equal(shouldUse3DRenderer({ pref: 'auto', hasWebGL2: true }), true);
    assert.equal(shouldUse3DRenderer({ pref: 'auto', hasWebGL2: false }), false);
    assert.equal(
      shouldUse3DRenderer({ pref: 'auto', hasWebGL2: true, reducedMotion: true }),
      false
    );
    assert.equal(
      shouldUse3DRenderer({ pref: 'auto', hasWebGL2: true, effectiveEffects: 'off' }),
      false
    );
    assert.equal(shouldUse3DRenderer({ pref: 'auto', hasWebGL2: true, deviceMemory: 2 }), false);
    assert.equal(shouldUse3DRenderer({ pref: 'auto', hasWebGL2: true, viewportWidth: 280 }), false);
    assert.equal(shouldUse3DRenderer({ pref: '2d', hasWebGL2: true }), false);
    assert.equal(shouldUse3DRenderer({ pref: '3d', hasWebGL2: true, reducedMotion: true }), true);
  });

  it('validates and runs all 6 content/visuals/permission-cube scenarios', () => {
    const contentDir = path.resolve(process.cwd(), 'content');
    const { scenarios, failures } = validateAndBuildVisuals(contentDir);
    assert.equal(failures.length, 0);
    const permScenarios = scenarios.filter((s) => s.engine === 'permission-cube');
    assert.equal(permScenarios.length, 6);
  });
});

import { permissionCubeEngine } from './engines/permissionCube.js';
import { gitGraphEngine } from './engines/gitGraph.js';
import { processTreeEngine } from './engines/processTree.js';

const ENGINES = new Map([
  [permissionCubeEngine.id, permissionCubeEngine],
  [gitGraphEngine.id, gitGraphEngine],
  [processTreeEngine.id, processTreeEngine],
]);

export function getVisualizerEngine(engineId) {
  return ENGINES.get(engineId) || null;
}

export function listVisualizerEngines() {
  return Array.from(ENGINES.values());
}

export function hasVisualizerEngine(engineId) {
  return ENGINES.has(engineId);
}

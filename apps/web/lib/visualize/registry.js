import { permissionCubeEngine } from './engines/permissionCube.js';

const ENGINES = new Map([[permissionCubeEngine.id, permissionCubeEngine]]);

export function getVisualizerEngine(engineId) {
  return ENGINES.get(engineId) || null;
}

export function listVisualizerEngines() {
  return Array.from(ENGINES.values());
}

export function hasVisualizerEngine(engineId) {
  return ENGINES.has(engineId);
}

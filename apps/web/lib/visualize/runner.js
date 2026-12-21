import { getVisualizerEngine } from './registry.js';

/**
 * Deterministically executes every step in a visual scenario,
 * returning reproducible frame objects and throwing if any step fails.
 */
export function runVisualScenario(scenario, engineOverride = null) {
  if (!scenario || typeof scenario !== 'object') {
    throw new Error('Scenario object is required');
  }
  const engine = engineOverride || getVisualizerEngine(scenario.engine);
  if (!engine) {
    throw new Error(`Unknown visualizer engine: "${scenario.engine}"`);
  }
  const steps = Array.isArray(scenario.steps) ? scenario.steps : [];
  if (steps.length === 0) {
    throw new Error(`Scenario "${scenario.id}" must have at least 1 step`);
  }

  let state = engine.createInitialState();
  const frames = [];

  steps.forEach((step, idx) => {
    state = engine.step(state, step.op);
    frames.push({
      stepIndex: idx,
      op: step.op,
      caption: step.caption || '',
      highlight: Array.isArray(step.highlight) ? [...step.highlight] : [],
      state,
      textDescription: engine.describeState(state),
      commandText: state.lastCommand || step.op,
    });
  });

  return {
    engineId: engine.id,
    frames,
    finalState: state,
  };
}

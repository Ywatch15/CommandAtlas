// Small constructors that keep every blueprint on the exact same schema.

export const STEP_TITLES = [
  'Requirements & Math',
  'Core Topology',
  'Scaling & Partitioning',
  'Failure & Blast Radius',
  'CLI Observability & Runbook',
];

export const NODE_KINDS = [
  'client',
  'edge',
  'gateway',
  'service',
  'cache',
  'db',
  'queue',
  'worker',
  'control',
  'observability',
  'storage',
  'external',
];

/** refs: { c: commandRefs, e: errorRefs, t: taskRefs, w: workflowRefs, v: visualRefs } */
export const node = (id, label, kind, x, y, latencyMs, capacityQps, refs = {}) => ({
  id,
  label,
  kind,
  x,
  y,
  latencyMs,
  capacityQps,
  commandRefs: refs.c || [],
  errorRefs: refs.e || [],
  taskRefs: refs.t || [],
  workflowRefs: refs.w || [],
  visualRefs: refs.v || [],
});

export const edge = (from, to, protocol, latencyMs, backpressure, isCritical = true) => ({
  id: `${from}__${to}`,
  from,
  to,
  protocol,
  latencyMs,
  backpressure,
  isCritical,
});

export const step = (index, summary, bullets, nodeIds, commandRefs = []) => ({
  id: `step-${index + 1}`,
  order: index + 1,
  title: STEP_TITLES[index],
  summary,
  bullets,
  nodeIds,
  commandRefs,
});

export const preset = (id, label, targetNodeIds, symptom, mitigationCmdRef, errorRef) => ({
  id,
  label,
  targetNodeIds,
  symptom,
  mitigationCmdRef,
  errorRef,
});

/** type: mcq | multi | predict | fix. answer: index (number) or indices (number[]) for multi. */
export const quizQ = (id, type, prompt, options, answer, explain, commandRef, snippet = null) => ({
  id,
  type,
  prompt,
  snippet,
  options,
  answer,
  explain,
  commandRef,
});

export const ask = (id, topicTag, prompt, hint, answer, followUpBranch) => ({
  id,
  topicTag,
  prompt,
  hint,
  answer,
  followUpBranch,
});

// Authoring helpers that expand compact calls into the full blueprint schema.
// Output objects always carry every required field (see designs11To20.js).

export const STAGES = [
  'Requirements & Math',
  'Core Topology',
  'Scaling & Partitioning',
  'Failure & Blast Radius',
  'CLI Observability & Runbook',
];

// node(id, label, kind, x, y, latencyMs, capacityQps, { note, share, c, e, t, w, v })
export function node(id, label, kind, x, y, latencyMs, capacityQps, o = {}) {
  const out = {
    id,
    label,
    kind,
    x,
    y,
    latencyMs,
    capacityQps,
    note: o.note || '',
    commandRefs: o.c || [],
    errorRefs: o.e || [],
    taskRefs: o.t || [],
    workflowRefs: o.w || [],
    visualRefs: o.v || [],
  };
  if (typeof o.share === 'number') out.share = o.share;
  return out;
}

// edge(from, to, protocol, latencyMs, backpressure, isCritical)
// backpressure: none | queue | shed | block | drop | retry
export function edge(from, to, protocol, latencyMs, backpressure = 'none', isCritical = false) {
  return { id: `${from}>${to}`, from, to, protocol, latencyMs, backpressure, isCritical };
}

// steps([title, goal, bullets, math, commandRef, example] x 5)
export function steps(list) {
  return list.map((s, i) => ({
    id: `step-${i + 1}`,
    stage: STAGES[i],
    title: s[0],
    goal: s[1],
    bullets: s[2],
    math: s[3],
    commandRef: s[4],
    example: s[5],
  }));
}

// preset(id, label, targetNodeIds, symptom, mitigationCmdRef, errorRef, runbook)
export function preset(id, label, targetNodeIds, symptom, mitigationCmdRef, errorRef, runbook) {
  return { id, label, targetNodeIds, symptom, mitigationCmdRef, errorRef, runbook };
}

export function mcq(id, prompt, options, answer, explain, commandRef) {
  return { id, type: 'mcq', prompt, options, answer, explain, commandRef };
}
export function multi(id, prompt, options, answer, explain, commandRef) {
  return { id, type: 'multi', prompt, options, answer, explain, commandRef };
}
export function predict(id, prompt, snippet, options, answer, explain, commandRef) {
  return { id, type: 'predict', prompt, snippet, options, answer, explain, commandRef };
}
export function fix(id, prompt, snippet, options, answer, explain, commandRef) {
  return { id, type: 'fix', prompt, snippet, options, answer, explain, commandRef };
}

// iq(id, topicTag, prompt, hint, answer, trigger, ask, goodSignal)
export function iq(id, topicTag, prompt, hint, answer, trigger, ask, goodSignal) {
  return {
    id,
    topicTag,
    prompt,
    hint,
    answer,
    followUpBranch: { trigger, ask, goodSignal },
  };
}

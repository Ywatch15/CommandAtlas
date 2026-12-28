// Batch 1 (#01 - #10) real blueprints restored from git commit 333dfce
// and normalized to the Batch 2/3 SystemDesignLab schema.

import { designs01To10 as RAW_01_TO_10, STAGES } from './batch1Data';

const STAGE_X = [60, 260, 500, 740, 980, 1220];

function layoutNodes(rawNodes = []) {
  const byStage = new Map();
  for (const n of rawNodes) {
    const s = Math.max(0, Math.min(5, (n.stage || 1) - 1));
    if (!byStage.has(s)) byStage.set(s, []);
    byStage.get(s).push(n);
  }
  const coords = new Map();
  for (const [s, list] of byStage.entries()) {
    const x = STAGE_X[s] ?? 60 + s * 220;
    const stepY = Math.max(105, Math.min(135, 360 / Math.max(1, list.length)));
    const startY = Math.max(40, Math.round(200 - ((list.length - 1) * stepY) / 2));
    list.forEach((n, idx) => {
      coords.set(n.id, { x, y: Math.round(startY + idx * stepY) });
    });
  }
  return rawNodes.map((n) => {
    const pos = coords.get(n.id) || { x: 240, y: 180 };
    return {
      id: n.id,
      label: n.label,
      kind: n.kind || 'service',
      x: pos.x,
      y: pos.y,
      latencyMs: Math.max(1, Number(n.lat ?? n.latencyMs ?? 10)),
      capacityQps: Math.max(1, Number(n.cap ?? n.capacityQps ?? 10000)),
      note: n.note || '',
      commandRefs: Array.isArray(n.commandRefs) ? n.commandRefs : [],
      errorRefs: Array.isArray(n.errorRefs) ? n.errorRefs : [],
      taskRefs: Array.isArray(n.taskRefs) ? n.taskRefs : [],
      workflowRefs: Array.isArray(n.workflowRefs) ? n.workflowRefs : [],
      visualRefs: [],
    };
  });
}

function parseBatch1Edge(raw, idx) {
  if (typeof raw !== 'string') {
    return {
      id: `${raw.from}>${raw.to}-${idx}`,
      from: raw.from,
      to: raw.to,
      protocol: raw.proto || raw.protocol || 'HTTPS',
      latencyMs: Number(raw.lat ?? raw.latencyMs ?? 2),
      backpressure: raw.bp || raw.backpressure || 'none',
      isCritical: raw.critical !== false,
    };
  }
  const [pairAndShare, rawLabel = ''] = raw.split('|');
  const [pair] = pairAndShare.split(':');
  const [from = '', to = ''] = pair.split('>').map((s) => s.trim());
  const isAsync = rawLabel.startsWith('~');
  const protocol = (isAsync ? rawLabel.slice(1) : rawLabel).trim() || (isAsync ? 'async' : 'HTTPS');
  return {
    id: `${from}>${to}-${idx}`,
    from,
    to,
    protocol,
    latencyMs: isAsync ? 1 : 3,
    backpressure: isAsync ? 'queue' : 'none',
    isCritical: !isAsync,
  };
}

function normalizeBatch1(bp) {
  const nodes = layoutNodes(bp.nodes || []);
  const nodeIds = new Set(nodes.map((n) => n.id));
  const firstCmd = nodes.find((n) => n.commandRefs.length > 0)?.commandRefs[0] || 'curl';
  const firstErr =
    nodes.find((n) => n.errorRefs.length > 0)?.errorRefs[0] || 'err-net-connection-refused';

  const edges = (bp.edges || [])
    .map((e, idx) => parseBatch1Edge(e, idx))
    .filter((e) => e.from && e.to && nodeIds.has(e.from) && nodeIds.has(e.to));

  const buildSteps = STAGES.map((stageName, i) => {
    const authored = Array.isArray(bp.steps) ? bp.steps[i] : null;
    return {
      id: `step-${i + 1}`,
      stage: stageName,
      title: stageName,
      goal: authored?.summary || authored?.goal || bp.blurb || bp.title,
      bullets: Array.isArray(authored?.bullets)
        ? authored.bullets
        : nodes
            .filter((n, idx) => idx % 5 === i || (i === 0 && idx < 2))
            .map(
              (n) =>
                `${n.label}: ~${n.latencyMs}ms latency, ${n.capacityQps.toLocaleString()} QPS cap`
            ),
      math: `Target SLO p99 ≤ ${bp.sla?.p99 ?? 150}ms · ${bp.sla?.avail ?? '99.95%'} availability`,
      commandRef: firstCmd,
      example: '',
    };
  });

  const failurePresets = (bp.failures || []).map((f, idx) => ({
    id: `${bp.id}-fail-${idx + 1}`,
    label: f.label,
    targetNodeIds: f.node ? [f.node] : [],
    symptom: f.lesson || f.label,
    mitigationCmdRef: firstCmd,
    errorRef: firstErr,
    runbook: f.lesson || '',
  }));

  const quiz = (bp.quiz || []).map((q, idx) => ({
    id: `${bp.id}-q${idx + 1}`,
    type: q.type || 'mcq',
    prompt: q.q || q.prompt || '',
    options: Array.isArray(q.opts || q.options) ? q.opts || q.options : [],
    answer: q.ans ?? q.answer ?? 0,
    explain: q.why || q.explain || '',
    commandRef: q.cmd || q.commandRef || firstCmd,
    snippet: q.code || q.snippet || null,
  }));

  const interviewQuestions = (bp.interviews || []).map((iv, idx) => ({
    id: `${bp.id}-iq${idx + 1}`,
    topicTag: iv.tag || 'Architecture',
    prompt: iv.q || '',
    hint: Array.isArray(iv.hints) ? iv.hints.join(' · ') : iv.hint || '',
    answer: iv.a || '',
    followUpBranch: {
      trigger: iv.branch?.ifSay || 'Deep-dive follow-up',
      ask: iv.branch?.ask || 'How would you handle the bottleneck at 10× traffic?',
      goodSignal: 'Identifies exact saturation point, blast radius, and mitigation.',
    },
  }));

  return {
    id: bp.id,
    number: bp.n,
    pill: bp.short || bp.title,
    title: bp.title,
    subtitle: bp.blurb || '',
    category: 'Core Architecture',
    difficulty: bp.difficulty || 'Senior',
    sloP99Ms: bp.sla?.p99 ?? 150,
    availability: bp.sla?.avail ?? '99.95%',
    baseQps: bp.baseQps || 4000,
    visualizerKey: 'unix',
    nodes,
    edges,
    buildSteps,
    failurePresets,
    quiz,
    interviewQuestions,
  };
}

export const DESIGNS_01_TO_10 = (RAW_01_TO_10 || []).map(normalizeBatch1);
export default DESIGNS_01_TO_10;

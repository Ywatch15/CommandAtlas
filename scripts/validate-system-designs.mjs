// Run: npx tsx scripts/validate-system-designs.mjs
// Verifies schema parity, graph integrity and slug grounding for blueprints #11-#20.
const pick = (m) =>
  m && m.default && Object.keys(m).length <= 2 && !m.DESIGNS_11_TO_20 && m.default.DESIGNS_11_TO_20
    ? m.default
    : m;
const d11 = pick(await import('../apps/web/src/system-design/blueprints/designs11To20.js'));
const audit = pick(await import('../apps/web/src/system-design/slugAudit.js'));
const eng = pick(await import('../apps/web/src/system-design/engine.js'));
const DESIGNS_11_TO_20 = d11.DESIGNS_11_TO_20 || d11.default.DESIGNS_11_TO_20;
const { auditDesign, auditBatch2 } = audit.auditDesign ? audit : audit.default;
const { evaluate, buildGraph } = eng.evaluate ? eng : eng.default;

const errors = [];
const req = [
  'id',
  'number',
  'title',
  'subtitle',
  'category',
  'difficulty',
  'sloP99Ms',
  'availability',
  'visualizerKey',
];
const VIS = [
  'bash',
  'commandGraph',
  'docker',
  'kernel',
  'kubectl',
  'networking',
  'permissions',
  'sshDag',
  'storageDag',
  'unix',
];
const types = new Set();
let interviewTotal = 0;

for (const d of DESIGNS_11_TO_20) {
  const tag = `#${d.number}`;
  for (const k of req) if (d[k] == null) errors.push(`${tag} missing ${k}`);
  if (!VIS.includes(d.visualizerKey)) errors.push(`${tag} bad visualizerKey`);
  if (d.nodes.length < 8 || d.nodes.length > 11) errors.push(`${tag} nodes=${d.nodes.length}`);
  const ids = new Set(d.nodes.map((n) => n.id));
  if (ids.size !== d.nodes.length) errors.push(`${tag} duplicate node ids`);
  for (const n of d.nodes) {
    for (const f of ['commandRefs', 'errorRefs', 'taskRefs', 'workflowRefs', 'visualRefs']) {
      if (!Array.isArray(n[f])) errors.push(`${tag} node ${n.id} missing ${f}`);
    }
    if (!(n.latencyMs > 0) || !(n.capacityQps > 0)) errors.push(`${tag} node ${n.id} bad numbers`);
  }
  const eids = new Set();
  for (const e of d.edges) {
    if (eids.has(e.id)) errors.push(`${tag} duplicate edge ${e.id}`);
    eids.add(e.id);
    if (!ids.has(e.from) || !ids.has(e.to)) errors.push(`${tag} dangling edge ${e.id}`);
    for (const f of ['protocol', 'latencyMs', 'backpressure', 'isCritical'])
      if (e[f] === undefined) errors.push(`${tag} edge ${e.id} missing ${f}`);
  }
  if (d.buildSteps.length !== 5) errors.push(`${tag} buildSteps=${d.buildSteps.length}`);
  if (d.failurePresets.length !== 3) errors.push(`${tag} presets=${d.failurePresets.length}`);
  for (const p of d.failurePresets) {
    for (const t of p.targetNodeIds)
      if (!ids.has(t)) errors.push(`${tag} preset ${p.id} bad target ${t}`);
    for (const f of ['id', 'label', 'symptom', 'mitigationCmdRef', 'errorRef'])
      if (!p[f]) errors.push(`${tag} preset missing ${f}`);
  }
  if (d.quiz.length < 3 || d.quiz.length > 4) errors.push(`${tag} quiz=${d.quiz.length}`);
  for (const q of d.quiz) {
    types.add(q.type);
    if (!q.options || !q.explain || !q.commandRef || q.answer === undefined)
      errors.push(`${tag} quiz ${q.id} incomplete`);
    const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
    if (ans.some((a) => a < 0 || a >= q.options.length))
      errors.push(`${tag} quiz ${q.id} answer out of range`);
  }
  if (new Set(d.quiz.map((q) => q.type)).size < 3) errors.push(`${tag} quiz types not mixed`);
  if (d.interviewQuestions.length < 3 || d.interviewQuestions.length > 4)
    errors.push(`${tag} interview=${d.interviewQuestions.length}`);
  interviewTotal += d.interviewQuestions.length;
  for (const q of d.interviewQuestions) {
    for (const f of ['topicTag', 'prompt', 'hint', 'answer', 'followUpBranch'])
      if (!q[f]) errors.push(`${tag} interview ${q.id} missing ${f}`);
  }
  const a = auditDesign(d);
  if (a.unverified)
    errors.push(
      `${tag} unverified: ${a.unverifiedItems.map((i) => i.type + ':' + i.slug).join(', ')}`
    );

  // simulation sanity at normal load
  const g = buildGraph(d, null);
  const ev = evaluate(d, g, 8000, new Set());
  const hi = evaluate(d, g, 1000000, new Set());
  if (ev.status !== 'ok') errors.push(`${tag} normal load status=${ev.status} ${ev.message}`);
  console.log(
    `${tag} ${d.title.slice(0, 34).padEnd(34)} nodes=${d.nodes.length} edges=${d.edges.length} slowest=${ev.slowest && Math.round(ev.slowest.latency)}ms/${d.sloP99Ms} @1M=${hi.slowest && Math.round(hi.slowest.latency)}ms sat=${hi.saturated.length} refs=${a.verified}/${a.total}`
  );
  for (const p of d.failurePresets) {
    const f = evaluate(d, g, 8000, new Set(p.targetNodeIds));
    console.log(
      `     - ${p.label.padEnd(20)} -> ${f.status}${f.degraded ? ' (degraded)' : ''}: ${f.message}`
    );
  }
}
console.log('types:', [...types].join(','), '| interview total:', interviewTotal);
console.log('batch2 audit:', auditBatch2(DESIGNS_11_TO_20));
if (interviewTotal < 30 || interviewTotal > 40) errors.push(`interview total ${interviewTotal}`);
if (errors.length) {
  console.error('ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('OK');

'use client';

import { useMemo, useState } from 'react';
import { fmtQps } from '../engine';
import {
  REF_TYPES,
  getRefHref,
  isVerified,
  SANDBOX_COUNT,
  EXPORT_TIMESTAMP,
  VERIFIED_VISUALIZERS,
} from '../slugAudit';

export const TABS = [
  { id: 'inspect', label: 'Inspect' },
  { id: 'build', label: 'Build' },
  { id: 'parts', label: 'Parts' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'interview', label: 'Interview' },
  { id: 'audit', label: 'Audit' },
];

export const QUIZ_POINTS = 5;

export function isQuizCorrect(q, sel) {
  if (q.type === 'multi') {
    const a = [...q.answer].sort().join(',');
    const s = [...(Array.isArray(sel) ? sel : [])].sort().join(',');
    return a === s;
  }
  return sel === q.answer;
}

// A reference chip. Verified slugs render as plain chips (or links when ENABLE_REF_LINKS is on);
// unverified slugs are flagged and never linked.
function RefChip({ type, slug }) {
  const ok = isVerified(type, slug);
  const href = getRefHref(type, slug);
  const cls = `sdp-ref sdp-ref--${type}${ok ? '' : ' is-bad'}`;
  const title = ok
    ? `${REF_TYPES[type].label.slice(0, -1)} · verified in CommandAtlas export`
    : 'Unverified slug - see the Audit tab';
  if (href) {
    return (
      <a className={cls} href={href} title={title}>
        {slug}
      </a>
    );
  }
  return (
    <span className={cls} title={title}>
      {ok ? '' : '⚠ '}
      {slug}
    </span>
  );
}

function RefGroup({ title, type, slugs }) {
  if (!slugs || !slugs.length) return null;
  return (
    <div className="sdp-refgroup">
      <div className="sdp-label">{title}</div>
      <div className="sdp-refs">
        {slugs.map((s) => (
          <RefChip key={`${type}-${s}`} type={type} slug={s} />
        ))}
      </div>
    </div>
  );
}

function StateBadge({ state }) {
  const text =
    {
      ok: 'Healthy',
      hot: 'Running hot',
      saturated: 'Saturated',
      failed: 'Failed',
      impacted: 'In blast radius',
    }[state] || state;
  return <span className={`sdp-badge sdp-badge--${state}`}>{text}</span>;
}

/* ───────────────────────── Inspect ───────────────────────── */
function InspectTab({
  design,
  graph,
  evalResult,
  selected,
  qps,
  onSelect,
  onToggleFail,
  onDelete,
}) {
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);
  const node = selected && selected.type === 'node' ? byId.get(selected.id) : null;
  const edge =
    selected && selected.type === 'edge' ? graph.edges.find((e) => e.id === selected.id) : null;

  if (node) {
    const info = evalResult.nodeInfo[node.id];
    const up = graph.edges
      .filter((e) => e.to === node.id)
      .map((e) => byId.get(e.from))
      .filter(Boolean);
    const down = graph.edges
      .filter((e) => e.from === node.id)
      .map((e) => byId.get(e.to))
      .filter(Boolean);
    const failed = evalResult.failed.has(node.id);
    // blast radius if this node were to fail
    const reach = new Set();
    const q = [node.id];
    while (q.length) {
      const id = q.shift();
      for (const e of graph.edges) {
        if (e.from === id && !reach.has(e.to) && e.to !== node.id) {
          reach.add(e.to);
          q.push(e.to);
        }
      }
    }
    return (
      <div className="sdp-pane">
        <div className="sdp-pane-head">
          <div>
            <div className="sdp-eyebrow-sm">{node.kind}</div>
            <h3 className="sdp-h3">{node.label}</h3>
          </div>
          <StateBadge state={info.state} />
        </div>
        {node.note && <p className="sdp-p">{node.note}</p>}
        <div className="sdp-metrics">
          <div>
            <span>Base latency</span>
            <b>{node.latencyMs}ms</b>
          </div>
          <div>
            <span>Effective @ {fmtQps(qps)}</span>
            <b>{Number.isFinite(info.effLatency) ? `${Math.round(info.effLatency)}ms` : '∞'}</b>
          </div>
          <div>
            <span>Capacity</span>
            <b>{fmtQps(node.capacityQps)} qps</b>
          </div>
          <div>
            <span>Load</span>
            <b>
              {fmtQps(info.load)} qps · {Math.round(info.util * 100)}%
            </b>
          </div>
        </div>
        <button
          type="button"
          className={`sdp-btn sdp-btn--wide${failed ? ' is-on' : ''}`}
          onClick={() => onToggleFail(node.id)}
        >
          {failed ? 'Clear failure on this node' : 'Inject failure on this node'}
        </button>
        <div className="sdp-label">Blast radius if it fails ({reach.size} downstream)</div>
        <div className="sdp-refs">
          {reach.size === 0 && (
            <span className="sdp-muted">Leaf component: no downstream dependants.</span>
          )}
          {Array.from(reach).map((id) => (
            <button
              key={id}
              type="button"
              className="sdp-ref sdp-ref--link"
              onClick={() => onSelect({ type: 'node', id })}
            >
              {byId.get(id).label}
            </button>
          ))}
        </div>
        <div className="sdp-label">Upstream</div>
        <div className="sdp-refs">
          {up.length === 0 && <span className="sdp-muted">Entry point</span>}
          {up.map((n) => (
            <button
              key={n.id}
              type="button"
              className="sdp-ref sdp-ref--link"
              onClick={() => onSelect({ type: 'node', id: n.id })}
            >
              {n.label}
            </button>
          ))}
        </div>
        <div className="sdp-label">Downstream</div>
        <div className="sdp-refs">
          {down.length === 0 && <span className="sdp-muted">Terminal component</span>}
          {down.map((n) => (
            <button
              key={n.id}
              type="button"
              className="sdp-ref sdp-ref--link"
              onClick={() => onSelect({ type: 'node', id: n.id })}
            >
              {n.label}
            </button>
          ))}
        </div>
        <RefGroup title="Commands" type="command" slugs={node.commandRefs} />
        <RefGroup title="Errors" type="error" slugs={node.errorRefs} />
        <RefGroup title="Tasks" type="task" slugs={node.taskRefs} />
        <RefGroup title="Workflows" type="workflow" slugs={node.workflowRefs} />
        <RefGroup title="Visualizers" type="visual" slugs={node.visualRefs} />
      </div>
    );
  }

  if (edge) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    const st = (evalResult.edgeInfo[edge.id] || {}).state || 'ok';
    return (
      <div className="sdp-pane">
        <div className="sdp-pane-head">
          <div>
            <div className="sdp-eyebrow-sm">link</div>
            <h3 className="sdp-h3">
              {from ? from.label : edge.from} → {to ? to.label : edge.to}
            </h3>
          </div>
          <StateBadge
            state={
              st === 'failed'
                ? 'failed'
                : st === 'impacted'
                  ? 'impacted'
                  : st === 'hot'
                    ? 'hot'
                    : 'ok'
            }
          />
        </div>
        <div className="sdp-metrics">
          <div>
            <span>Protocol</span>
            <b>{edge.protocol}</b>
          </div>
          <div>
            <span>Latency</span>
            <b>{edge.latencyMs}ms</b>
          </div>
          <div>
            <span>Backpressure</span>
            <b>{edge.backpressure}</b>
          </div>
          <div>
            <span>Request path</span>
            <b>
              {edge.isCritical
                ? 'Critical'
                : edge.backpressure === 'queue'
                  ? 'Async'
                  : 'Side channel'}
            </b>
          </div>
        </div>
        <button
          type="button"
          className="sdp-btn sdp-btn--wide"
          onClick={() => onDelete('edge', edge.id)}
        >
          Delete this link
        </button>
      </div>
    );
  }

  return (
    <div className="sdp-pane">
      <p className="sdp-p">
        Select a component on the canvas to inspect its latency, capacity, blast radius and grounded
        CommandAtlas references.
      </p>
      <ul className="sdp-bullets">
        <li>Drag nodes to rearrange; drag the background to pan; pinch or scroll to zoom.</li>
        <li>Use the Connect and Delete tools in the toolbar to rewire the architecture.</li>
        <li>
          Inject a failure from the <span className="sdp-hl">simulator</span> to see the blast
          radius light up.
        </li>
      </ul>
      <div className="sdp-label">Blueprint facts</div>
      <div className="sdp-metrics">
        <div>
          <span>Category</span>
          <b>{design.category}</b>
        </div>
        <div>
          <span>Difficulty</span>
          <b>{design.difficulty}</b>
        </div>
        <div>
          <span>Components</span>
          <b>
            {graph.nodes.length} nodes · {graph.edges.length} links
          </b>
        </div>
        <div>
          <span>Visualizer</span>
          <b>{design.visualizerKey}</b>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Build ───────────────────────── */
function BuildTab({ design, buildState, onToggleStep }) {
  const [open, setOpen] = useState(design.buildSteps[0].id);
  const done = design.buildSteps.filter((s) => buildState[s.id]).length;
  return (
    <div className="sdp-pane">
      <div className="sdp-progress-row">
        <span className="sdp-label">Guided build</span>
        <span className="sdp-muted">
          {done}/{design.buildSteps.length} stages complete
        </span>
      </div>
      <div className="sdp-bar">
        <i style={{ width: `${(done / design.buildSteps.length) * 100}%` }} />
      </div>
      {design.buildSteps.map((s, i) => {
        const isOpen = open === s.id;
        return (
          <section
            key={s.id}
            className={`sdp-step${isOpen ? ' is-open' : ''}${buildState[s.id] ? ' is-done' : ''}`}
          >
            <header className="sdp-step-head">
              <button
                type="button"
                className={`sdp-check${buildState[s.id] ? ' is-on' : ''}`}
                aria-label={buildState[s.id] ? 'Mark stage incomplete' : 'Mark stage complete'}
                onClick={() => onToggleStep(s.id)}
              >
                {buildState[s.id] ? '✓' : i + 1}
              </button>
              <button
                type="button"
                className="sdp-step-title"
                onClick={() => setOpen(isOpen ? null : s.id)}
                aria-expanded={isOpen}
              >
                <span className="sdp-eyebrow-sm">{s.stage}</span>
                <span>{s.title}</span>
              </button>
            </header>
            {isOpen && (
              <div className="sdp-step-body">
                <p className="sdp-p">{s.goal}</p>
                <ul className="sdp-bullets">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <div className="sdp-label">Back-of-envelope</div>
                <div className="sdp-math">{s.math}</div>
                <div className="sdp-label">
                  CLI · <RefChip type="command" slug={s.commandRef} />
                </div>
                <pre className="sdp-code">{s.example}</pre>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Parts ───────────────────────── */
function PartsTab({ design, graph, evalResult, onSelect, onPickNode }) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  return (
    <div className="sdp-pane">
      <div className="sdp-label">Components ({graph.nodes.length})</div>
      <ul className="sdp-parts">
        {graph.nodes.map((n) => {
          const info = evalResult.nodeInfo[n.id];
          return (
            <li key={n.id}>
              <button type="button" className="sdp-part" onClick={() => onPickNode(n.id)}>
                <span className={`sdp-dot sdp-dot--${info.state}`} />
                <span className="sdp-part-main">
                  <b>{n.label}</b>
                  <small>
                    {n.kind} ·{' '}
                    {n.latencyMs >= 1000
                      ? `${+(n.latencyMs / 1000).toFixed(1)}s`
                      : `${n.latencyMs}ms`}{' '}
                    · {fmtQps(n.capacityQps)} qps
                  </small>
                </span>
                <span className="sdp-part-util">{Math.round(info.util * 100)}%</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sdp-label">Links ({graph.edges.length})</div>
      <ul className="sdp-links">
        {graph.edges.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className="sdp-link-row"
              onClick={() => onSelect({ type: 'edge', id: e.id })}
            >
              <span>
                {(byId.get(e.from) || {}).label || e.from} → {(byId.get(e.to) || {}).label || e.to}
              </span>
              <small>
                {e.protocol} · {e.latencyMs}ms · {e.backpressure}
                {e.isCritical ? ' · critical' : ''}
              </small>
            </button>
          </li>
        ))}
      </ul>
      <div className="sdp-label">Visualizer</div>
      <div className="sdp-card">
        <RefChip type="visual" slug={design.visualizerKey} />
        <p className="sdp-muted sdp-mt">
          Rendered through the verified <code>visualizerKey</code>. No sandbox routes are linked
          (the export lists {SANDBOX_COUNT} sandboxes).
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────── Quiz ───────────────────────── */
const TYPE_LABEL = { mcq: 'MCQ', multi: 'MULTI', predict: 'PREDICT', fix: 'FIX' };

function QuizTab({ design, quizState, onAnswer, onReset }) {
  const [draft, setDraft] = useState({});
  const total = design.quiz.length * QUIZ_POINTS;
  const score = design.quiz.reduce(
    (s, q) => s + (quizState[q.id] && quizState[q.id].correct ? QUIZ_POINTS : 0),
    0
  );

  const toggle = (q, i) => {
    if (quizState[q.id]) return;
    setDraft((d) => {
      if (q.type === 'multi') {
        const cur = Array.isArray(d[q.id]) ? d[q.id] : [];
        return { ...d, [q.id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] };
      }
      return { ...d, [q.id]: i };
    });
  };

  return (
    <div className="sdp-pane">
      <div className="sdp-progress-row">
        <span className="sdp-label">Knowledge check</span>
        <span className="sdp-score">
          {score}/{total}
        </span>
      </div>
      {design.quiz.map((q, qi) => {
        const saved = quizState[q.id];
        const sel = saved ? saved.sel : draft[q.id];
        const selArr = Array.isArray(sel) ? sel : sel === undefined ? [] : [sel];
        const answers = Array.isArray(q.answer) ? q.answer : [q.answer];
        const canCheck = q.type === 'multi' ? selArr.length > 0 : sel !== undefined;
        return (
          <article key={q.id} className="sdp-q">
            <header className="sdp-q-head">
              <span className="sdp-tag">{TYPE_LABEL[q.type]}</span>
              <span className="sdp-muted">
                Q{qi + 1} · {QUIZ_POINTS} pts
              </span>
            </header>
            <p className="sdp-p sdp-q-prompt">{q.prompt}</p>
            {q.snippet && <pre className="sdp-code">{q.snippet}</pre>}
            <div className="sdp-opts" role={q.type === 'multi' ? 'group' : 'radiogroup'}>
              {q.options.map((o, i) => {
                const chosen = selArr.includes(i);
                let cls = 'sdp-opt';
                if (chosen) cls += ' is-chosen';
                if (saved) {
                  if (answers.includes(i)) cls += ' is-right';
                  else if (chosen) cls += ' is-wrong';
                }
                return (
                  <button
                    key={i}
                    type="button"
                    className={cls}
                    onClick={() => toggle(q, i)}
                    aria-pressed={chosen}
                    disabled={!!saved}
                  >
                    <span className="sdp-opt-mark">
                      {q.type === 'multi' ? (chosen ? '☑' : '☐') : chosen ? '◉' : '○'}
                    </span>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
            {!saved && (
              <button
                type="button"
                className="sdp-btn is-on"
                disabled={!canCheck}
                onClick={() => onAnswer(q.id, sel, isQuizCorrect(q, sel))}
              >
                Check answer
              </button>
            )}
            {saved && (
              <div className={`sdp-explain ${saved.correct ? 'is-right' : 'is-wrong'}`}>
                <b>{saved.correct ? `Correct · +${QUIZ_POINTS}` : 'Not quite'}</b>
                <p>{q.explain}</p>
                <div className="sdp-refs">
                  <RefChip type="command" slug={q.commandRef} />
                </div>
              </div>
            )}
          </article>
        );
      })}
      <button type="button" className="sdp-btn" onClick={onReset}>
        Reset quiz
      </button>
    </div>
  );
}

/* ───────────────────────── Interview ───────────────────────── */
function InterviewTab({ design }) {
  const [shown, setShown] = useState({});
  const flip = (key) => setShown((s) => ({ ...s, [key]: !s[key] }));
  return (
    <div className="sdp-pane">
      <div className="sdp-progress-row">
        <span className="sdp-label">Cross-questions</span>
        <span className="sdp-muted">{design.interviewQuestions.length} Staff/Senior prompts</span>
      </div>
      {design.interviewQuestions.map((q, i) => (
        <article key={q.id} className="sdp-q">
          <header className="sdp-q-head">
            <span className="sdp-tag">{q.topicTag}</span>
            <span className="sdp-muted">Q{i + 1}</span>
          </header>
          <p className="sdp-p sdp-q-prompt">{q.prompt}</p>
          <div className="sdp-row">
            <button
              type="button"
              className={`sdp-btn${shown[`${q.id}h`] ? ' is-on' : ''}`}
              onClick={() => flip(`${q.id}h`)}
            >
              Hint
            </button>
            <button
              type="button"
              className={`sdp-btn${shown[`${q.id}a`] ? ' is-on' : ''}`}
              onClick={() => flip(`${q.id}a`)}
            >
              Answer
            </button>
            <button
              type="button"
              className={`sdp-btn${shown[`${q.id}f`] ? ' is-on' : ''}`}
              onClick={() => flip(`${q.id}f`)}
            >
              Follow-up
            </button>
          </div>
          {shown[`${q.id}h`] && <div className="sdp-callout">💡 {q.hint}</div>}
          {shown[`${q.id}a`] && <div className="sdp-answer">{q.answer}</div>}
          {shown[`${q.id}f`] && (
            <div className="sdp-branch">
              <div>
                <span className="sdp-label">If</span> {q.followUpBranch.trigger}
              </div>
              <div>
                <span className="sdp-label">Ask</span> {q.followUpBranch.ask}
              </div>
              <div>
                <span className="sdp-label">Strong signal</span> {q.followUpBranch.goodSignal}
              </div>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

/* ───────────────────────── Audit ───────────────────────── */
function AuditTab({ design, audit, globalAudit }) {
  const pct = audit.total ? Math.round((audit.verified / audit.total) * 100) : 100;
  return (
    <div className="sdp-pane">
      <div className="sdp-audit-top">
        <div className={`sdp-audit-big${audit.unverified ? ' is-bad' : ''}`}>
          {audit.verified}/{audit.total}
        </div>
        <div>
          <div className="sdp-label">
            Slugs verified · #{String(design.number).padStart(2, '0')}
          </div>
          <div className="sdp-muted">
            {audit.unverified === 0
              ? 'Every reference exists in the export.'
              : `${audit.unverified} unverified - no link is rendered for these.`}
          </div>
        </div>
      </div>
      <div className="sdp-bar">
        <i style={{ width: `${pct}%` }} />
      </div>
      <div className="sdp-label">By type</div>
      <table className="sdp-table">
        <tbody>
          {Object.entries(REF_TYPES).map(([type, meta]) => (
            <tr key={type}>
              <td>{meta.label}</td>
              <td className="sdp-num">
                {audit.byType[type].verified}/{audit.byType[type].total}
              </td>
            </tr>
          ))}
          <tr>
            <td>All loaded blueprints</td>
            <td className="sdp-num">
              {globalAudit.verified}/{globalAudit.total}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="sdp-label">Unverified slugs</div>
      {audit.unverifiedItems.length === 0 ? (
        <div className="sdp-card sdp-ok">
          None. All commandRef, errorRef, taskRef, workflowRef and visualRef values were found.
        </div>
      ) : (
        <ul className="sdp-unver">
          {audit.unverifiedItems.map((i) => (
            <li key={`${i.type}:${i.slug}`}>
              <RefChip type={i.type} slug={i.slug} />
              <small>
                {i.type} · {i.where.slice(0, 3).join(', ')}
              </small>
            </li>
          ))}
        </ul>
      )}
      <div className="sdp-label">Sandboxes</div>
      <div className="sdp-card">
        <p className="sdp-muted">
          The export contains <b>{SANDBOX_COUNT}</b> sandboxes, so <code>/sandboxes/*</code> links
          are never emitted. This blueprint uses the verified visualizer{' '}
          <RefChip type="visual" slug={design.visualizerKey} /> ({VERIFIED_VISUALIZERS.length}{' '}
          visualizers available).
        </p>
      </div>
      <div className="sdp-label">Verified references</div>
      {Object.entries(REF_TYPES).map(([type, meta]) => {
        const items = audit.items.filter((i) => i.type === type && i.verified);
        if (!items.length) return null;
        return (
          <div key={type} className="sdp-refgroup">
            <div className="sdp-muted sdp-mb">{meta.label}</div>
            <div className="sdp-refs">
              {items.map((i) => (
                <RefChip key={i.slug} type={type} slug={i.slug} />
              ))}
            </div>
          </div>
        );
      })}
      <p className="sdp-muted sdp-mt">Export snapshot: {EXPORT_TIMESTAMP}</p>
    </div>
  );
}

export default function Inspector(props) {
  const { tab, setTab } = props;
  return (
    <aside className="sdp-rail" aria-label="Inspector">
      <div className="sdp-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`sdp-tab${tab === t.id ? ' is-on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="sdp-rail-body">
        {tab === 'inspect' && (
          <InspectTab
            design={props.design}
            graph={props.graph}
            evalResult={props.evalResult}
            selected={props.selected}
            qps={props.qps}
            onSelect={props.onSelect}
            onToggleFail={props.onToggleFail}
            onDelete={props.onDelete}
          />
        )}
        {tab === 'build' && (
          <BuildTab
            design={props.design}
            buildState={props.buildState}
            onToggleStep={props.onToggleStep}
          />
        )}
        {tab === 'parts' && (
          <PartsTab
            design={props.design}
            graph={props.graph}
            evalResult={props.evalResult}
            onSelect={(s) => {
              props.onSelect(s);
              setTab('inspect');
            }}
            onPickNode={(id) => {
              props.onSelect({ type: 'node', id });
              setTab('inspect');
            }}
          />
        )}
        {tab === 'quiz' && (
          <QuizTab
            design={props.design}
            quizState={props.quizState}
            onAnswer={props.onAnswer}
            onReset={props.onResetQuiz}
          />
        )}
        {tab === 'interview' && <InterviewTab design={props.design} />}
        {tab === 'audit' && (
          <AuditTab design={props.design} audit={props.audit} globalAudit={props.globalAudit} />
        )}
      </div>
    </aside>
  );
}

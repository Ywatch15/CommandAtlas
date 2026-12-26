import { useMemo, useState } from 'react';
import { KINDS, fmtMs, fmtQps } from '../engine/graph';
import { STAGES, TAG_LIST } from '../blueprints/designs01To10';
import { CliCard, FailureBadge, RefChip } from './SafeRef';
import { auditNodes, inventoryCounts, INVENTORY_GENERATED_AT } from '../slugRegistry';

const Group = ({ title, count, children }) =>
  count ? (
    <div className="sdp-group">
      <h4 className="sdp-group__title">
        {title} <span className="sdp-count">{count}</span>
      </h4>
      <div className="sdp-group__body">{children}</div>
    </div>
  ) : null;

/* ------------------------------------------------------------------ Inspector */
export function InspectorPanel({
  node,
  sim,
  edges,
  nodesById,
  isFailed,
  onToggleFail,
  onRep,
  onRemove,
  onRename,
  onSelect,
}) {
  if (!node) {
    return (
      <div className="sdp-panel">
        <p className="sdp-empty">
          Select a component on the canvas to inspect its latency, capacity, blast radius and
          grounded CommandAtlas references.
        </p>
        <ul className="sdp-tips">
          <li>Drag nodes to rearrange; drag the background to pan; pinch or scroll to zoom.</li>
          <li>Use the Connect and Delete tools in the toolbar to rewire the architecture.</li>
          <li>Inject a failure from the simulator to see the blast radius light up.</li>
        </ul>
      </div>
    );
  }
  const kind = KINDS[node.kind] || KINDS.service;
  const st = sim.status[node.id];
  const ins = edges.filter((e) => e.to === node.id);
  const outs = edges.filter((e) => e.from === node.id);
  const noRefs = !(
    node.commandRefs?.length ||
    node.errorRefs?.length ||
    node.taskRefs?.length ||
    node.workflowRefs?.length ||
    node.visualRefs?.length ||
    node.sandboxRef
  );
  return (
    <div className="sdp-panel">
      <div className="sdp-insp-head">
        <span className="sdp-insp-icon" aria-hidden="true">
          {kind.icon}
        </span>
        <div className="sdp-insp-titlebox">
          <input
            className="sdp-input"
            value={node.label}
            onChange={(e) => onRename(node.id, e.target.value)}
            aria-label="Component name"
          />
          <span className="sdp-muted">{kind.label}</span>
        </div>
        <span className={`sdp-status sdp-status--${st}`}>{st}</span>
      </div>
      {node.note && <p className="sdp-note">{node.note}</p>}
      <dl className="sdp-stats">
        <div>
          <dt>Load</dt>
          <dd>{fmtQps(sim.load[node.id] || 0)} qps</dd>
        </div>
        <div>
          <dt>Capacity</dt>
          <dd>{node.cap >= 1e8 ? '∞' : fmtQps(node.cap * (node.rep || 1))}</dd>
        </div>
        <div>
          <dt>Util</dt>
          <dd>{Math.round((sim.util[node.id] || 0) * 100)}%</dd>
        </div>
        <div>
          <dt>Latency</dt>
          <dd>{fmtMs(sim.lat[node.id] || 0)}</dd>
        </div>
      </dl>
      <div className="sdp-row">
        <div className="sdp-stepper" role="group" aria-label="Replicas">
          <button
            type="button"
            className="sdp-btn sdp-btn--sq"
            onClick={() => onRep(node.id, -1)}
            aria-label="Fewer replicas"
          >
            −
          </button>
          <span className="sdp-stepper__v">×{node.rep || 1} replicas</span>
          <button
            type="button"
            className="sdp-btn sdp-btn--sq"
            onClick={() => onRep(node.id, 1)}
            aria-label="More replicas"
          >
            +
          </button>
        </div>
        <button
          type="button"
          className={`sdp-btn ${isFailed ? 'sdp-btn--danger-on' : 'sdp-btn--danger'}`}
          onClick={() => onToggleFail(node.id)}
        >
          {isFailed ? 'Restore' : 'Inject failure'}
        </button>
      </div>
      {isFailed && (
        <p className="sdp-blast">
          Blast radius: <b>{sim.blast.downstream.length}</b> downstream impacted,{' '}
          <b>{sim.blast.upstream.length}</b> upstream retrying.
        </p>
      )}
      <Group title="Upstream" count={ins.length}>
        {ins.map((e) => (
          <button key={e.id} type="button" className="sdp-link" onClick={() => onSelect(e.from)}>
            ← {nodesById[e.from]?.label || e.from}
          </button>
        ))}
      </Group>
      <Group title="Downstream" count={outs.length}>
        {outs.map((e) => (
          <button key={e.id} type="button" className="sdp-link" onClick={() => onSelect(e.to)}>
            → {nodesById[e.to]?.label || e.to}
          </button>
        ))}
      </Group>
      <Group title="CLI cards" count={node.commandRefs?.length}>
        {node.commandRefs.map((s) => (
          <CliCard key={s} slug={s} />
        ))}
      </Group>
      <Group title="Failure badges" count={node.errorRefs?.length}>
        {node.errorRefs.map((s) => (
          <FailureBadge key={s} slug={s} />
        ))}
      </Group>
      <Group title="Tasks" count={node.taskRefs?.length}>
        {node.taskRefs.map((s) => (
          <RefChip key={s} kind="task" slug={s} />
        ))}
      </Group>
      <Group title="Workflows" count={node.workflowRefs?.length}>
        {node.workflowRefs.map((s) => (
          <RefChip key={s} kind="workflow" slug={s} />
        ))}
      </Group>
      <Group title="Visuals" count={node.visualRefs?.length}>
        {node.visualRefs.map((s) => (
          <RefChip key={s} kind="visual" slug={s} />
        ))}
      </Group>
      <Group title="Sandbox" count={node.sandboxRef ? 1 : 0}>
        <RefChip kind="sandbox" slug={node.sandboxRef} />
      </Group>
      {noRefs && (
        <p className="sdp-muted">Custom component: no CommandAtlas references attached.</p>
      )}
      <button
        type="button"
        className="sdp-btn sdp-btn--ghost sdp-btn--wide"
        onClick={() => onRemove(node.id)}
      >
        Delete component
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Builder */
export function BuilderPanel({ bp, stage, setStage, builderOn, setBuilderOn, checks, onCheck }) {
  const cur = bp.steps[stage - 1];
  const done = (s) => (checks?.[s] || []).length;
  const total = bp.steps.reduce((a, s) => a + s.checks.length, 0);
  const doneAll = Object.values(checks || {}).reduce((a, v) => a + v.length, 0);
  return (
    <div className="sdp-panel">
      <label className="sdp-toggle-row">
        <input
          type="checkbox"
          checked={builderOn}
          onChange={(e) => setBuilderOn(e.target.checked)}
        />
        <span>
          <b>Guided build</b>
          <span className="sdp-muted"> reveal components stage by stage</span>
        </span>
      </label>
      <div
        className="sdp-meter"
        role="progressbar"
        aria-valuenow={doneAll}
        aria-valuemax={total}
        aria-label="Checklist progress"
      >
        <i style={{ width: `${(doneAll / total) * 100}%` }} />
      </div>
      <p className="sdp-muted sdp-small">
        {doneAll}/{total} checklist items · SLO p99 &lt; {bp.sla.p99}ms · availability{' '}
        {bp.sla.avail}
      </p>
      <ol className="sdp-stages">
        {STAGES.map((name, i) => (
          <li key={name}>
            <button
              type="button"
              className={`sdp-stage${stage === i + 1 ? ' is-active' : ''}${done(i + 1) === bp.steps[i].checks.length ? ' is-done' : ''}`}
              onClick={() => setStage(i + 1)}
            >
              <span className="sdp-stage__n">{i + 1}</span>
              <span className="sdp-stage__t">{name}</span>
              <span className="sdp-stage__c">
                {done(i + 1)}/{bp.steps[i].checks.length}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="sdp-card">
        <h4 className="sdp-card__title">
          Stage {stage}: {STAGES[stage - 1]}
        </h4>
        <p>{cur.goal}</p>
        <ul className="sdp-checks">
          {cur.checks.map((c, i) => {
            const on = (checks?.[stage] || []).includes(i);
            return (
              <li key={c}>
                <label className="sdp-check">
                  <input type="checkbox" checked={on} onChange={() => onCheck(stage, i)} />
                  <span>{c}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="sdp-row">
          <button
            type="button"
            className="sdp-btn"
            disabled={stage === 1}
            onClick={() => setStage(stage - 1)}
          >
            ← Back
          </button>
          <button
            type="button"
            className="sdp-btn sdp-btn--primary"
            disabled={stage === 5}
            onClick={() => setStage(stage + 1)}
          >
            Next stage →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Components palette */
export function PalettePanel({ onAdd }) {
  return (
    <div className="sdp-panel">
      <p className="sdp-muted">
        Tap a component to drop it in the middle of the canvas, then use the Connect tool to wire it
        in.
      </p>
      <div className="sdp-palette">
        {Object.entries(KINDS).map(([k, v]) => (
          <button key={k} type="button" className="sdp-pal" onClick={() => onAdd(k)}>
            <span className="sdp-pal__icon" aria-hidden="true">
              {v.icon}
            </span>
            <span className="sdp-pal__t">{v.label}</span>
            <span className="sdp-pal__m">
              {fmtMs(v.lat)} · {v.cap >= 1e8 ? '∞' : fmtQps(v.cap)} qps
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Quiz */
export function QuizPanel({ bp, answers, onAnswer, onReset, onFocus }) {
  const answered = Object.keys(answers || {}).length;
  const correct = bp.quiz.filter((q, i) => answers?.[i] === q.ans).length;
  return (
    <div className="sdp-panel">
      <div className="sdp-row sdp-row--between">
        <span className="sdp-scorechip">
          Score {correct}/{bp.quiz.length}
        </span>
        <button
          type="button"
          className="sdp-btn sdp-btn--ghost"
          onClick={onReset}
          disabled={!answered}
        >
          Reset quiz
        </button>
      </div>
      {bp.quiz.map((q, qi) => {
        const chosen = answers?.[qi];
        const has = chosen !== undefined;
        return (
          <div
            key={q.q}
            className="sdp-card"
            onMouseEnter={() => onFocus(q.focus)}
            onFocus={() => onFocus(q.focus)}
          >
            <p className="sdp-q">
              <span className="sdp-q__n">Q{qi + 1}</span> {q.q}
            </p>
            <div className="sdp-opts">
              {q.opts.map((o, oi) => {
                const state = !has
                  ? ''
                  : oi === q.ans
                    ? ' is-right'
                    : oi === chosen
                      ? ' is-wrong'
                      : '';
                return (
                  <button
                    key={o}
                    type="button"
                    className={`sdp-opt${state}`}
                    disabled={has}
                    onClick={() => onAnswer(qi, oi)}
                  >
                    <span className="sdp-opt__l">{String.fromCharCode(65 + oi)}</span>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
            {has && (
              <p className={`sdp-why ${chosen === q.ans ? 'is-right' : 'is-wrong'}`}>
                <b>{chosen === q.ans ? 'Correct. ' : 'Not quite. '}</b>
                {q.why}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Interview */
export function InterviewPanel({ bp, mastered, onMaster }) {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState({});
  const [hints, setHints] = useState({});
  const items = bp.questions
    .map((q, i) => ({ ...q, i }))
    .filter((q) => filter === 'all' || q.tag === filter);
  const tagsHere = TAG_LIST.filter((t) => bp.questions.some((q) => q.tag === t));
  return (
    <div className="sdp-panel">
      <div className="sdp-tagbar" role="group" aria-label="Filter by topic tag">
        <button
          type="button"
          className={`sdp-tag${filter === 'all' ? ' is-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All {bp.questions.length}
        </button>
        {tagsHere.map((t) => (
          <button
            key={t}
            type="button"
            className={`sdp-tag${filter === t ? ' is-active' : ''}`}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {items.map((q) => {
        const isOpen = !!open[q.i];
        const h = hints[q.i] || 0;
        return (
          <div key={q.q} className={`sdp-card sdp-iq${isOpen ? ' is-open' : ''}`}>
            <p className="sdp-q">
              <span className="sdp-q__n">#{q.i + 1}</span> {q.q}
            </p>
            {h > 0 && (
              <ul className="sdp-hints">
                {q.hints.slice(0, h).map((t, hi) => (
                  <li key={t}>
                    <span className="sdp-pill">Hint {hi + 1}</span> {t}
                  </li>
                ))}
              </ul>
            )}
            <div className="sdp-row">
              <button
                type="button"
                className="sdp-btn"
                disabled={h >= q.hints.length || isOpen}
                onClick={() => setHints((s) => ({ ...s, [q.i]: h + 1 }))}
              >
                {h >= q.hints.length ? 'No more hints' : `Hint ${h + 1}`}
              </button>
              <button
                type="button"
                className="sdp-btn sdp-btn--primary"
                aria-expanded={isOpen}
                onClick={() => setOpen((s) => ({ ...s, [q.i]: !isOpen }))}
              >
                {isOpen ? 'Hide answer' : 'Show answer'}
              </button>
            </div>
            {isOpen && (
              <div className="sdp-answer">
                <span className="sdp-pill sdp-pill--tag">{q.tag}</span>
                <p>{q.a}</p>
                <div className="sdp-branch">
                  <span className="sdp-pill">Follow-up branch</span>
                  <p>
                    <b>If they say:</b> “{q.branch.ifSay}”
                  </p>
                  <p>
                    <b>Ask:</b> {q.branch.ask}
                  </p>
                </div>
                <label className="sdp-check">
                  <input
                    type="checkbox"
                    checked={!!mastered?.[q.i]}
                    onChange={() => onMaster(q.i)}
                  />
                  <span>Mark as mastered</span>
                </label>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Audit */
export function AuditPanel({ nodes, blueprints }) {
  const here = useMemo(() => auditNodes(nodes), [nodes]);
  const all = useMemo(() => auditNodes(blueprints.flatMap((b) => b.nodes)), [blueprints]);
  const counts = inventoryCounts();
  return (
    <div className="sdp-panel">
      <div className="sdp-auditgrid">
        <div className="sdp-card">
          <h4 className="sdp-card__title">This blueprint</h4>
          <p className="sdp-bignum">
            {here.verified.length}
            <span className="sdp-muted">/{here.total} verified</span>
          </p>
          <p className="sdp-muted sdp-small">{here.unverified.length} unverified</p>
        </div>
        <div className="sdp-card">
          <h4 className="sdp-card__title">All {blueprints.length} blueprints</h4>
          <p className="sdp-bignum">
            {all.verified.length}
            <span className="sdp-muted">/{all.total} verified</span>
          </p>
          <p className="sdp-muted sdp-small">{all.unverified.length} unverified</p>
        </div>
      </div>
      <h4 className="sdp-group__title">Unverified slugs (no link emitted)</h4>
      {here.unverified.length === 0 && (
        <p className="sdp-muted">None on this blueprint. Every ref resolves in the inventory.</p>
      )}
      <ul className="sdp-auditlist">
        {here.unverified.map((u) => (
          <li key={u.node + u.slug}>
            <span className="sdp-pill sdp-pill--warn">Unverified Slug</span>
            <code>{u.slug}</code>
            <span className="sdp-muted">
              {' '}
              {u.kind} · on {u.nodeLabel}
            </span>
          </li>
        ))}
      </ul>
      <h4 className="sdp-group__title">Inventory seed</h4>
      <p className="sdp-muted sdp-small">Generated {INVENTORY_GENERATED_AT.slice(0, 10)}</p>
      <div className="sdp-inv">
        {Object.entries(counts).map(([k, v]) => (
          <span key={k} className={`sdp-chip${v === 0 ? ' sdp-chip--bad' : ''}`}>
            <span className="sdp-chip__kind">{k}</span>
            <span className="sdp-chip__text">{v}</span>
          </span>
        ))}
      </div>
      <p className="sdp-muted sdp-small">
        Empty buckets (sandboxes) mark every sandboxRef as Unverified until the export is refreshed.
      </p>
    </div>
  );
}

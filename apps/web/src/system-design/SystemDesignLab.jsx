'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './sdp.css';
import Canvas from './components/Canvas';
import Inspector, { QUIZ_POINTS } from './components/Inspector';
import {
  ALL_SYSTEM_DESIGNS,
  DEFAULT_DESIGN_ID,
  getDesignById,
  padNumber,
  resolveInitialDesignId,
} from './blueprints';
import { auditDesign, auditDesigns } from './slugAudit';
import {
  QPS_PRESETS,
  autoLayout,
  buildGraph,
  evaluate,
  fmtQps,
  qpsFromSlider,
  sliderFromQps,
} from './engine';
import { copyText, downloadBlob, renderCardPNG, toJSONExport, toMermaid } from './exporters';
import { SDP_KEYS, readJSON, readString, removeKey, writeJSON, writeString } from './storage';

const DEFAULT_PERF = { particles: true, splines: true, glows: true, labels: true, lite: false };
const EMPTY_DS = (id) => ({ id, edits: {}, quiz: {}, build: {} });

function loadDesignState(id) {
  return {
    id,
    edits: readJSON(SDP_KEYS.graph(id), {}) || {},
    quiz: readJSON(SDP_KEYS.quiz(id), {}) || {},
    build: readJSON(SDP_KEYS.build(id), {}) || {},
  };
}

export default function SystemDesignLab() {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [canvasMode, setCanvasMode] = useState('dots');
  const [perf, setPerf] = useState(DEFAULT_PERF);
  const [qps, setQps] = useState(8000);
  const [designId, setDesignId] = useState(DEFAULT_DESIGN_ID);
  const [ds, setDs] = useState(() => EMPTY_DS(DEFAULT_DESIGN_ID));
  const [tool, setTool] = useState('select');
  const [tab, setTab] = useState('inspect');
  const [selected, setSelected] = useState(null);
  const [failedIds, setFailedIds] = useState([]);
  const [fitSignal, setFitSignal] = useState(0);
  const [toast, setToast] = useState('');
  const pillsRef = useRef(null);

  const design = getDesignById(designId) || ALL_SYSTEM_DESIGNS[0];

  // ── hydrate from localStorage (client only) ──
  useEffect(() => {
    const id = resolveInitialDesignId();
    const t = readString(SDP_KEYS.theme, 'dark');
    const c = readString(SDP_KEYS.canvas, 'dots');
    const p = readJSON(SDP_KEYS.perf, null);
    const q = readJSON(SDP_KEYS.qps, null);
    setTheme(t === 'light' ? 'light' : 'dark');
    setCanvasMode(['dots', 'grid', 'none'].includes(c) ? c : 'dots');
    if (p && typeof p === 'object') setPerf({ ...DEFAULT_PERF, ...p });
    if (typeof q === 'number' && q >= 100 && q <= 10000000) setQps(q);
    setDesignId(id);
    setDs(loadDesignState(id));
    setFitSignal((n) => n + 1);
    setHydrated(true);
  }, []);

  // ── persistence ──
  useEffect(() => {
    if (hydrated) writeString(SDP_KEYS.theme, theme);
  }, [hydrated, theme]);
  useEffect(() => {
    if (hydrated) writeString(SDP_KEYS.canvas, canvasMode);
  }, [hydrated, canvasMode]);
  useEffect(() => {
    if (hydrated) writeJSON(SDP_KEYS.perf, perf);
  }, [hydrated, perf]);
  useEffect(() => {
    if (hydrated) writeJSON(SDP_KEYS.qps, qps);
  }, [hydrated, qps]);
  useEffect(() => {
    if (hydrated) writeString(SDP_KEYS.lastDesign, designId);
  }, [hydrated, designId]);
  useEffect(() => {
    if (!hydrated) return undefined;
    const t = setTimeout(() => {
      if (Object.keys(ds.edits).length) writeJSON(SDP_KEYS.graph(ds.id), ds.edits);
      else removeKey(SDP_KEYS.graph(ds.id));
      writeJSON(SDP_KEYS.quiz(ds.id), ds.quiz);
      writeJSON(SDP_KEYS.build(ds.id), ds.build);
    }, 250);
    return () => clearTimeout(t);
  }, [hydrated, ds]);

  // toast auto-hide
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // keep the active pill visible
  useEffect(() => {
    const box = pillsRef.current;
    if (!box) return;
    const el = box.querySelector(`[data-design="${designId}"]`);
    if (el)
      box.scrollTo({
        left: Math.max(0, el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2),
        behavior: 'smooth',
      });
  }, [designId, hydrated]);

  // ── derived ──
  const graph = useMemo(
    () => buildGraph(design, ds.id === design.id ? ds.edits : {}),
    [design, ds]
  );
  const failedSet = useMemo(() => new Set(failedIds), [failedIds]);
  const evalResult = useMemo(
    () => evaluate(design, graph, qps, failedSet),
    [design, graph, qps, failedSet]
  );
  const audit = useMemo(() => auditDesign(design), [design]);
  const globalAudit = useMemo(() => auditDesigns(ALL_SYSTEM_DESIGNS), []);
  const quizState = ds.id === design.id ? ds.quiz : {};
  const buildState = ds.id === design.id ? ds.build : {};
  const quizTotal = design.quiz.length * QUIZ_POINTS;
  const quizScore = design.quiz.reduce(
    (s, q) => s + (quizState[q.id] && quizState[q.id].correct ? QUIZ_POINTS : 0),
    0
  );

  // ── actions ──
  const switchDesign = useCallback((id) => {
    setDesignId(id);
    setDs(loadDesignState(id));
    setSelected(null);
    setFailedIds([]);
    setTool('select');
    setFitSignal((n) => n + 1);
  }, []);

  const patchEdits = (fn) => setDs((prev) => ({ ...prev, edits: fn(prev.edits || {}) }));

  const moveNode = useCallback((id, x, y) => {
    setDs((prev) => ({
      ...prev,
      edits: { ...prev.edits, pos: { ...(prev.edits.pos || {}), [id]: { x, y } } },
    }));
  }, []);

  const connect = (from, to) => {
    if (graph.edges.some((e) => e.from === from && e.to === to)) {
      setToast('Link already exists');
      return;
    }
    const id = `user:${from}>${to}`;
    patchEdits((ed) => ({
      ...ed,
      addedEdges: [
        ...(ed.addedEdges || []),
        { id, from, to, protocol: 'HTTP', latencyMs: 1, backpressure: 'none', isCritical: false },
      ],
    }));
    setSelected({ type: 'edge', id });
    setToast('Link added');
  };

  const remove = (kind, id) => {
    if (kind === 'node') {
      patchEdits((ed) => ({ ...ed, removedNodes: [...new Set([...(ed.removedNodes || []), id])] }));
      setFailedIds((f) => f.filter((x) => x !== id));
    } else if (id.startsWith('user:')) {
      patchEdits((ed) => ({ ...ed, addedEdges: (ed.addedEdges || []).filter((e) => e.id !== id) }));
    } else {
      patchEdits((ed) => ({ ...ed, removedEdges: [...new Set([...(ed.removedEdges || []), id])] }));
    }
    setSelected((s) => (s && s.id === id ? null : s));
  };

  const doAutoLayout = () => {
    const pos = autoLayout(graph.nodes, graph.edges);
    patchEdits((ed) => ({ ...ed, pos }));
    setFitSignal((n) => n + 1);
    setToast('Auto-layout applied');
  };

  const doReset = () => {
    setDs((prev) => ({ ...prev, edits: {} }));
    setFailedIds([]);
    setSelected(null);
    setTool('select');
    setFitSignal((n) => n + 1);
    setToast('Blueprint reset');
  };

  const toggleNodeFail = (id) =>
    setFailedIds((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  const presetActive = (p) => p.targetNodeIds.every((id) => failedIds.includes(id));
  const togglePreset = (p) => {
    if (presetActive(p)) setFailedIds((f) => f.filter((id) => !p.targetNodeIds.includes(id)));
    else setFailedIds((f) => [...new Set([...f, ...p.targetNodeIds])]);
  };

  const answerQuiz = (qid, sel, correct) =>
    setDs((prev) => ({ ...prev, quiz: { ...prev.quiz, [qid]: { sel, correct } } }));
  const resetQuiz = () => setDs((prev) => ({ ...prev, quiz: {} }));
  const toggleStep = (sid) =>
    setDs((prev) => ({ ...prev, build: { ...prev.build, [sid]: !prev.build[sid] } }));

  const setPerfKey = (k) => setPerf((p) => ({ ...p, [k]: !p[k] }));

  // ── exports ──
  const exportMermaid = async () => {
    const text = toMermaid(design, graph);
    const copied = await copyText(text);
    downloadBlob(new Blob([text], { type: 'text/plain' }), `${design.id}.mmd`);
    setToast(copied ? 'Mermaid copied + downloaded' : 'Mermaid downloaded');
  };
  const exportJSON = () => {
    const text = toJSONExport(design, graph, { qps, failedNodeIds: failedIds, theme });
    downloadBlob(new Blob([text], { type: 'application/json' }), `${design.id}.json`);
    setToast('JSON downloaded');
  };
  const exportPNG = async () => {
    try {
      const blob = await renderCardPNG(design, graph, evalResult, theme, qps);
      if (blob) {
        downloadBlob(blob, `${design.id}-card.png`);
        setToast('PNG card downloaded');
      } else {
        setToast('PNG export failed');
      }
    } catch {
      setToast('PNG export failed');
    }
  };

  // ── telemetry helpers ──
  const slowest = evalResult.slowest;
  const barPct = slowest ? Math.min(100, (slowest.latency / (design.sloP99Ms * 2)) * 100) : 0;
  const nodeLabel = (id) => (graph.nodes.find((n) => n.id === id) || {}).label || id;
  const activePresets = design.failurePresets.filter(presetActive);

  return (
    <div className="sdp-root" data-theme={theme} data-lite={perf.lite ? '1' : '0'}>
      <div className="sdp-shell">
        {/* top bar */}
        <header className="sdp-top">
          <div className="sdp-brand">
            <span className="sdp-mark">CA</span>
            <div>
              <div className="sdp-eyebrow">COMMANDATLAS</div>
              <h1 className="sdp-title">System Design Lab</h1>
            </div>
          </div>
          <div className="sdp-top-right">
            <div className="sdp-verify" title="Slugs checked against the CommandAtlas JSON export">
              <span className={`sdp-verify-dot${globalAudit.unverified ? '' : ' is-ok'}`} />
              <span>
                {globalAudit.verified}/{globalAudit.total} slugs verified
              </span>
              {globalAudit.unverified > 0 ? (
                <span className="sdp-pill-bad">{globalAudit.unverified} UNVERIFIED</span>
              ) : (
                <span className="sdp-pill-good">ALL VERIFIED</span>
              )}
            </div>
            <button
              type="button"
              className="sdp-btn sdp-theme"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              <span aria-hidden>{theme === 'dark' ? '☀' : '☾'}</span>{' '}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </header>

        {/* blueprint pills */}
        <nav className="sdp-pills" ref={pillsRef} aria-label="Blueprints">
          {ALL_SYSTEM_DESIGNS.map((d) => (
            <button
              key={d.id}
              type="button"
              data-design={d.id}
              className={`sdp-pill${d.id === designId ? ' is-on' : ''}`}
              aria-current={d.id === designId ? 'true' : undefined}
              title={d.title}
              onClick={() => switchDesign(d.id)}
            >
              <span className="sdp-pill-num">{padNumber(d.number)}</span>
              <span>{d.shortTitle || d.title}</span>
            </button>
          ))}
        </nav>

        {/* blueprint heading */}
        <section className="sdp-head">
          <div className="sdp-head-text">
            <h2 className="sdp-h2">{design.title}</h2>
            <p className="sdp-sub">{design.subtitle}</p>
          </div>
          <div className="sdp-chips">
            <span className="sdp-chip">SLO p99 {design.sloP99Ms}ms</span>
            <span className="sdp-chip">{design.availability}</span>
            <span className="sdp-chip">{design.interviewQuestions.length} cross-questions</span>
            <span className="sdp-chip">
              Quiz {quizScore}/{quizTotal}
            </span>
          </div>
        </section>

        {/* toolbar */}
        <div className="sdp-toolbar">
          <div className="sdp-group">
            {[
              ['select', 'Select'],
              ['connect', 'Connect'],
              ['delete', 'Delete'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`sdp-btn${tool === id ? ' is-on' : ''}`}
                onClick={() => setTool(id)}
                aria-pressed={tool === id}
              >
                {label}
              </button>
            ))}
            <button type="button" className="sdp-btn" onClick={doAutoLayout}>
              Auto-layout
            </button>
            <button type="button" className="sdp-btn" onClick={doReset}>
              Reset
            </button>
          </div>
          <div className="sdp-group">
            <span className="sdp-group-label">CANVAS</span>
            {[
              ['dots', 'Dots'],
              ['grid', 'Grid'],
              ['none', 'None'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`sdp-btn${canvasMode === id ? ' is-on' : ''}`}
                onClick={() => setCanvasMode(id)}
                aria-pressed={canvasMode === id}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="sdp-group">
            <span className="sdp-group-label">PERF</span>
            {[
              ['particles', 'Edge Particles'],
              ['splines', 'Curved Splines'],
              ['glows', 'Blur & Glows'],
              ['labels', 'Labels & Minimap'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`sdp-btn${perf[id] ? ' is-on' : ''}${perf.lite && id !== 'labels' ? ' is-muted' : ''}`}
                onClick={() => setPerfKey(id)}
                aria-pressed={perf[id]}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className={`sdp-btn${perf.lite ? ' is-on' : ''}`}
              onClick={() => setPerfKey('lite')}
              aria-pressed={perf.lite}
            >
              <span className="sdp-bolt" aria-hidden>
                ⚡
              </span>{' '}
              Lite Mode
            </button>
          </div>
          <div className="sdp-group">
            <span className="sdp-group-label">EXPORT</span>
            <button type="button" className="sdp-btn" onClick={exportMermaid}>
              Mermaid
            </button>
            <button type="button" className="sdp-btn" onClick={exportJSON}>
              JSON
            </button>
            <button type="button" className="sdp-btn" onClick={exportPNG}>
              PNG card
            </button>
          </div>
        </div>

        <div className="sdp-main">
          <div className="sdp-left">
            <Canvas
              nodes={graph.nodes}
              edges={graph.edges}
              evalResult={evalResult}
              selected={selected}
              onSelect={(s) => {
                setSelected(s);
                if (s) setTab('inspect');
              }}
              tool={tool}
              onConnect={connect}
              onDelete={remove}
              onMoveNode={moveNode}
              canvasMode={canvasMode}
              perf={perf}
              qps={qps}
              fitSignal={fitSignal}
            />

            {/* telemetry */}
            <section className="sdp-telemetry" aria-label="Telemetry">
              <div className="sdp-tele-col">
                <div className="sdp-tele-head">
                  <span className="sdp-label">TRAFFIC RAMP</span>
                  <span className="sdp-tele-val">{fmtQps(qps)} QPS</span>
                </div>
                <input
                  className="sdp-range"
                  type="range"
                  min="0"
                  max="100"
                  step="0.5"
                  value={sliderFromQps(qps)}
                  style={{ '--fill': `${sliderFromQps(qps)}%` }}
                  onChange={(e) => setQps(qpsFromSlider(Number(e.target.value)))}
                  aria-label="Traffic ramp in queries per second"
                />
                <div className="sdp-scale">
                  <span>100</span>
                  <span>10k</span>
                  <span>1M</span>
                  <span>10M</span>
                </div>
                <div className="sdp-presets">
                  {QPS_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`sdp-btn${qps === p.qps ? ' is-on' : ''}`}
                      onClick={() => setQps(p.qps)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sdp-tele-col">
                <div className="sdp-tele-head">
                  <span className="sdp-label">SLOWEST PATH</span>
                  <span className={`sdp-tele-val sdp-tone-${evalResult.tone}`}>
                    {slowest ? `${Math.round(slowest.latency)}ms` : '—'} / SLO {design.sloP99Ms}ms
                  </span>
                </div>
                <div className="sdp-slo-bar">
                  <i className={`sdp-tone-bg-${evalResult.tone}`} style={{ width: `${barPct}%` }} />
                  <b style={{ left: '50%' }} />
                </div>
                <div className="sdp-path">
                  {slowest ? (
                    slowest.nodeIds.map((id, i) => (
                      <span key={id} className="sdp-path-chip">
                        {nodeLabel(id)}
                        {i < slowest.nodeIds.length - 1 ? ' →' : ''}
                      </span>
                    ))
                  ) : (
                    <span className="sdp-muted">No viable request path</span>
                  )}
                </div>
                <div className={`sdp-status sdp-tone-${evalResult.tone}`}>{evalResult.message}</div>
              </div>

              <div className="sdp-tele-col">
                <div className="sdp-tele-head">
                  <span className="sdp-label">FAILURE INJECTION</span>
                  <button
                    type="button"
                    className="sdp-btn sdp-clear"
                    onClick={() => setFailedIds([])}
                    disabled={failedIds.length === 0}
                  >
                    Clear ({failedIds.length})
                  </button>
                </div>
                <div className="sdp-presets">
                  {design.failurePresets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`sdp-btn${presetActive(p) ? ' is-fail' : ''}`}
                      onClick={() => togglePreset(p)}
                      aria-pressed={presetActive(p)}
                      title={p.symptom}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                {activePresets.length > 0 ? (
                  <div className="sdp-incident">
                    {activePresets.map((p) => (
                      <div key={p.id}>
                        <b>{p.label}:</b> {p.symptom}
                        <div className="sdp-refs">
                          <span className="sdp-ref sdp-ref--command">
                            fix · {p.mitigationCmdRef}
                          </span>
                          <span className="sdp-ref sdp-ref--error">{p.errorRef}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="sdp-hint">
                    Pick a preset, or select any node and press Inject failure, to light up the
                    blast radius.
                  </p>
                )}
              </div>
            </section>
          </div>

          <Inspector
            key={design.id}
            tab={tab}
            setTab={setTab}
            design={design}
            graph={graph}
            evalResult={evalResult}
            selected={selected}
            qps={qps}
            onSelect={setSelected}
            onToggleFail={toggleNodeFail}
            onDelete={remove}
            buildState={buildState}
            onToggleStep={toggleStep}
            quizState={quizState}
            onAnswer={answerQuiz}
            onResetQuiz={resetQuiz}
            audit={audit}
            globalAudit={globalAudit}
          />
        </div>
      </div>
      {toast && (
        <div className="sdp-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

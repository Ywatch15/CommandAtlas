'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import './styles/system-design.css';
import { designs01To10, questionCount } from './blueprints/designs01To10';
import {
  KINDS,
  autoLayout,
  compileBlueprint,
  fmtQps,
  qpsToSlider,
  simulate,
  sliderToQps,
  toJson,
  toMermaid,
  visibleGraph,
} from './engine/graph';
import { exportCardPng } from './engine/exportPng';
import { auditNodes } from './slugRegistry';
import { DEFAULT_PERF, usePersistentStore } from './store';
import FlowCanvas from './components/FlowCanvas';
import SimPanel from './components/SimPanel';
import {
  AuditPanel,
  BuilderPanel,
  InspectorPanel,
  InterviewPanel,
  PalettePanel,
  QuizPanel,
} from './components/Panels';

const TABS = [
  ['inspect', 'Inspect'],
  ['build', 'Build'],
  ['parts', 'Parts'],
  ['quiz', 'Quiz'],
  ['interview', 'Interview'],
  ['audit', 'Audit'],
];
const LITE = { particles: false, splines: false, fx: false, labels: false };

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setR(mq.matches);
    const h = () => setR(mq.matches);
    mq.addEventListener?.('change', h);
    return () => mq.removeEventListener?.('change', h);
  }, []);
  return r;
}

export default function SystemDesignPage() {
  const [store, patch, resetStore] = usePersistentStore();
  const reduced = useReducedMotion();
  const bp = designs01To10.find((b) => b.id === store.bp) || designs01To10[0];
  const compiled = useMemo(() => compileBlueprint(bp), [bp]);
  const graph = store.graphs[bp.id] || compiled;
  const edited = !!store.graphs[bp.id];

  const [selected, setSelected] = useState(null);
  const [selEdge, setSelEdge] = useState(null);
  const [tool, setTool] = useState('select');
  const [connectFrom, setConnectFrom] = useState(null);
  const [failed, setFailed] = useState([]);
  const [focusId, setFocusId] = useState(null);
  const [tab, setTab] = useState('inspect');
  const [dockOpen, setDockOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [layoutV, setLayoutV] = useState(0);

  const perf = store.perf;
  const stage = store.stage;
  const slider = store.traffic[bp.id] ?? qpsToSlider(bp.baseQps);
  const qps = sliderToQps(slider);
  const isLite = !perf.particles && !perf.splines && !perf.fx && !perf.labels;

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(flash.t);
    flash.t = setTimeout(() => setToast(''), 2200);
  }, []);

  const setGraph = useCallback(
    (fn) => patch((s) => ({ graphs: { ...s.graphs, [bp.id]: fn(s.graphs[bp.id] || compiled) } })),
    [patch, bp.id, compiled]
  );

  const view = useMemo(
    () => visibleGraph(graph.nodes, graph.edges, stage, store.builder),
    [graph, stage, store.builder]
  );
  const nodesById = useMemo(
    () => Object.fromEntries(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes]
  );
  const sim = useMemo(() => simulate(view.nodes, view.edges, qps, failed), [view, qps, failed]);
  const audit = useMemo(() => auditNodes(graph.nodes), [graph.nodes]);
  const selectedNode =
    selected && view.nodes.find((n) => n.id === selected) ? nodesById[selected] : null;

  // ----- actions
  const switchBp = (id) => {
    patch({ bp: id });
    setSelected(null);
    setSelEdge(null);
    setFailed([]);
    setConnectFrom(null);
    setTool('select');
    setFocusId(null);
  };
  const onSelect = (id) => {
    setSelected(id);
    if (id) setTab('inspect');
  };
  const removeNode = (id) => {
    setGraph((g) => ({
      ...g,
      nodes: g.nodes.filter((n) => n.id !== id),
      edges: g.edges.filter((e) => e.from !== id && e.to !== id),
    }));
    setFailed((f) => f.filter((x) => x !== id));
    setSelected(null);
    flash('Component removed');
  };
  const removeEdge = (id) => {
    setGraph((g) => ({ ...g, edges: g.edges.filter((e) => e.id !== id) }));
    setSelEdge(null);
    flash('Edge removed');
  };
  const removeSelected = () => {
    if (selEdge) removeEdge(selEdge);
    else if (selected) removeNode(selected);
  };
  const onNodeTap = (id) => {
    if (tool === 'delete') return removeNode(id);
    if (tool === 'connect') {
      if (!connectFrom) return setConnectFrom(id);
      if (connectFrom === id) return setConnectFrom(null);
      if (graph.edges.some((e) => e.from === connectFrom && e.to === id)) {
        flash('Edge already exists');
        return setConnectFrom(null);
      }
      const from = connectFrom;
      setGraph((g) => ({
        ...g,
        edges: [
          ...g.edges,
          { id: `c_${Date.now().toString(36)}`, from, to: id, w: 1, label: '', async: false },
        ],
      }));
      setConnectFrom(null);
      flash(`Connected ${nodesById[from]?.label} → ${nodesById[id]?.label}`);
    }
    return undefined;
  };
  const onEdgeTap = (id) => {
    if (tool === 'delete') return removeEdge(id);
    setSelEdge(id);
    setSelected(null);
    return undefined;
  };
  const moveNode = (id, x, y) => setGraph((g) => ({ ...g, pos: { ...g.pos, [id]: { x, y } } }));
  const addNode = (kind) => {
    const k = KINDS[kind];
    const id = `c_${Date.now().toString(36)}`;
    const xs = graph.nodes.map((n) => graph.pos[n.id]?.x ?? 0);
    const ys = graph.nodes.map((n) => graph.pos[n.id]?.y ?? 0);
    const x = Math.min(...xs, 0) + (graph.nodes.length % 3) * 200;
    const y = Math.max(...ys, 0) + 110;
    const n = {
      id,
      label: `${k.label} ${graph.nodes.filter((q) => q.custom).length + 1}`,
      kind,
      stage: 1,
      lat: k.lat,
      cap: k.cap,
      commandRefs: [],
      errorRefs: [],
      taskRefs: [],
      workflowRefs: [],
      visualRefs: [],
      sandboxRef: null,
      softFail: false,
      note: '',
      rep: 1,
      custom: true,
    };
    setGraph((g) => ({ ...g, nodes: [...g.nodes, n], pos: { ...g.pos, [id]: { x, y } } }));
    setSelected(id);
    setTab('inspect');
    setLayoutV((v) => v + 1);
    flash(`${k.label} added. Use Connect to wire it in.`);
  };
  const relayout = () => {
    setGraph((g) => ({ ...g, pos: autoLayout(g.nodes, g.edges) }));
    setLayoutV((v) => v + 1);
    flash('Auto-layout applied');
  };
  const resetGraph = () => {
    patch((s) => {
      const graphs = { ...s.graphs };
      delete graphs[bp.id];
      return { graphs };
    });
    setFailed([]);
    setSelected(null);
    setLayoutV((v) => v + 1);
    flash('Blueprint reset to the original wiring');
  };
  const changeRep = (id, d) =>
    setGraph((g) => ({
      ...g,
      nodes: g.nodes.map((n) =>
        n.id === id ? { ...n, rep: Math.max(1, Math.min(32, (n.rep || 1) + d)) } : n
      ),
    }));
  const rename = (id, label) =>
    setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, label } : n)) }));
  const toggleFail = (id) =>
    setFailed((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  const failPreset = (id) => {
    if (!nodesById[id]) return flash('That component was deleted from this graph');
    setFailed((f) => (f.length === 1 && f[0] === id ? [] : [id]));
    setSelected(id);
    return undefined;
  };

  const doCopy = async (kind) => {
    const text =
      kind === 'mermaid'
        ? toMermaid(view.nodes, view.edges)
        : toJson(bp, view.nodes, view.edges, graph.pos, qps, sim);
    flash(
      (await copyText(text))
        ? `${kind === 'mermaid' ? 'Mermaid' : 'JSON'} copied to clipboard`
        : 'Copy blocked by the browser'
    );
  };
  const doPng = () => {
    try {
      flash(
        exportCardPng({
          title: bp.title,
          nodes: view.nodes,
          edges: view.edges,
          pos: graph.pos,
          sim,
          qps,
          theme: store.theme,
          curved: perf.splines,
        })
          ? 'PNG card downloaded'
          : 'Nothing to export'
      );
    } catch {
      flash('PNG export failed in this browser');
    }
  };

  const setPerf = (key) => patch((s) => ({ perf: { ...s.perf, [key]: !s.perf[key] } }));
  const toggleLite = () => patch({ perf: isLite ? { ...DEFAULT_PERF } : { ...LITE } });

  useEffect(() => {
    const h = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'Escape') {
        setTool('select');
        setConnectFrom(null);
        setDockOpen(false);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && (selEdge || selected)) {
        e.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const stageChecks = store.checks[bp.id] || {};
  const onCheck = (st, idx) =>
    patch((s) => {
      const cur = { ...(s.checks[bp.id] || {}) };
      const list = new Set(cur[st] || []);
      if (list.has(idx)) list.delete(idx);
      else list.add(idx);
      cur[st] = [...list];
      return { checks: { ...s.checks, [bp.id]: cur } };
    });
  const quizAnswers = store.quiz[bp.id] || {};
  const onAnswer = (qi, oi) =>
    patch((s) => ({ quiz: { ...s.quiz, [bp.id]: { ...(s.quiz[bp.id] || {}), [qi]: oi } } }));
  const mastered = store.mastered[bp.id] || {};
  const onMaster = (qi) =>
    patch((s) => ({
      mastered: {
        ...s.mastered,
        [bp.id]: { ...(s.mastered[bp.id] || {}), [qi]: !(s.mastered[bp.id] || {})[qi] },
      },
    }));

  const totalScore = designs01To10.reduce(
    (a, b) => a + b.quiz.filter((q, i) => store.quiz[b.id]?.[i] === q.ans).length,
    0
  );
  const totalQuiz = designs01To10.reduce((a, b) => a + b.quiz.length, 0);
  const fitKey = `${bp.id}|${store.builder ? stage : 'all'}|${layoutV}`;

  const rootCls = [
    'sdp-root',
    perf.fx ? 'sdp-fx' : 'sdp-nofx',
    isLite ? 'sdp-lite' : '',
    reduced ? 'sdp-reduced' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootCls} data-sdp-theme={store.theme}>
      <header className="sdp-header">
        <div className="sdp-brand">
          <span className="sdp-logo" aria-hidden="true">
            CA
          </span>
          <div>
            <div className="sdp-eyebrow">CommandAtlas</div>
            <h1 className="sdp-h1">System Design Lab</h1>
          </div>
        </div>
        <div className="sdp-header__actions">
          <button
            type="button"
            className={`sdp-badge${audit.unverified.length ? ' is-warn' : ''}`}
            onClick={() => {
              setTab('audit');
              setDockOpen(true);
            }}
            title="Slug grounding audit for this blueprint"
          >
            <span aria-hidden="true">{audit.unverified.length ? '◐' : '●'}</span>
            <span>
              {audit.verified.length}/{audit.total} slugs verified
            </span>
            {audit.unverified.length > 0 && (
              <span className="sdp-pill sdp-pill--warn">{audit.unverified.length} Unverified</span>
            )}
          </button>
          <button
            type="button"
            className="sdp-btn"
            onClick={() => patch({ theme: store.theme === 'dark' ? 'light' : 'dark' })}
            aria-label={`Switch to ${store.theme === 'dark' ? 'light' : 'dark'} theme`}
            aria-pressed={store.theme === 'light'}
          >
            <span aria-hidden="true">{store.theme === 'dark' ? '☀' : '☾'}</span>{' '}
            {store.theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <nav className="sdp-bpnav" aria-label="Blueprints">
        {designs01To10.map((b) => {
          const sc = b.quiz.filter((q, i) => store.quiz[b.id]?.[i] === q.ans).length;
          return (
            <button
              key={b.id}
              type="button"
              className={`sdp-bpchip${b.id === bp.id ? ' is-active' : ''}`}
              aria-current={b.id === bp.id ? 'true' : undefined}
              onClick={() => switchBp(b.id)}
            >
              <span className="sdp-bpchip__n">{String(b.n).padStart(2, '0')}</span>
              <span className="sdp-bpchip__t">{b.short}</span>
              {sc > 0 && (
                <span className="sdp-bpchip__s">
                  {sc}/{b.quiz.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <section className="sdp-intro">
        <div>
          <h2 className="sdp-h2">{bp.title}</h2>
          <p className="sdp-muted">{bp.blurb}</p>
        </div>
        <div className="sdp-intro__meta">
          <span className="sdp-pill">SLO p99 {bp.sla.p99}ms</span>
          <span className="sdp-pill">{bp.sla.avail}</span>
          <span className="sdp-pill">{bp.questions.length} cross-questions</span>
          <span className="sdp-pill">
            Quiz {totalScore}/{totalQuiz}
          </span>
        </div>
      </section>

      <div
        className="sdp-toolbar"
        role="toolbar"
        aria-label="Canvas tools and performance controls"
      >
        <div className="sdp-bar" aria-label="Tools">
          {[
            ['select', 'Select'],
            ['connect', 'Connect'],
            ['delete', 'Delete'],
          ].map(([k, l]) => (
            <button
              key={k}
              type="button"
              className={`sdp-btn sdp-btn--tool${tool === k ? ' is-on' : ''}`}
              aria-pressed={tool === k}
              onClick={() => {
                setTool(k);
                setConnectFrom(null);
              }}
            >
              {l}
            </button>
          ))}
          <button type="button" className="sdp-btn" onClick={relayout}>
            Auto-layout
          </button>
          <button
            type="button"
            className="sdp-btn sdp-btn--ghost"
            onClick={resetGraph}
            disabled={!edited && !Object.keys(graph.pos).length}
          >
            Reset
          </button>
        </div>
        <div className="sdp-bar" aria-label="Background">
          <span className="sdp-bar__label">Canvas</span>
          {['dots', 'grid', 'none'].map((b) => (
            <button
              key={b}
              type="button"
              className={`sdp-btn sdp-btn--tool${store.bg === b ? ' is-on' : ''}`}
              aria-pressed={store.bg === b}
              onClick={() => patch({ bg: b })}
            >
              {b[0].toUpperCase() + b.slice(1)}
            </button>
          ))}
        </div>
        <div className="sdp-bar sdp-bar--perf" aria-label="Performance and visuals">
          <span className="sdp-bar__label">Perf</span>
          <button
            type="button"
            className={`sdp-btn sdp-btn--tool${perf.particles ? ' is-on' : ''}`}
            aria-pressed={perf.particles}
            onClick={() => setPerf('particles')}
          >
            Edge Particles
          </button>
          <button
            type="button"
            className={`sdp-btn sdp-btn--tool${perf.splines ? ' is-on' : ''}`}
            aria-pressed={perf.splines}
            onClick={() => setPerf('splines')}
          >
            Curved Splines
          </button>
          <button
            type="button"
            className={`sdp-btn sdp-btn--tool${perf.fx ? ' is-on' : ''}`}
            aria-pressed={perf.fx}
            onClick={() => setPerf('fx')}
          >
            Blur &amp; Glows
          </button>
          <button
            type="button"
            className={`sdp-btn sdp-btn--tool${perf.labels ? ' is-on' : ''}`}
            aria-pressed={perf.labels}
            onClick={() => setPerf('labels')}
          >
            Labels &amp; Minimap
          </button>
          <button
            type="button"
            className={`sdp-btn sdp-btn--lite${isLite ? ' is-on' : ''}`}
            aria-pressed={isLite}
            onClick={toggleLite}
            title="One-click low-end preset"
          >
            ⚡ Lite Mode
          </button>
          {reduced && (
            <span className="sdp-pill" title="prefers-reduced-motion is active">
              Reduced motion
            </span>
          )}
        </div>
        <div className="sdp-bar" aria-label="Export">
          <span className="sdp-bar__label">Export</span>
          <button type="button" className="sdp-btn" onClick={() => doCopy('mermaid')}>
            Mermaid
          </button>
          <button type="button" className="sdp-btn" onClick={() => doCopy('json')}>
            JSON
          </button>
          <button type="button" className="sdp-btn" onClick={doPng}>
            PNG card
          </button>
        </div>
      </div>

      <main className="sdp-main">
        <div className="sdp-stagecol">
          <FlowCanvas
            nodes={view.nodes}
            edges={view.edges}
            pos={graph.pos}
            sim={sim}
            selectedId={selected}
            selectedEdge={selEdge}
            focusId={focusId}
            tool={tool}
            connectFrom={connectFrom}
            perf={perf}
            reduced={reduced}
            bg={store.bg}
            fitKey={fitKey}
            onSelect={onSelect}
            onSelectEdge={setSelEdge}
            onNodeTap={onNodeTap}
            onEdgeTap={onEdgeTap}
            onMoveNode={moveNode}
            onRemoveSelected={removeSelected}
          />
          <SimPanel
            bp={bp}
            nodesById={nodesById}
            slider={slider}
            onSlider={(v) => patch((s) => ({ traffic: { ...s.traffic, [bp.id]: v } }))}
            qps={qps}
            sim={sim}
            failed={failed}
            onFailPreset={failPreset}
            onClearFail={() => setFailed([])}
            onTrafficPreset={(q) =>
              patch((s) => ({ traffic: { ...s.traffic, [bp.id]: qpsToSlider(q) } }))
            }
          />
        </div>

        <button
          type="button"
          className="sdp-fab"
          onClick={() => setDockOpen(true)}
          aria-label="Open inspector drawer"
        >
          ☰ Inspector
        </button>
        <aside className={`sdp-dock${dockOpen ? ' is-open' : ''}`} aria-label="Component dock">
          <button
            type="button"
            className="sdp-dock__handle"
            onClick={() => setDockOpen((o) => !o)}
            aria-expanded={dockOpen}
          >
            <span className="sdp-dock__grip" aria-hidden="true" />
            <span className="sdp-dock__title">
              {TABS.find((t) => t[0] === tab)[1]}
              {selectedNode ? ` · ${selectedNode.label}` : ''}
            </span>
            <span className="sdp-dock__chev" aria-hidden="true">
              {dockOpen ? '▾' : '▴'}
            </span>
          </button>
          <div className="sdp-dock__tabs" role="tablist">
            {TABS.map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                className={`sdp-dtab${tab === k ? ' is-active' : ''}`}
                onClick={() => {
                  setTab(k);
                  setDockOpen(true);
                }}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="sdp-dock__body">
            {tab === 'inspect' && (
              <InspectorPanel
                node={selectedNode}
                sim={sim}
                edges={view.edges}
                nodesById={nodesById}
                isFailed={!!selectedNode && failed.includes(selectedNode.id)}
                onToggleFail={toggleFail}
                onRep={changeRep}
                onRemove={removeNode}
                onRename={rename}
                onSelect={onSelect}
              />
            )}
            {tab === 'build' && (
              <BuilderPanel
                bp={bp}
                stage={stage}
                setStage={(s) => patch({ stage: s })}
                builderOn={store.builder}
                setBuilderOn={(v) => patch({ builder: v })}
                checks={stageChecks}
                onCheck={onCheck}
              />
            )}
            {tab === 'parts' && <PalettePanel onAdd={addNode} />}
            {tab === 'quiz' && (
              <QuizPanel
                key={bp.id}
                bp={bp}
                answers={quizAnswers}
                onAnswer={onAnswer}
                onReset={() => patch((s) => ({ quiz: { ...s.quiz, [bp.id]: {} } }))}
                onFocus={setFocusId}
              />
            )}
            {tab === 'interview' && (
              <InterviewPanel key={bp.id} bp={bp} mastered={mastered} onMaster={onMaster} />
            )}
            {tab === 'audit' && <AuditPanel nodes={graph.nodes} blueprints={designs01To10} />}
          </div>
        </aside>
      </main>

      <footer className="sdp-footer">
        <p className="sdp-muted sdp-small">
          {designs01To10.length} blueprints · {questionCount} interview cross-questions ·{' '}
          {fmtQps(qps)} QPS simulated. Patterns inspired by ozers/system-design-canvas,
          system-design-playground, 10xarch, system-design-primer and system-design-101.
        </p>
        <button
          type="button"
          className="sdp-btn sdp-btn--ghost"
          onClick={() => {
            if (window.confirm('Clear all saved System Design progress, edits and preferences?'))
              resetStore();
          }}
        >
          Clear saved progress
        </button>
      </footer>
      <div className={`sdp-toast${toast ? ' is-on' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}

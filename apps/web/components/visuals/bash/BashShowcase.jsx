'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { CATEGORIES, COMMANDS, EDGES } from '@/lib/bashDag/commands.js';
import { ancestorsOf, computeDepths, descendantsOf, topologicalOrder } from '@/lib/bashDag/dag.js';

const DagGraph = dynamic(() => import('./DagGraph.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full grid place-items-center font-mono text-xs text-slate-400">
      Loading 3D Bash DAG…
    </div>
  ),
});

const byId = Object.fromEntries(COMMANDS.map((c) => [c.id, c]));
const depths = computeDepths();
const order = topologicalOrder();

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return [copied, copy];
}

function Pill({ active, onClick, isLight, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition border cursor-pointer ${
        active
          ? isLight
            ? 'bg-slate-900 text-white border-slate-900'
            : 'bg-white text-slate-900 border-white'
          : isLight
            ? 'bg-white/80 text-slate-700 border-slate-300 hover:bg-white'
            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function Relations({ title, edges, field, onSelect, empty, isLight }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1.5">{title}</div>
      <div className="flex flex-col gap-1.5">
        {edges.length === 0 && <span className="text-xs text-slate-500 italic">{empty}</span>}
        {edges.map((e) => {
          const other = byId[e[field]];
          return (
            <button
              key={e.from + e.to}
              type="button"
              onClick={() => onSelect(other.id)}
              className={`text-left rounded-lg border px-2 py-1.5 cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <div
                className="font-mono text-xs flex items-center gap-1.5"
                style={{ color: CATEGORIES[other.category].color }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: CATEGORIES[other.category].color }}
                />
                {other.id}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">{e.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Overview({ cmd, onSelect, isLight }) {
  const cat = CATEGORIES[cmd.category];
  const up = [...ancestorsOf(cmd.id)];
  const down = [...descendantsOf(cmd.id)];
  const incoming = EDGES.filter((e) => e.to === cmd.id);
  const outgoing = EDGES.filter((e) => e.from === cmd.id);
  const [copied, copy] = useCopy();

  return (
    <div className="flex flex-col gap-4 overflow-y-auto pr-1">
      <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
        {cmd.summary}
      </p>

      <div>
        <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Syntax</div>
        <pre
          className={`rounded-lg border p-2.5 text-xs font-mono whitespace-pre-wrap ${
            isLight
              ? 'bg-slate-100 border-slate-200 text-sky-700'
              : 'bg-black/50 border-white/10 text-sky-200'
          }`}
        >
          {cmd.syntax}
        </pre>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Example</div>
          <button
            type="button"
            onClick={() => copy(cmd.example)}
            className="text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer bg-transparent border-0"
          >
            {copied ? 'copied ✓' : 'copy'}
          </button>
        </div>
        <pre
          className={`rounded-lg border p-2.5 text-xs font-mono whitespace-pre-wrap ${
            isLight
              ? 'bg-slate-900 border-slate-800 text-emerald-300'
              : 'bg-black/50 border-white/10 text-emerald-300'
          }`}
        >
          <span className="text-slate-500 select-none">$ </span>
          {cmd.example}
        </pre>
      </div>

      <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
        {cmd.notes.map((n, i) => (
          <li
            key={i}
            className={`flex gap-2 text-[13px] leading-snug ${
              isLight ? 'text-slate-700' : 'text-slate-300'
            }`}
          >
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: cat.color }}
            />
            {n}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3">
        <Relations
          title="Comes from"
          edges={incoming}
          field="from"
          onSelect={onSelect}
          empty="root of the graph"
          isLight={isLight}
        />
        <Relations
          title="Leads to"
          edges={outgoing}
          field="to"
          onSelect={onSelect}
          empty="leaf — end of the line"
          isLight={isLight}
        />
      </div>
      <div className="text-[11px] text-slate-500 font-mono">
        depth {depths[cmd.id]} · {up.length} ancestor{up.length === 1 ? '' : 's'} · {down.length}{' '}
        descendant{down.length === 1 ? '' : 's'}
      </div>
    </div>
  );
}

function GraphOverview({ isLight }) {
  return (
    <div className="flex flex-col gap-4 overflow-y-auto pr-1">
      <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
        A directed acyclic graph of {COMMANDS.length} shell commands. An arrow means “feeds into /
        enables”. Click a node to light up everything upstream and downstream of it — drag to orbit,
        scroll to zoom.
      </p>
      <div>
        <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1.5">
          Topological order
        </div>
        <div className="flex flex-wrap items-center gap-1 font-mono text-xs">
          {order.map((id, i) => (
            <span key={id} className="flex items-center gap-1">
              <span style={{ color: CATEGORIES[byId[id].category].color }}>{id}</span>
              {i < order.length - 1 && <span className="text-slate-500">→</span>}
            </span>
          ))}
        </div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-1.5">Legend</div>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.values(CATEGORIES).map((c) => (
            <div
              key={c.label}
              className={`flex items-center gap-2 text-xs ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }}
              />
              {c.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BashShowcase({ theme: controlledTheme, onToggleTheme }) {
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [layout, setLayout] = useState('layered');
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [tab, setTab] = useState('overview');
  const [internalTheme, setInternalTheme] = useState('dark');
  const [copied, copy] = useCopy();

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const cmd = selected ? byId[selected] : null;
  const scenarioJson = useMemo(() => {
    if (cmd) {
      return JSON.stringify(
        {
          command: cmd,
          incoming: EDGES.filter((e) => e.to === cmd.id),
          outgoing: EDGES.filter((e) => e.from === cmd.id),
        },
        null,
        2
      );
    }
    return JSON.stringify({ commands: COMMANDS, edges: EDGES }, null, 2);
  }, [cmd]);

  const grouped = Object.entries(CATEGORIES).map(([key, cat]) => ({
    key,
    cat,
    items: COMMANDS.filter((c) => c.category === key),
  }));

  return (
    <div
      className={`relative flex w-full flex-col font-sans lg:block lg:h-[calc(100vh-7rem)] lg:min-h-[620px] lg:overflow-hidden ${
        isLight ? 'bg-slate-200 text-slate-900' : 'bg-[#04050c] text-slate-100'
      }`}
    >
      {/* header (normal flow on mobile/tablet, floating overlay on desktop) */}
      <header className="z-10 flex flex-wrap items-start justify-between gap-3 p-4 lg:pointer-events-none lg:absolute lg:left-4 lg:right-[440px] lg:top-4 lg:p-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-violet-500 text-lg">$_</span>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight m-0">Bash Command DAG</h1>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 mb-0">
            {COMMANDS.length} nodes · {EDGES.length} directed edges ·{' '}
            <span className="text-emerald-500">acyclic ✓</span>
          </p>
        </div>
        <div className="flex flex-wrap justify-start gap-1.5 lg:pointer-events-auto lg:justify-end">
          <Pill
            active={layout === 'layered'}
            onClick={() => setLayout('layered')}
            isLight={isLight}
          >
            Layered
          </Pill>
          <Pill active={layout === 'spiral'} onClick={() => setLayout('spiral')} isLight={isLight}>
            Spiral
          </Pill>
          <Pill active={autoRotate} onClick={() => setAutoRotate((v) => !v)} isLight={isLight}>
            {autoRotate ? '⟳ Rotating' : '⟳ Paused'}
          </Pill>
          <Pill onClick={() => setResetSignal((n) => n + 1)} isLight={isLight}>
            Reset view
          </Pill>
          <Pill onClick={handleToggleTheme} isLight={isLight}>
            {isLight ? '🌙 Dark' : '☀ Light'}
          </Pill>
        </div>
      </header>

      {/* command strip (mobile / tablet — normal flow directly below header) */}
      <div className="z-10 flex gap-1.5 overflow-x-auto px-4 pb-3 lg:hidden">
        {COMMANDS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelected(c.id === selected ? null : c.id)}
            className={`shrink-0 rounded-full border px-3 py-1 font-mono text-xs cursor-pointer ${
              selected === c.id
                ? isLight
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-900 border-white'
                : isLight
                  ? 'bg-white/85 border-slate-300 text-slate-700'
                  : 'bg-slate-950/70 border-white/10 text-slate-300'
            }`}
            style={
              selected === c.id ? undefined : { borderColor: `${CATEGORIES[c.category].color}55` }
            }
          >
            {c.id}
          </button>
        ))}
      </div>

      {/* 3D canvas window (dedicated height on mobile/tablet, full-bleed on desktop) */}
      <div className="relative h-[360px] w-full shrink-0 sm:h-[420px] lg:absolute lg:inset-0 lg:h-full">
        <DagGraph
          selected={selected}
          onSelect={setSelected}
          layout={layout}
          autoRotate={autoRotate}
          resetSignal={resetSignal}
          onHover={setHovered}
          isLight={isLight}
        />
      </div>

      {/* soft vignette (desktop only to keep mobile canvas crisp) */}
      {!isLight && (
        <div className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(4,5,12,0.75)_100%)] lg:block" />
      )}

      {/* command list (desktop) */}
      <aside
        className={`absolute left-4 top-24 hidden max-h-[calc(100%-8rem)] w-44 flex-col gap-3 overflow-y-auto rounded-2xl border p-3 backdrop-blur-md lg:flex ${
          isLight ? 'border-slate-300 bg-white/85' : 'border-white/10 bg-slate-950/60'
        }`}
      >
        {grouped.map(({ key, cat, items }) => (
          <div key={key}>
            <div
              className="mb-1 text-[10px] uppercase tracking-widest"
              style={{ color: cat.color }}
            >
              {cat.label}
            </div>
            <div className="flex flex-col gap-0.5">
              {items.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected(c.id === selected ? null : c.id)}
                  className={`flex items-center gap-2 rounded-md px-2 py-1 text-left font-mono text-[13px] transition cursor-pointer ${
                    selected === c.id
                      ? isLight
                        ? 'bg-slate-900 text-white'
                        : 'bg-white/15 text-white'
                      : hovered === c.id
                        ? isLight
                          ? 'bg-slate-200 text-slate-900'
                          : 'bg-white/10 text-white'
                        : isLight
                          ? 'text-slate-700 hover:bg-slate-100'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: cat.color }} />
                  {c.id}
                  {c.kind === 'external' && (
                    <span className="ml-auto text-[9px] text-amber-500">ext</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      {/* hint */}
      {!selected && (
        <div
          className={`pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 rounded-full border px-4 py-1.5 text-xs backdrop-blur lg:left-[calc(50%-210px)] lg:block ${
            isLight
              ? 'border-slate-300 bg-white/85 text-slate-600'
              : 'border-white/10 bg-slate-950/70 text-slate-400'
          }`}
        >
          drag to orbit · scroll to zoom · click a node to trace its dependencies
        </div>
      )}

      {/* details / code panel (normal flow on mobile/tablet, floating right on desktop) */}
      <section
        className={`z-10 flex w-full flex-col gap-3 border-t p-4 backdrop-blur-xl lg:absolute lg:inset-y-4 lg:left-auto lg:right-4 lg:w-[420px] lg:rounded-2xl lg:border ${
          isLight
            ? 'border-slate-300 bg-white/90 text-slate-900'
            : 'border-white/10 bg-slate-950/80 text-slate-100'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {cmd ? (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{
                      background: CATEGORIES[cmd.category].color,
                      boxShadow: `0 0 12px ${CATEGORIES[cmd.category].color}`,
                    }}
                  />
                  <h2 className="font-mono text-xl font-bold m-0">{cmd.id}</h2>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-500 ${
                      isLight ? 'border-slate-300' : 'border-white/15'
                    }`}
                  >
                    {cmd.kind}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {CATEGORIES[cmd.category].label}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold m-0">The whole graph</h2>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Select a node for details & dependencies
                </div>
              </>
            )}
          </div>
          {cmd && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className={`rounded-md border px-2 py-1 text-xs cursor-pointer ${
                isLight
                  ? 'border-slate-300 text-slate-600 hover:bg-slate-100'
                  : 'border-white/10 text-slate-400 hover:bg-white/10'
              }`}
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex gap-1.5">
          <Pill active={tab === 'overview'} onClick={() => setTab('overview')} isLight={isLight}>
            Overview
          </Pill>
          <Pill active={tab === 'code'} onClick={() => setTab('code')} isLight={isLight}>
            {'</>'} Scenario
          </Pill>
        </div>

        {tab === 'overview' ? (
          cmd ? (
            <Overview cmd={cmd} onSelect={setSelected} isLight={isLight} />
          ) : (
            <GraphOverview isLight={isLight} />
          )
        ) : (
          <div
            className={`relative min-h-0 flex-1 rounded-xl border overflow-hidden flex flex-col ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-black/50'
            }`}
          >
            <div
              className={`flex items-center justify-between px-3 py-2 border-b text-[11px] text-slate-500 font-mono ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}
            >
              <span className="truncate">{cmd ? `${cmd.id}.json` : 'bash-dag.json'}</span>
              <button
                type="button"
                onClick={() => copy(scenarioJson)}
                className="ml-3 shrink-0 rounded-md bg-violet-500/90 hover:bg-violet-400 text-white px-2.5 py-1 font-sans font-semibold cursor-pointer border-0"
              >
                {copied ? 'Copied ✓' : 'Copy JSON'}
              </button>
            </div>
            <pre
              className={`flex-1 overflow-auto p-3 text-[11.5px] leading-relaxed font-mono m-0 ${
                isLight ? 'text-slate-800' : 'text-emerald-100/90'
              }`}
            >
              <code>{scenarioJson}</code>
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

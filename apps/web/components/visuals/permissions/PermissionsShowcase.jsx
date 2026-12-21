'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { COMMANDS, EDGES, CATEGORIES } from '@/lib/permissionsDag/commands.js';
import { layout3D, walk } from '@/lib/permissionsDag/graph.js';
import { buildSnippet, componentName } from '@/lib/permissionsDag/snippet.js';

const DagScene = dynamic(() => import('./DagScene.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[480px] grid place-items-center font-mono text-xs text-slate-400">
      Loading 3D Permissions DAG…
    </div>
  ),
});

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function CopyButton({ text, label = 'Copy', isLight }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await copyText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 cursor-pointer ${
        isLight
          ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
          : 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/20'
      }`}
    >
      {done ? '✓ Copied' : label}
    </button>
  );
}

function Chip({ cmd, color, onClick, isLight }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition hover:brightness-110 cursor-pointer"
      style={{
        borderColor: `${color}${isLight ? '99' : '66'}`,
        color: isLight ? '#0f172a' : color,
        background: `${color}${isLight ? '22' : '14'}`,
      }}
    >
      {cmd.name}
    </button>
  );
}

export default function PermissionsShowcase({
  nodes = COMMANDS,
  edges = EDGES,
  categories = CATEGORIES,
  theme: controlledTheme,
  onToggleTheme,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [hidden, setHidden] = useState(() => new Set());
  const [query, setQuery] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [flow, setFlow] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [tab, setTab] = useState('details');
  const [internalTheme, setInternalTheme] = useState('dark');

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const layout = useMemo(() => layout3D(nodes, edges), [nodes, edges]);
  const colors = useMemo(
    () => Object.fromEntries(Object.entries(categories).map(([k, v]) => [k, v.color])),
    [categories]
  );
  const byId = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);

  const focusId = hoveredId || selectedId;
  const up = useMemo(() => (focusId ? walk(focusId, edges, 'up') : new Set()), [focusId, edges]);
  const down = useMemo(
    () => (focusId ? walk(focusId, edges, 'down') : new Set()),
    [focusId, edges]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      nodes
        .filter((n) =>
          [n.name, n.platform, n.summary, categories[n.category].label]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
        .map((n) => n.id)
    );
  }, [query, nodes, categories]);

  const selected = selectedId ? byId[selectedId] : null;
  const prereq = selected ? [...walk(selectedId, edges, 'up')] : [];
  const unlocks = selected ? [...walk(selectedId, edges, 'down')] : [];
  const direct = useMemo(
    () =>
      selected
        ? {
            in: edges.filter((e) => e.to === selectedId),
            out: edges.filter((e) => e.from === selectedId),
          }
        : null,
    [selected, selectedId, edges]
  );

  const select = (id) => {
    setSelectedId(id);
    if (id) setTab('details');
  };

  const toggleCat = (k) =>
    setHidden((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const snippet = selected ? buildSnippet(selected) : '';
  const scenarioJson = useMemo(
    () =>
      JSON.stringify(
        selected
          ? {
              command: selected,
              incoming: direct?.in || [],
              outgoing: direct?.out || [],
            }
          : { categories, nodes, edges },
        null,
        2
      ),
    [selected, direct, categories, nodes, edges]
  );

  return (
    <div
      className={`relative flex w-full flex-col md:block md:h-[calc(100vh-7rem)] md:min-h-[620px] md:overflow-hidden ${
        isLight ? 'bg-slate-200 text-slate-900' : 'bg-[#050816] text-slate-100'
      }`}
    >
      {/* header / filters (normal flow on mobile, floating overlay on desktop) */}
      <div className="z-10 flex w-full flex-col gap-3 p-4 md:pointer-events-none md:absolute md:left-0 md:top-0 md:max-w-full md:p-6">
        <div className="md:pointer-events-auto">
          <p
            className={`text-[11px] font-semibold uppercase tracking-[0.25em] m-0 ${
              isLight ? 'text-cyan-700' : 'text-cyan-300/80'
            }`}
          >
            3D · Interactive · DAG
          </p>
          <h1 className="mt-1 mb-0 text-xl font-bold leading-tight md:text-3xl">
            Permissions &amp; Ownership
            <span className="block bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-orange-400 bg-clip-text text-transparent">
              Command Graph
            </span>
          </h1>
          <p className={`mt-1 mb-0 text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {nodes.length} commands · {edges.length} relationships · {layout.maxLayer + 1} depth
            levels
          </p>
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches && matches.size) select([...matches][0]);
            if (e.key === 'Escape') setQuery('');
          }}
          placeholder="Search command, platform…"
          aria-label="Search permissions 3D commands"
          className={`w-full rounded-lg border px-3 py-2 text-sm outline-none backdrop-blur focus:border-cyan-400/60 md:pointer-events-auto md:w-60 ${
            isLight
              ? 'border-slate-300 bg-white/85 text-slate-900 placeholder-slate-400'
              : 'border-white/10 bg-white/5 text-slate-100 placeholder-slate-500'
          }`}
        />

        <div className="flex gap-1.5 overflow-x-auto pb-1 md:pointer-events-auto md:max-w-[22rem] md:flex-wrap md:overflow-visible md:pb-0">
          {Object.entries(categories).map(([k, c]) => {
            const off = hidden.has(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleCat(k)}
                className="flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] backdrop-blur transition cursor-pointer"
                style={{
                  borderColor: off
                    ? isLight
                      ? 'rgba(15,23,42,0.12)'
                      : 'rgba(255,255,255,0.1)'
                    : `${c.color}${isLight ? 'aa' : '77'}`,
                  background: off
                    ? isLight
                      ? 'rgba(255,255,255,0.5)'
                      : 'rgba(255,255,255,0.03)'
                    : `${c.color}${isLight ? '28' : '1a'}`,
                  color: off ? '#64748b' : isLight ? '#0f172a' : '#e2e8f0',
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    background: off ? '#475569' : c.color,
                    boxShadow: off ? 'none' : `0 0 8px ${c.color}`,
                  }}
                />
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D canvas window (dedicated block on mobile, full-bleed behind HUD on desktop) */}
      <div className="relative h-[360px] w-full shrink-0 sm:h-[420px] md:absolute md:inset-0 md:h-full">
        <DagScene
          nodes={nodes}
          edges={edges}
          layout={layout}
          colors={colors}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={select}
          onHover={setHoveredId}
          hiddenCats={hidden}
          matches={matches}
          up={up}
          down={down}
          autoRotate={autoRotate}
          flow={flow}
          resetKey={resetKey}
          theme={theme}
        />
      </div>

      {/* controls (normal flow on mobile, floating bottom-left on desktop) */}
      <div className="z-10 flex flex-wrap items-center gap-2 px-4 py-3 md:absolute md:bottom-6 md:left-6 md:p-0">
        {[
          ['Auto-rotate', autoRotate, () => setAutoRotate((v) => !v)],
          ['Data flow', flow, () => setFlow((v) => !v)],
        ].map(([label, on, fn]) => (
          <button
            key={label}
            type="button"
            onClick={fn}
            className={`rounded-lg border px-3 py-1.5 text-xs backdrop-blur transition cursor-pointer ${
              on
                ? isLight
                  ? 'border-cyan-600 bg-cyan-600 text-white'
                  : 'border-cyan-400/50 bg-cyan-400/15 text-cyan-100'
                : isLight
                  ? 'border-slate-300 bg-white/80 text-slate-600'
                  : 'border-white/10 bg-white/5 text-slate-400'
            }`}
          >
            {label}: {on ? 'on' : 'off'}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setQuery('');
            setHidden(new Set());
            setResetKey((k) => k + 1);
          }}
          className={`rounded-lg border px-3 py-1.5 text-xs backdrop-blur transition cursor-pointer ${
            isLight
              ? 'border-slate-300 bg-white/85 text-slate-800 hover:bg-white'
              : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          Reset view
        </button>
        <button
          type="button"
          onClick={handleToggleTheme}
          className={`rounded-lg border px-3 py-1.5 text-xs backdrop-blur transition cursor-pointer ${
            isLight
              ? 'border-slate-300 bg-white/85 text-slate-800 hover:bg-white'
              : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
          aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {isLight ? '🌙 Dark' : '☀ Light'}
        </button>
        <span className="hidden text-[11px] text-slate-500 lg:inline">
          drag = orbit · scroll = zoom · right-drag = pan · click a node
        </span>
      </div>

      {/* side panel (normal flow below controls on mobile, floating right on desktop) */}
      <aside
        className={`z-10 w-full overflow-y-auto border-t p-4 backdrop-blur-xl md:absolute md:bottom-6 md:right-6 md:top-6 md:w-[400px] md:rounded-2xl md:border ${
          isLight
            ? 'border-slate-300 bg-white/90 text-slate-900'
            : 'border-white/10 bg-slate-950/80 text-slate-100'
        }`}
      >
        {!selected ? (
          <div>
            <h2 className="text-lg font-semibold m-0">How to read this graph</h2>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              Each arrow means <em>“builds on / leads to”</em>. Click any node to light up
              everything it depends on (upstream) and everything it unlocks (downstream). Shapes
              encode the category.
            </p>

            <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-slate-500">
              All commands
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {nodes.map((n) => (
                <Chip
                  key={n.id}
                  cmd={n}
                  color={colors[n.category]}
                  onClick={() => select(n.id)}
                  isLight={isLight}
                />
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 m-0">
                Scenario JSON
              </h3>
              <CopyButton text={scenarioJson} label="Copy JSON" isLight={isLight} />
            </div>
            <pre
              className={`mt-2 max-h-56 overflow-auto rounded-lg p-3 text-[11px] leading-relaxed ${
                isLight ? 'bg-slate-100 text-slate-800' : 'bg-black/50 text-emerald-300'
              }`}
            >
              {scenarioJson}
            </pre>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  className="font-mono text-2xl font-bold m-0"
                  style={{ color: isLight ? '#0f172a' : colors[selected.category] }}
                >
                  {selected.name}
                </h2>
                <p className={`text-xs m-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {categories[selected.category].label} · {selected.platform}
                </p>
              </div>
              <button
                type="button"
                onClick={() => select(null)}
                className={`rounded-md border px-2 py-1 text-xs cursor-pointer ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-white/10 text-slate-300 hover:bg-white/10'
                }`}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div
              className={`mt-4 flex gap-1 rounded-lg p-1 text-xs ${
                isLight ? 'bg-slate-100' : 'bg-white/5'
              }`}
            >
              {[
                ['details', 'Details'],
                ['code', '</> Scenario'],
              ].map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`flex-1 rounded-md py-1.5 font-medium transition cursor-pointer ${
                    tab === k
                      ? isLight
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'bg-white/15 text-white'
                      : isLight
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {tab === 'details' ? (
              <div className="mt-4 space-y-4">
                <p
                  className={`text-sm leading-relaxed m-0 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  {selected.summary}
                </p>

                <div>
                  <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Syntax
                  </h3>
                  <pre
                    className={`overflow-x-auto rounded-lg p-3 text-xs m-0 ${
                      isLight ? 'bg-slate-100 text-slate-900' : 'bg-black/50'
                    }`}
                    style={isLight ? undefined : { color: colors[selected.category] }}
                  >
                    {selected.syntax}
                  </pre>
                </div>

                <div>
                  <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Examples
                  </h3>
                  <ul className="space-y-2 list-none p-0 m-0">
                    {selected.examples.map((ex) => (
                      <li key={ex.cmd}>
                        <code
                          className={`block overflow-x-auto rounded-md px-2.5 py-1.5 text-xs ${
                            isLight ? 'bg-slate-900 text-emerald-300' : 'bg-black/40 text-slate-100'
                          }`}
                        >
                          $ {ex.cmd}
                        </code>
                        <span className="text-[11px] text-slate-500">{ex.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p
                  className={`border-l-2 pl-3 text-xs leading-relaxed m-0 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                  style={{ borderColor: colors[selected.category] }}
                >
                  💡 {selected.tip}
                </p>

                <div>
                  <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Builds on ({prereq.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {prereq.length === 0 && (
                      <span className="text-xs text-slate-500">Root node – no prerequisites</span>
                    )}
                    {prereq.map((id) => (
                      <Chip
                        key={id}
                        cmd={byId[id]}
                        color={colors[byId[id].category]}
                        onClick={() => select(id)}
                        isLight={isLight}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                    Leads to ({unlocks.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {unlocks.length === 0 && (
                      <span className="text-xs text-slate-500">Leaf node – end of the chain</span>
                    )}
                    {unlocks.map((id) => (
                      <Chip
                        key={id}
                        cmd={byId[id]}
                        color={colors[byId[id].category]}
                        onClick={() => select(id)}
                        isLight={isLight}
                      />
                    ))}
                  </div>
                </div>

                {direct && (direct.in.length > 0 || direct.out.length > 0) && (
                  <div>
                    <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                      Direct links
                    </h3>
                    <ul
                      className={`space-y-1 text-xs list-none p-0 m-0 ${
                        isLight ? 'text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {direct.in.map((e) => (
                        <li key={e.from + e.to}>
                          <button
                            type="button"
                            className={`font-mono hover:underline bg-transparent border-0 p-0 cursor-pointer ${
                              isLight ? 'text-slate-900' : 'text-slate-200'
                            }`}
                            onClick={() => select(e.from)}
                          >
                            {e.from}
                          </button>{' '}
                          → <span className="text-slate-500">{e.label}</span>
                        </li>
                      ))}
                      {direct.out.map((e) => (
                        <li key={e.from + e.to}>
                          →{' '}
                          <button
                            type="button"
                            className={`font-mono hover:underline bg-transparent border-0 p-0 cursor-pointer ${
                              isLight ? 'text-slate-900' : 'text-slate-200'
                            }`}
                            onClick={() => select(e.to)}
                          >
                            {e.to}
                          </button>{' '}
                          <span className="text-slate-500">({e.label})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <code className="truncate text-[11px] text-slate-500">
                    {componentName(selected.id)}.jsx
                  </code>
                  <CopyButton text={snippet} label="Copy JSX" isLight={isLight} />
                </div>
                <pre
                  className={`max-h-[38vh] overflow-auto rounded-lg p-3 text-[11px] leading-relaxed ${
                    isLight ? 'bg-slate-100 text-slate-800' : 'bg-black/60 text-slate-300'
                  }`}
                >
                  {snippet}
                </pre>
                <div className="mt-3 mb-1.5 flex items-center justify-between gap-2">
                  <code className="truncate text-[11px] text-slate-500">{selected.id}.json</code>
                  <CopyButton text={scenarioJson} label="Copy JSON" isLight={isLight} />
                </div>
                <pre
                  className={`max-h-[28vh] overflow-auto rounded-lg p-3 text-[11px] leading-relaxed ${
                    isLight ? 'bg-slate-100 text-slate-800' : 'bg-black/60 text-emerald-300'
                  }`}
                >
                  {scenarioJson}
                </pre>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

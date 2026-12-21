'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { CATEGORIES, TOOLS, buildOverviewGraph, toolColor } from '@/lib/networkingDag/registry.js';

const DagViewer = dynamic(() => import('./DagViewer.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[460px] grid place-items-center font-mono text-xs text-slate-400">
      Loading 3D Networking DAG…
    </div>
  ),
});

function downloadJson(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function ScenarioView({ tool, overview, isLight }) {
  const [copied, setCopied] = useState(false);
  const payload = useMemo(() => {
    if (tool) {
      return { name: tool.name, meta: tool.meta, graph: tool.graph };
    }
    return {
      name: 'netstack-overview',
      categories: CATEGORIES,
      toolCount: TOOLS.length,
      graph: overview,
    };
  }, [tool, overview]);

  const json = useMemo(() => JSON.stringify(payload, null, 2), [payload]);
  const filename = tool ? `${tool.name}.json` : 'networking-overview.json';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = json;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div
      className={`flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl border ${
        isLight ? 'border-slate-300 bg-white' : 'border-white/10 bg-[#070a12]'
      }`}
    >
      <div
        className={`flex flex-wrap items-center gap-2 border-b px-3 py-2 ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-white/5'
        }`}
      >
        <span className={`font-mono text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
          {filename} · {payload.graph.nodes.length} nodes · {payload.graph.edges.length} edges
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            onClick={copy}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs transition cursor-pointer ${
              isLight
                ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {copied ? '✓ Copied' : 'Copy JSON'}
          </button>
          <button
            type="button"
            onClick={() => downloadJson(filename, json)}
            className="rounded-lg bg-emerald-400/90 px-3 py-1.5 font-mono text-xs font-semibold text-slate-950 hover:bg-emerald-300 cursor-pointer"
          >
            ↓ Download
          </button>
        </div>
      </div>
      <pre
        className={`min-h-0 flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-relaxed m-0 ${
          isLight ? 'text-slate-800' : 'text-slate-300'
        }`}
      >
        <code>{json}</code>
      </pre>
    </div>
  );
}

export default function NetworkingShowcase({ theme: controlledTheme, onToggleTheme }) {
  const [active, setActive] = useState('overview');
  const [tab, setTab] = useState('view');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [menu, setMenu] = useState(false);
  const [internalTheme, setInternalTheme] = useState('dark');

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const tool = TOOLS.find((t) => t.name === active) || null;
  const overview = useMemo(() => buildOverviewGraph(), []);
  const list = useMemo(
    () =>
      TOOLS.filter(
        (t) =>
          t.name.toLowerCase().includes(q.toLowerCase()) &&
          (cat === 'All' || t.meta.categories.includes(cat))
      ),
    [q, cat]
  );

  const open = (name) => {
    setActive(name);
    setTab('view');
    setMenu(false);
  };

  return (
    <div
      className={`relative flex h-[calc(100vh-7rem)] min-h-[620px] w-full overflow-hidden ${
        isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#04060b] text-slate-200'
      }`}
    >
      {/* sidebar */}
      <aside
        className={`${
          menu ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r backdrop-blur transition-transform md:static md:translate-x-0 ${
          isLight ? 'border-slate-200 bg-white/95' : 'border-white/10 bg-[#070a12]/95'
        }`}
      >
        <div className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 font-mono text-sm font-black text-slate-950">
              ⌬
            </div>
            <div>
              <div
                className={`font-mono text-sm font-bold tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                NetGraph 3D
              </div>
              <div className="text-[11px] text-slate-500">
                {TOOLS.length} commands · interactive DAGs
              </div>
            </div>
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search commands…"
            aria-label="Search networking 3D commands"
            className={`mt-4 w-full rounded-lg border px-3 py-2 font-mono text-sm outline-none focus:border-cyan-400/60 ${
              isLight
                ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400'
                : 'border-white/10 bg-white/5 text-white placeholder-slate-600'
            }`}
          />
          <div className="mt-3 flex flex-wrap gap-1">
            {['All', ...Object.keys(CATEGORIES)].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded-full border px-2 py-0.5 text-[10px] transition cursor-pointer ${
                  cat === c
                    ? 'border-transparent text-slate-950 font-semibold'
                    : isLight
                      ? 'border-slate-300 text-slate-600 hover:text-slate-900'
                      : 'border-white/10 text-slate-400 hover:text-white'
                }`}
                style={cat === c ? { background: CATEGORIES[c] || '#22d3ee' } : undefined}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-4" aria-label="Networking 3D tools">
          <button
            type="button"
            onClick={() => open('overview')}
            className={`mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-mono text-sm cursor-pointer ${
              active === 'overview'
                ? isLight
                  ? 'bg-slate-200 text-slate-900 font-semibold'
                  : 'bg-white/10 text-white'
                : isLight
                  ? 'text-slate-600 hover:bg-slate-100'
                  : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <span className="text-base">✦</span> Overview · all tools
          </button>
          {list.map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => open(t.name)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left font-mono text-sm transition cursor-pointer ${
                active === t.name
                  ? isLight
                    ? 'bg-slate-200 text-slate-900 font-semibold'
                    : 'bg-white/10 text-white'
                  : isLight
                    ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: toolColor(t) }} />
              {t.name}
            </button>
          ))}
          {list.length === 0 && <div className="px-3 py-4 text-sm text-slate-500">No match.</div>}
        </nav>
      </aside>
      {menu && (
        <div className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={() => setMenu(false)} />
      )}

      {/* main */}
      <main className="flex min-w-0 flex-1 flex-col p-3">
        <header className="mb-3 flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label="Open networking command list"
            className={`rounded-lg border px-3 py-2 font-mono text-sm md:hidden cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-white text-slate-800'
                : 'border-white/10 bg-white/5 text-slate-200'
            }`}
          >
            ☰
          </button>
          <div className="min-w-0 flex-1">
            <h1
              className={`truncate font-mono text-lg font-bold m-0 ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {tool ? tool.name : 'Overview'}
              <span className="ml-3 hidden text-sm font-normal text-slate-500 sm:inline">
                {tool ? tool.meta.title : 'Every command, grouped by category'}
              </span>
            </h1>
          </div>
          {tool && (
            <div className="hidden gap-1 lg:flex">
              {tool.meta.categories.map((c) => (
                <span
                  key={c}
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-950"
                  style={{ background: CATEGORIES[c] }}
                >
                  {c}
                </span>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={handleToggleTheme}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {isLight ? '🌙 Dark' : '☀ Light'}
          </button>
          <div
            className={`flex rounded-xl border p-1 ${
              isLight ? 'border-slate-300 bg-white' : 'border-white/10 bg-white/5'
            }`}
          >
            {[
              ['view', '◈ Visualize'],
              ['code', '</> Scenario'],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs transition cursor-pointer ${
                  tab === k
                    ? isLight
                      ? 'bg-cyan-600 text-white'
                      : 'bg-cyan-400 text-slate-950'
                    : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <div className="min-h-0 flex-1">
          {tab === 'code' ? (
            <ScenarioView tool={tool} overview={overview} isLight={isLight} />
          ) : tool ? (
            <DagViewer key={tool.name} meta={tool.meta} graph={tool.graph} theme={theme} />
          ) : (
            <DagViewer
              key="overview"
              meta={{
                name: 'netstack',
                title: `${TOOLS.length} networking commands`,
                summary: 'Click any tool node and press “Open” to explore its own DAG.',
              }}
              graph={overview}
              defaultLayout="radial"
              onNodeAction={open}
              theme={theme}
            />
          )}
        </div>
      </main>
    </div>
  );
}

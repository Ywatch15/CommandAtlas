'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { GRAPH } from '@/lib/sshDag/graph.js';
import { CATEGORIES, TOOL_BY_ID, TOOLS } from '@/lib/sshDag/index.js';

const SshDag3D = dynamic(() => import('./SshDag3D.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full grid place-items-center font-mono text-xs text-slate-400">
      Loading 3D SSH DAG…
    </div>
  ),
});

function CopyButton({ text, label = 'Copy', isLight }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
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
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
        isLight
          ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
          : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
      }`}
    >
      {done ? 'Copied ✓' : label}
    </button>
  );
}

function EdgeList({ title, edges, pick, onSelect, empty, isLight }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {title}
      </div>
      {edges.length === 0 ? (
        <p className="text-xs italic text-slate-500 m-0">{empty}</p>
      ) : (
        <div className="space-y-1">
          {edges.map((e) => {
            const other = TOOL_BY_ID[e[pick]];
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelect(other.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-left transition cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <span
                  className={`flex items-center gap-2 font-mono text-sm ${
                    isLight ? 'text-slate-900' : 'text-slate-100'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: CATEGORIES[other.category].color }}
                  />
                  {other.label}
                </span>
                <span className="text-[11px] text-slate-500">{e.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Detail({ id, onSelect, isLight }) {
  const [tab, setTab] = useState('overview');
  const tool = id ? TOOL_BY_ID[id] : null;
  const toolJson = useMemo(() => (tool ? JSON.stringify(tool, null, 2) : ''), [tool]);

  if (!id || !tool) {
    return (
      <div className="space-y-4 p-5">
        <h2 className={`text-lg font-bold m-0 ${isLight ? 'text-slate-900' : 'text-white'}`}>
          Pick a node
        </h2>
        <p
          className={`text-sm leading-relaxed m-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}
        >
          Click or hover any sphere to light up its upstream and downstream path. Each arrow reads
          as{' '}
          <span className={isLight ? 'text-slate-900 font-medium' : 'text-slate-200'}>
            &quot;feeds into / depends on&quot;
          </span>
          . Drag to orbit and scroll to zoom.
        </p>
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Topological order
          </div>
          <ol className="space-y-1 list-none p-0 m-0">
            {GRAPH.topo.map((tid, i) => (
              <li key={tid}>
                <button
                  type="button"
                  onClick={() => onSelect(tid)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left cursor-pointer border-0 bg-transparent ${
                    isLight ? 'hover:bg-slate-100' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="w-5 text-right font-mono text-xs text-slate-500">{i + 1}</span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: CATEGORIES[TOOL_BY_ID[tid].category].color }}
                  />
                  <span
                    className={`font-mono text-sm ${isLight ? 'text-slate-800' : 'text-slate-200'}`}
                  >
                    {tid}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  const cat = CATEGORIES[tool.category];
  const upstream = GRAPH.edges.filter((e) => e.to === id);
  const downstream = GRAPH.edges.filter((e) => e.from === id);

  return (
    <div className="p-5">
      <div className="mb-1 flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-full"
          style={{ background: cat.color, boxShadow: `0 0 12px ${cat.color}` }}
        />
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: cat.color }}
        >
          {cat.label}
        </span>
      </div>
      <h2
        className={`font-mono text-2xl font-bold m-0 ${isLight ? 'text-slate-900' : 'text-white'}`}
      >
        {tool.label}
      </h2>
      <p className={`mb-4 mt-1 text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
        {tool.tagline}
      </p>

      <div
        className={`mb-4 flex gap-1 rounded-lg p-1 ${isLight ? 'bg-slate-200/80' : 'bg-white/5'}`}
      >
        {[
          ['overview', 'Overview'],
          ['usage', 'Usage'],
          ['code', 'Scenario'],
        ].map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer border-0 ${
              tab === k
                ? 'bg-indigo-500 text-white shadow'
                : isLight
                  ? 'bg-transparent text-slate-600 hover:text-slate-900'
                  : 'bg-transparent text-slate-400 hover:text-white'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <p
            className={`text-sm leading-relaxed m-0 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}
          >
            {tool.description}
          </p>
          <EdgeList
            title="Depends on (upstream)"
            edges={upstream}
            pick="from"
            onSelect={onSelect}
            empty="Source node, nothing upstream"
            isLight={isLight}
          />
          <EdgeList
            title="Feeds into (downstream)"
            edges={downstream}
            pick="to"
            onSelect={onSelect}
            empty="Sink node, nothing downstream"
            isLight={isLight}
          />
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Files & env
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tool.files.map((f) => (
                <code
                  key={f}
                  className={`rounded px-2 py-1 text-[11px] ${
                    isLight ? 'bg-slate-200 text-slate-800' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {f}
                </code>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'usage' && (
        <div className="space-y-4">
          <div className="space-y-2">
            {tool.examples.map((ex) => (
              <div
                key={ex.title}
                className={`rounded-lg border p-2.5 ${
                  isLight ? 'border-slate-200 bg-slate-900' : 'border-white/10 bg-black/40'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">
                    {ex.title}
                  </span>
                  <CopyButton text={ex.cmd} isLight={false} />
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-emerald-300 m-0">
                  <span className="select-none text-slate-500">$ </span>
                  {ex.cmd}
                </pre>
              </div>
            ))}
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Common options
            </div>
            <dl
              className={`divide-y rounded-lg border m-0 ${
                isLight ? 'divide-slate-200 border-slate-200' : 'divide-white/5 border-white/10'
              }`}
            >
              {tool.flags.map((f) => (
                <div key={f.flag} className="flex gap-3 px-3 py-1.5 text-xs">
                  <dt
                    className={`w-32 shrink-0 font-mono ${
                      isLight ? 'text-amber-700' : 'text-amber-300'
                    }`}
                  >
                    {f.flag}
                  </dt>
                  <dd className={`m-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {f.desc}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <code className="block text-xs text-slate-500">{tool.man}</code>
        </div>
      )}

      {tab === 'code' && (
        <div className="space-y-3">
          <div
            className={`overflow-hidden rounded-xl border ${
              isLight ? 'border-slate-200 bg-slate-900' : 'border-white/10 bg-black/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3 py-2">
              <span className="truncate font-mono text-xs text-slate-300">
                ssh-dag/tools/{tool.id}.js
              </span>
              <CopyButton text={toolJson} label="Copy JSON" isLight={false} />
            </div>
            <pre className="max-h-[50vh] overflow-auto p-3 font-mono text-[11.5px] leading-relaxed text-slate-300 m-0">
              <code>{toolJson}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SshShowcase({ theme: controlledTheme, onToggleTheme }) {
  const [selectedId, setSelectedId] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [filter, setFilter] = useState(null);
  const [internalTheme, setInternalTheme] = useState('dark');

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-7rem)] lg:h-[calc(100vh-7rem)] lg:overflow-hidden ${
        isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#050816] text-slate-200'
      }`}
    >
      <header
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 ${
          isLight ? 'border-slate-200 bg-white' : 'border-white/10'
        }`}
      >
        <div>
          <h1
            className={`text-lg font-bold tracking-tight sm:text-xl m-0 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            <span className="font-mono text-indigo-500">~/.ssh</span> · OpenSSH toolchain DAG
          </h1>
          <p className="text-xs text-slate-500 m-0 mt-0.5">
            {TOOLS.length} tools · {GRAPH.edges.length} relationships · interactive 3D
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {isLight ? '🌙 Dark' : '☀ Light'}
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            {autoRotate ? '⏸ Pause rotation' : '▶ Auto-rotate'}
          </button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 lg:grid-cols-[240px_1fr_390px]">
        {/* left: legend + list */}
        <aside
          className={`order-2 overflow-y-auto p-4 lg:order-1 lg:border-r ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/10'
          }`}
        >
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Spotlight category
          </div>
          <div className="mb-5 flex flex-wrap gap-1.5">
            {Object.entries(CATEGORIES).map(([k, c]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(filter === k ? null : k)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                style={{
                  borderColor: c.color + (filter === k ? 'ff' : '44'),
                  background: filter === k ? `${c.color}33` : 'transparent',
                  color: isLight ? '#0f172a' : c.color,
                }}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            All tools
          </div>
          <div className="space-y-1">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(selectedId === t.id ? null : t.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition cursor-pointer border-0 ${
                  selectedId === t.id
                    ? isLight
                      ? 'bg-slate-200 ring-1 ring-slate-300'
                      : 'bg-white/10 ring-1 ring-white/20'
                    : isLight
                      ? 'bg-transparent hover:bg-slate-100'
                      : 'bg-transparent hover:bg-white/5'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: CATEGORIES[t.category].color }}
                />
                <span
                  className={`font-mono text-sm ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
                >
                  {t.label}
                </span>
              </button>
            ))}
          </div>

          <div
            className={`mt-6 rounded-lg border p-3 text-[11px] leading-relaxed ${
              isLight
                ? 'border-slate-200 bg-slate-50 text-slate-600'
                : 'border-white/10 bg-white/5 text-slate-400'
            }`}
          >
            <b className={isLight ? 'text-slate-900' : 'text-slate-200'}>How to read it:</b> arrows
            point from a tool to the tool that consumes its output. Flow runs left → right, ending
            at <span className="font-mono text-fuchsia-500">sshd</span>. Moving dots show the flow
            direction.
          </div>
        </aside>

        {/* center: 3D */}
        <section className="relative order-1 h-[58vh] lg:order-2 lg:h-auto">
          <SshDag3D
            className="absolute inset-0"
            selectedId={selectedId}
            onSelect={setSelectedId}
            autoRotate={autoRotate}
            filter={filter}
            isLight={isLight}
          />
          <div
            className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border px-4 py-1.5 text-[11px] backdrop-blur ${
              isLight
                ? 'border-slate-300 bg-white/85 text-slate-600'
                : 'border-white/10 bg-black/50 text-slate-400'
            }`}
          >
            drag · orbit &nbsp;|&nbsp; scroll · zoom &nbsp;|&nbsp; click · inspect
          </div>
        </section>

        {/* right: detail */}
        <aside
          className={`order-3 overflow-y-auto lg:border-l ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-slate-950/60'
          }`}
        >
          <Detail
            key={selectedId ?? 'none'}
            id={selectedId}
            onSelect={setSelectedId}
            isLight={isLight}
          />
        </aside>
      </main>
    </div>
  );
}

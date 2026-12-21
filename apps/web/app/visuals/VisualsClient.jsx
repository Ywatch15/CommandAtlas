'use client';

import { useEffect, useMemo, useState } from 'react';
import { GIT_DAG_COMMANDS, GIT_DAG_CATEGORY_ORDER } from '@/lib/gitDag/index.js';
import GitDagViewer from '@/components/visuals/GitDagViewer.jsx';
import BashShowcase from '@/components/visuals/bash/BashShowcase.jsx';
import CommandDag from '@/components/visuals/commandGraph/CommandDag.jsx';
import NetworkingShowcase from '@/components/visuals/networking/NetworkingShowcase.jsx';
import PermissionsShowcase from '@/components/visuals/permissions/PermissionsShowcase.jsx';
import SshShowcase from '@/components/visuals/sshDag/SshShowcase.jsx';
import DockerShowcase from '@/components/visuals/docker/DockerShowcase.jsx';
import StorageAtlas from '@/components/visuals/storageDag/StorageAtlas.jsx';
import KubectlShowcase from '@/components/visuals/kubectl/KubectlShowcase.jsx';
import UnixDag3D from '@/components/visuals/unix/UnixDag3D.jsx';

export default function VisualsClient() {
  const [suite, setSuite] = useState('git'); // 'git' | 'bash' | 'linux' | 'networking' | 'permissions' | 'ssh' | 'docker' | 'storage' | 'kubectl' | 'unix'
  const [id, setId] = useState('git-merge');
  const [tab, setTab] = useState('viz');
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('dark');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const hash = decodeURIComponent((window.location.hash || '').replace('#', ''));
    if (hash === 'bash') {
      setSuite('bash');
    } else if (hash === 'linux') {
      setSuite('linux');
    } else if (hash === 'networking') {
      setSuite('networking');
    } else if (hash === 'permissions') {
      setSuite('permissions');
    } else if (hash === 'ssh') {
      setSuite('ssh');
    } else if (hash === 'docker') {
      setSuite('docker');
    } else if (hash === 'storage') {
      setSuite('storage');
    } else if (hash === 'kubectl') {
      setSuite('kubectl');
    } else if (hash === 'unix') {
      setSuite('unix');
    } else if (hash && GIT_DAG_COMMANDS.some((c) => c.id === hash)) {
      setSuite('git');
      setId(hash);
    }
  }, []);

  useEffect(() => {
    window.history.replaceState(
      null,
      '',
      suite === 'bash'
        ? '#bash'
        : suite === 'linux'
          ? '#linux'
          : suite === 'networking'
            ? '#networking'
            : suite === 'permissions'
              ? '#permissions'
              : suite === 'ssh'
                ? '#ssh'
                : suite === 'docker'
                  ? '#docker'
                  : suite === 'storage'
                    ? '#storage'
                    : suite === 'kubectl'
                      ? '#kubectl'
                      : suite === 'unix'
                        ? '#unix'
                        : `#${id}`
    );
  }, [suite, id]);

  const cmd = GIT_DAG_COMMANDS.find((c) => c.id === id) || GIT_DAG_COMMANDS[0];
  const idx = GIT_DAG_COMMANDS.indexOf(cmd);
  const isLight = theme === 'light';

  const groups = useMemo(() => {
    const f = q.trim().toLowerCase();
    const list = GIT_DAG_COMMANDS.filter(
      (c) => !f || c.command.includes(f) || c.summary.toLowerCase().includes(f)
    );
    return GIT_DAG_CATEGORY_ORDER.map((cat) => ({
      cat,
      items: list.filter((c) => c.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [q]);

  const go = (d) => {
    setId(GIT_DAG_COMMANDS[(idx + d + GIT_DAG_COMMANDS.length) % GIT_DAG_COMMANDS.length].id);
  };

  const scenarioJson = useMemo(() => JSON.stringify(cmd, null, 2), [cmd]);

  const copyScenario = async () => {
    try {
      await navigator.clipboard.writeText(scenarioJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-3.5rem)] ${
        isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#060a14] text-slate-200'
      }`}
    >
      {/* Top Suite Switcher: Git DAG (33) | Bash DAG (14) | Linux DAG (20) | Networking DAG (27) | Permissions DAG (19) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b ${
          isLight ? 'border-slate-200 bg-white' : 'border-slate-800/80 bg-[#080d1a]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSuite('git')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'git'
                ? isLight
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-sky-500 text-slate-950 border-sky-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Git DAG (33)
          </button>
          <button
            type="button"
            onClick={() => setSuite('bash')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'bash'
                ? isLight
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-violet-500 text-white border-violet-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Bash DAG (14)
          </button>
          <button
            type="button"
            onClick={() => setSuite('linux')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'linux'
                ? isLight
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-500 text-slate-950 border-emerald-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Linux DAG (20)
          </button>
          <button
            type="button"
            onClick={() => setSuite('networking')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'networking'
                ? isLight
                  ? 'bg-cyan-600 text-white border-cyan-600'
                  : 'bg-cyan-400 text-slate-950 border-cyan-400'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Networking DAG (27)
          </button>
          <button
            type="button"
            onClick={() => setSuite('permissions')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'permissions'
                ? isLight
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-orange-400 text-slate-950 border-orange-400'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Permissions DAG (19)
          </button>
          <button
            type="button"
            onClick={() => setSuite('ssh')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'ssh'
                ? isLight
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-indigo-500 text-white border-indigo-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            SSH DAG (10)
          </button>
          <button
            type="button"
            onClick={() => setSuite('docker')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'docker'
                ? isLight
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-blue-500 text-white border-blue-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Docker DAG
          </button>
          <button
            type="button"
            onClick={() => setSuite('storage')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'storage'
                ? isLight
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-teal-400 text-slate-950 border-teal-400'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Storage DAG (28)
          </button>
          <button
            type="button"
            onClick={() => setSuite('kubectl')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'kubectl'
                ? isLight
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-cyan-500 text-slate-950 border-cyan-500'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            kubectl DAG (23)
          </button>
          <button
            type="button"
            onClick={() => setSuite('unix')}
            className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer border ${
              suite === 'unix'
                ? isLight
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-[#51efd2] text-slate-950 border-[#51efd2]'
                : isLight
                  ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Unix DAG (17)
          </button>
        </div>
        <button
          type="button"
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          className={`rounded-lg border px-3 py-1 text-xs font-medium transition cursor-pointer ${
            isLight
              ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
              : 'border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800'
          }`}
          aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {isLight ? '🌙 Dark' : '☀ Light'}
        </button>
      </div>

      {suite === 'bash' ? (
        <BashShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'linux' ? (
        <CommandDag
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'networking' ? (
        <NetworkingShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'permissions' ? (
        <PermissionsShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'ssh' ? (
        <SshShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'docker' ? (
        <DockerShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'storage' ? (
        <StorageAtlas
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'kubectl' ? (
        <KubectlShowcase
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : suite === 'unix' ? (
        <UnixDag3D
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : (
        <div className="flex flex-1 min-h-0">
          {/* sidebar */}
          <aside
            className={`sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 flex-col border-r md:flex ${
              isLight ? 'border-slate-200 bg-white' : 'border-slate-800/80 bg-[#080d1a]'
            }`}
          >
            <div className={`border-b p-5 ${isLight ? 'border-slate-200' : 'border-slate-800/80'}`}>
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-fuchsia-500 shadow-lg shadow-sky-500/20">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <circle cx="6" cy="6" r="2.2" />
                    <circle cx="6" cy="18" r="2.2" />
                    <circle cx="18" cy="12" r="2.2" />
                    <path d="M6 8.2v7.6M8 6.8c6 0 8 2 8 3.2" />
                  </svg>
                </div>
                <div>
                  <div
                    className={`text-[15px] font-bold leading-tight ${
                      isLight ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    Git DAG Atlas
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {GIT_DAG_COMMANDS.length} commands · interactive 3D
                  </div>
                </div>
              </div>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search commands…"
                aria-label="Search Git 3D commands"
                className={`mt-4 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-sky-500/60 ${
                  isLight
                    ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400'
                    : 'border-slate-800 bg-slate-900 text-slate-200 placeholder-slate-600'
                }`}
              />
            </div>
            <nav className="flex-1 overflow-y-auto p-3" aria-label="Git 3D commands">
              {groups.map((g) => (
                <div key={g.cat} className="mb-4">
                  <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">
                    {g.cat}
                  </div>
                  {g.items.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setId(c.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left font-mono text-[13px] transition ${
                        c.id === id
                          ? isLight
                            ? 'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/40'
                            : 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30'
                          : isLight
                            ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                      }`}
                    >
                      {c.command}
                      <span className="text-[10px] text-slate-500">{c.steps.length}</span>
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </aside>

          {/* main */}
          <main className="min-w-0 flex-1 p-4 md:p-6">
            {/* mobile picker */}
            <div className="mb-4 md:hidden">
              <select
                value={id}
                onChange={(e) => setId(e.target.value)}
                aria-label="Select Git command"
                className={`w-full rounded-lg border px-3 py-2 font-mono text-sm ${
                  isLight
                    ? 'border-slate-300 bg-white text-slate-900'
                    : 'border-slate-800 bg-slate-900 text-slate-200'
                }`}
              >
                {GIT_DAG_COMMANDS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.command}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div>
                <div
                  className={`text-[11px] font-semibold uppercase tracking-[.16em] ${
                    isLight ? 'text-sky-600' : 'text-sky-400/80'
                  }`}
                >
                  {cmd.category}
                </div>
                <h1
                  className={`font-mono text-2xl font-bold m-0 ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {cmd.command}
                </h1>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    isLight
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      : 'border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                >
                  {isLight ? '🌙 Dark' : '☀ Light'}
                </button>
                <div
                  className={`flex rounded-lg border p-0.5 text-sm ${
                    isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  {[
                    ['viz', '3D visualization'],
                    ['code', '</> Scenario'],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTab(k)}
                      className={`rounded-md px-3.5 py-1.5 font-medium transition ${
                        tab === k
                          ? isLight
                            ? 'bg-sky-600 text-white'
                            : 'bg-sky-500 text-slate-950'
                          : isLight
                            ? 'text-slate-600 hover:text-slate-900'
                            : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    isLight
                      ? 'border-slate-300 bg-white hover:bg-slate-50'
                      : 'border-slate-800 bg-slate-900 hover:bg-slate-800'
                  }`}
                  aria-label="previous command"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    isLight
                      ? 'border-slate-300 bg-white hover:bg-slate-50'
                      : 'border-slate-800 bg-slate-900 hover:bg-slate-800'
                  }`}
                  aria-label="next command"
                >
                  →
                </button>
              </div>
            </div>

            {tab === 'viz' ? (
              <>
                <GitDagViewer
                  key={cmd.id}
                  scenario={cmd}
                  height="calc(100vh - 180px)"
                  theme={theme}
                  onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  style={{ minHeight: 540 }}
                />
                <p className="mt-3 text-xs text-slate-500">
                  Drag to orbit · scroll to zoom · right-drag to pan · hover a node for details.
                  Each step animates the graph from the previous one.
                </p>
              </>
            ) : (
              <div
                className={`overflow-hidden rounded-xl border ${
                  isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b1020]'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b px-4 py-2 ${
                    isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <span className="font-mono text-xs text-slate-500">
                    {cmd.id}.js · {cmd.steps.length} steps
                  </span>
                  <button
                    type="button"
                    onClick={copyScenario}
                    className={`rounded-md px-3 py-1 text-xs font-medium ${
                      isLight
                        ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {copied ? '✓ Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre
                  className={`overflow-auto p-4 font-mono text-[12.5px] leading-[1.6] ${
                    isLight ? 'text-slate-800' : 'text-slate-200'
                  }`}
                  style={{ maxHeight: 'calc(100vh - 280px)', minHeight: 320 }}
                >
                  <code>{scenarioJson}</code>
                </pre>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}

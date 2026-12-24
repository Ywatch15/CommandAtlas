'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

const MISSING_FILTERS = [
  { id: 'all', label: 'All commands' },
  { id: 'missing-task', label: 'Missing task' },
  { id: 'missing-error', label: 'Missing error' },
  { id: 'missing-builder', label: 'Missing builder' },
  { id: 'missing-visual', label: 'Missing visual' },
  { id: 'missing-workflow', label: 'Missing workflow' },
  { id: 'missing-learning-path', label: 'Missing learning path' },
  { id: 'orphan', label: 'Orphan (no path/workflow)' },
  { id: 'lt3-interview', label: '< 3 interview questions' },
  { id: 'lt2-practice', label: '< 2 practice problems' },
  { id: 'lt2-related', label: '< 2 relatedCommands' },
  { id: 'zero-inbound', label: '0 inbound links' },
  { id: 'bidirectional-warnings', label: 'Has bidirectional warnings' },
];

export default function CoverageClient({ coverage }) {
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [missingFilter, setMissingFilter] = useState('all');
  const [sortKey, setSortKey] = useState('slug');
  const [sortDir, setSortDir] = useState('asc');

  const commands = useMemo(() => coverage?.commands || [], [coverage]);
  const byTopic = coverage?.byTopic || [];
  const summary = coverage?.summary || null;

  const topics = useMemo(
    () => ['all', ...Array.from(new Set(commands.map((c) => c.topic))).sort()],
    [commands]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = commands.filter((r) => {
      if (topicFilter !== 'all' && r.topic !== topicFilter) return false;
      if (q && !r.slug.toLowerCase().includes(q) && !r.topic.toLowerCase().includes(q)) {
        return false;
      }
      switch (missingFilter) {
        case 'missing-task':
          return !r.hasTask;
        case 'missing-error':
          return !r.hasError;
        case 'missing-builder':
          return !r.hasBuilder;
        case 'missing-visual':
          return !r.hasVisual;
        case 'missing-workflow':
          return !r.inWorkflow;
        case 'missing-learning-path':
          return !r.inLearningPath;
        case 'orphan':
          return !r.inWorkflow && !r.inLearningPath;
        case 'lt3-interview':
          return r.interviewCount < 3;
        case 'lt2-practice':
          return r.practiceCount < 2;
        case 'lt2-related':
          return r.relatedCount < 2;
        case 'zero-inbound':
          return r.inboundRelatedCount === 0;
        case 'bidirectional-warnings':
          return r.bidirectionalWarningCount > 0;
        default:
          return true;
      }
    });

    return [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else if (typeof va === 'boolean' && typeof vb === 'boolean') {
        cmp = Number(va) - Number(vb);
      } else {
        cmp = String(va ?? '').localeCompare(String(vb ?? ''));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [commands, query, topicFilter, missingFilter, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  if (!coverage) {
    return (
      <main className="max-w-5xl mx-auto p-6 text-text-primary">
        <h1 className="font-display text-2xl font-semibold">Content Coverage Matrix</h1>
        <p className="text-text-secondary mt-2">
          <code>generated/coverage.json</code> not found. Run <code>npm run build-content</code>{' '}
          first.
        </p>
      </main>
    );
  }

  const th = (key, label) => (
    <th key={key} className="text-left px-2.5 py-2 font-mono text-[11px] uppercase tracking-wider">
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className="bg-transparent border-0 p-0 text-text-muted hover:text-text-primary cursor-pointer font-mono text-[11px] uppercase"
      >
        {label} {sortKey === key ? (sortDir === 'asc' ? '▲' : '▼') : ''}
      </button>
    </th>
  );

  return (
    <main className="max-w-[1280px] mx-auto px-4 py-8 flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-accent-primary">
            Maintainers Only · Noindex
          </span>
          <h1 className="font-display text-[26px] font-semibold text-text-primary m-0">
            Content Coverage Matrix
          </h1>
          <p className="text-[13px] text-text-secondary mt-1 mb-0">
            {summary?.totalCommands ?? 0} commands · Gate passing: {summary?.gatePassing ?? 0} (
            {summary?.gatePassingPct ?? 0}%)
          </p>
        </div>
        <Link href="/" className="text-[13px] font-mono text-accent-primary">
          &larr; Home
        </Link>
      </header>

      {/* Gap Summary Cards */}
      {summary?.gaps && (
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Missing Task', summary.gaps.noTask, 'missing-task'],
            ['Missing Error', summary.gaps.noError, 'missing-error'],
            ['Missing Builder', summary.gaps.noBuilder, 'missing-builder'],
            ['Missing Visual', summary.gaps.noVisual, 'missing-visual'],
            ['Orphans', summary.gaps.orphan, 'orphan'],
            ['< 3 Interview', summary.gaps.lt3Interview, 'lt3-interview'],
            ['< 2 Practice', summary.gaps.lt2Practice, 'lt2-practice'],
            ['< 2 Related', summary.gaps.lt2Related, 'lt2-related'],
            ['0 Inbound', summary.gaps.zeroInbound, 'zero-inbound'],
            ['Bidir Warnings', summary.gaps.bidirectionalWarnings, 'bidirectional-warnings'],
          ].map(([label, count, filterId]) => (
            <button
              key={filterId}
              type="button"
              onClick={() => setMissingFilter(filterId)}
              className={`ca-card p-3 text-left cursor-pointer border ${
                missingFilter === filterId ? 'border-accent-primary' : 'border-border-subtle'
              }`}
            >
              <div className="text-[11px] font-mono text-text-muted">{label}</div>
              <div className="text-[20px] font-semibold font-mono text-text-primary mt-0.5">
                {count}
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter slug or topic…"
          aria-label="Filter commands"
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary min-w-[210px]"
        />
        <select
          aria-label="Filter missing criteria"
          value={missingFilter}
          onChange={(e) => setMissingFilter(e.target.value)}
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary"
        >
          {MISSING_FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary"
        >
          {topics.map((t) => (
            <option key={t} value={t}>
              Topic: {t}
            </option>
          ))}
        </select>
        <span className="text-[12px] font-mono text-text-muted ml-auto">
          Showing {filtered.length} of {commands.length}
        </span>
      </section>

      {/* Per-Command Sortable Table */}
      <section className="ca-card overflow-x-auto">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-border-subtle bg-recessed">
              {th('slug', 'Command')}
              {th('topic', 'Topic')}
              {th('taskCount', 'Tasks')}
              {th('errorCount', 'Errors')}
              {th('hasBuilder', 'Builder')}
              {th('visualCount', 'Visuals')}
              {th('workflowCount', 'Workflows')}
              {th('inLearningPath', 'Path')}
              {th('interviewCount', 'Interview')}
              {th('practiceCount', 'Practice')}
              {th('relatedCount', 'Related')}
              {th('inboundRelatedCount', 'Inbound')}
              {th('bidirectionalWarningCount', 'Bidir Warn')}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.slug}
                className="border-b border-border-subtle/60 hover:bg-hover transition-colors"
              >
                <td className="px-2.5 py-2 font-mono font-semibold">
                  <Link href={`/command/${r.slug}`} className="text-accent-primary">
                    {r.slug}
                  </Link>
                </td>
                <td className="px-2.5 py-2 text-text-secondary font-mono">{r.topic}</td>
                <td className="px-2.5 py-2 font-mono">{r.taskCount}</td>
                <td className="px-2.5 py-2 font-mono">{r.errorCount}</td>
                <td className="px-2.5 py-2 font-mono">{r.hasBuilder ? 'yes' : '—'}</td>
                <td className="px-2.5 py-2 font-mono">{r.visualCount || '—'}</td>
                <td className="px-2.5 py-2 font-mono">{r.workflowCount || '—'}</td>
                <td className="px-2.5 py-2 font-mono">{r.inLearningPath ? 'yes' : '—'}</td>
                <td
                  className={`px-2.5 py-2 font-mono ${r.interviewCount < 3 ? 'text-amber-400' : ''}`}
                >
                  {r.interviewCount}
                </td>
                <td
                  className={`px-2.5 py-2 font-mono ${r.practiceCount < 2 ? 'text-amber-400' : ''}`}
                >
                  {r.practiceCount}
                </td>
                <td
                  className={`px-2.5 py-2 font-mono ${r.relatedCount < 2 ? 'text-amber-400' : ''}`}
                >
                  {r.relatedCount}
                </td>
                <td
                  className={`px-2.5 py-2 font-mono ${
                    r.inboundRelatedCount === 0 ? 'text-amber-400' : ''
                  }`}
                >
                  {r.inboundRelatedCount}
                </td>
                <td className="px-2.5 py-2 font-mono">{r.bidirectionalWarningCount || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Per-Topic Summary Table */}
      <section className="ca-card overflow-x-auto p-4">
        <h2 className="text-[14px] font-semibold text-text-primary m-0 mb-3">
          Per-Topic Totals &amp; Percentages
        </h2>
        <table className="w-full border-collapse text-[12px] font-mono">
          <thead>
            <tr className="border-b border-border-subtle text-text-muted text-left">
              <th className="py-2 pr-3">Topic</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Tasks</th>
              <th className="py-2 pr-3">Errors</th>
              <th className="py-2 pr-3">Builders</th>
              <th className="py-2 pr-3">Visuals</th>
              <th className="py-2 pr-3">Workflows</th>
              <th className="py-2 pr-3">Paths</th>
            </tr>
          </thead>
          <tbody>
            {byTopic.map((t) => (
              <tr key={t.topic} className="border-b border-border-subtle/50">
                <td className="py-1.5 pr-3 text-text-primary">{t.topic}</td>
                <td className="py-1.5 pr-3">{t.totalCommands}</td>
                <td className="py-1.5 pr-3">
                  {t.withTask} ({t.withTaskPct}%)
                </td>
                <td className="py-1.5 pr-3">
                  {t.withError} ({t.withErrorPct}%)
                </td>
                <td className="py-1.5 pr-3">
                  {t.withBuilder} ({t.withBuilderPct}%)
                </td>
                <td className="py-1.5 pr-3">
                  {t.withVisual} ({t.withVisualPct}%)
                </td>
                <td className="py-1.5 pr-3">
                  {t.inWorkflow} ({t.inWorkflowPct}%)
                </td>
                <td className="py-1.5 pr-3">
                  {t.inLearningPath} ({t.inLearningPathPct}%)
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

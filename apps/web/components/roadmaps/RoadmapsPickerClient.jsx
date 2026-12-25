'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import {
  exportAllRoadmapProgress,
  importRoadmapProgress,
  readRoadmapDoneMap,
  ROADMAP_PROGRESS_EVENT,
  runLegacyRoadmapMigrationOnce,
  writeRoadmapDoneMap,
} from '@/lib/db/roadmaps.js';
import { computeRoadmapProgress } from '@commandatlas/shared/roadmaps.js';

const AUDIENCES = [
  { id: 'all', label: 'All' },
  { id: 'student', label: 'Student' },
  { id: 'professional', label: 'Professional' },
  { id: 'senior', label: 'Senior' },
];

export default function RoadmapsPickerClient({ roadmapsIndex = [], publishedRoadmaps = [] }) {
  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState('all');
  const [progressBySlug, setProgressBySlug] = useState({});
  const [toast, setToast] = useState('');
  const fileRef = useRef(null);

  const roadmapsBySlug = useMemo(() => {
    const map = {};
    for (const rm of publishedRoadmaps) map[rm.slug] = rm;
    return map;
  }, [publishedRoadmaps]);

  useEffect(() => {
    let active = true;
    async function load() {
      await runLegacyRoadmapMigrationOnce(roadmapsBySlug);
      const next = {};
      for (const rm of publishedRoadmaps) {
        const done = await readRoadmapDoneMap(rm.slug);
        next[rm.slug] = computeRoadmapProgress(rm, done, rm.layout?.order);
      }
      if (active) setProgressBySlug(next);
    }
    load();
    const onUpdate = () => load();
    window.addEventListener(ROADMAP_PROGRESS_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(ROADMAP_PROGRESS_EVENT, onUpdate);
    };
  }, [publishedRoadmaps, roadmapsBySlug]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roadmapsIndex.filter((rm) => {
      if (audience !== 'all' && rm.audience !== audience) return false;
      if (!q) return true;
      return (
        rm.title.toLowerCase().includes(q) ||
        rm.summary.toLowerCase().includes(q) ||
        rm.slug.toLowerCase().includes(q)
      );
    });
  }, [roadmapsIndex, query, audience]);

  const live = filtered.filter((r) => !r.comingSoon);
  const soon = filtered.filter((r) => r.comingSoon);

  const handleExport = async () => {
    const data = await exportAllRoadmapProgress(publishedRoadmaps.map((r) => r.slug));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'commandatlas-roadmaps.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast('Progress exported.');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const added = await importRoadmapProgress(parsed);
      showToast(`Imported ${added} new item${added === 1 ? '' : 's'}.`);
    } catch {
      showToast('Invalid roadmap progress JSON file.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all roadmap progress on this device?')) return;
    for (const rm of publishedRoadmaps) {
      await writeRoadmapDoneMap(rm.slug, {}, { sync: true });
    }
    showToast('Progress reset.');
  };

  return (
    <div className="space-y-8 py-8">
      <header className="space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent-primary">
          Career roadmaps
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-text-primary tracking-tight">
          Pick a goal, follow the path
        </h1>
        <p className="text-[15px] text-text-secondary max-w-[68ch] leading-relaxed">
          Each roadmap turns the command-line skills of a role into an ordered path of commands,
          tasks, errors, and workflows. Nothing is locked — open any node offline at your own pace.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative flex-1 min-w-[240px] max-w-[440px]">
          <span className="sr-only">Search roadmaps</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search goals, e.g. docker, linux, backend"
            className="w-full min-h-[44px] px-3.5 rounded-[var(--radius-md)] bg-elevated border border-border-subtle text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by audience">
          {AUDIENCES.map((a) => (
            <button
              key={a.id}
              type="button"
              aria-pressed={audience === a.id}
              onClick={() => setAudience(a.id)}
              className={`min-h-[44px] px-4 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                audience === a.id
                  ? 'bg-accent-primary/15 border-accent-primary text-accent-primary'
                  : 'bg-surface border-border-subtle text-text-secondary hover:bg-hover'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs font-mono text-text-muted">
        Showing {live.length} available roadmap{live.length === 1 ? '' : 's'}
        {soon.length > 0 ? ` · ${soon.length} planned` : ''}
      </p>

      <section
        aria-label="Available roadmaps"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {live.map((rm) => {
          const p = progressBySlug[rm.slug];
          const pct = p?.percent || 0;
          return (
            <Link
              key={rm.slug}
              href={`/roadmaps/${rm.slug}`}
              className="no-underline group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-[var(--radius-md)]"
            >
              <Card className="p-5 h-full flex flex-col gap-3 group-hover:border-accent-primary transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <Chip>{rm.audience}</Chip>
                  <span className="text-xs font-mono text-text-muted">{rm.estimatedWeeks}w</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-text-primary m-0">
                  {rm.title}
                </h2>
                <p className="text-sm text-text-muted line-clamp-3 m-0">{rm.summary}</p>
                <div className="mt-auto pt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-text-muted">
                    <span>
                      {rm.nodeCount} nodes · {rm.itemCount} items
                    </span>
                    <span className={pct > 0 ? 'text-accent-primary' : ''}>{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-elevated overflow-hidden border border-border-subtle">
                    <div
                      className="h-full bg-accent-primary transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs font-semibold text-accent-primary m-0 pt-0.5">
                    {pct === 100
                      ? 'Review roadmap →'
                      : pct > 0
                        ? 'Continue roadmap →'
                        : 'Open roadmap →'}
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
        {live.length === 0 && (
          <Card className="p-6 text-sm text-text-muted md:col-span-2 lg:col-span-3">
            No published roadmaps match your filter.
          </Card>
        )}
      </section>

      {soon.length > 0 && (
        <section aria-label="Planned roadmaps" className="space-y-4 pt-2">
          <h2 className="font-display text-lg font-semibold text-text-primary">Planned</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {soon.map((rm) => (
              <Card key={rm.slug} className="p-5 flex flex-col gap-2 bg-sidebar">
                <div className="flex items-center justify-between gap-2">
                  <Chip>{rm.audience}</Chip>
                  <span className="text-xs font-mono text-text-muted">Coming soon</span>
                </div>
                <h3 className="font-display text-base font-semibold text-text-primary m-0">
                  {rm.title}
                </h3>
                <p className="text-sm text-text-muted m-0">{rm.summary}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-border-subtle pt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-text-muted max-w-[60ch] m-0">
          Progress saves locally on this device and syncs automatically when you sign in. Export
          JSON to back up or move between browsers.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[40px] px-3.5 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-xs font-medium text-text-primary hover:bg-hover cursor-pointer"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[40px] px-3.5 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-xs font-medium text-text-primary hover:bg-hover cursor-pointer"
          >
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-3.5 rounded-[var(--radius-sm)] border border-transparent text-xs font-medium text-text-muted hover:text-text-primary hover:bg-hover cursor-pointer"
          >
            Reset progress
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-[var(--radius-md)] bg-elevated border border-border-section text-xs font-medium text-text-primary shadow-lg z-50"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

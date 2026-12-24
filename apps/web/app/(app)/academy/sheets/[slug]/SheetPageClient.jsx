'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import { getSheetDoneSet, toggleSheetItem } from '@/lib/academy/store.js';
import { computeSheetProgress } from '@commandatlas/shared/academy.js';

function hrefForItem(item) {
  switch (item.type) {
    case 'command':
      return `/command/${item.ref}`;
    case 'task':
      return `/task/${item.ref}`;
    case 'workflow':
      return `/workflow/${item.ref}`;
    case 'error':
      return `/error/${item.ref}`;
    case 'visual':
      return `/visualize/${item.ref}`;
    case 'practice':
      return `/practice/${item.ref}`;
    default:
      return `/command/${item.ref}`;
  }
}

export default function SheetPageClient({ sheet }) {
  const [doneSet, setDoneSet] = useState(new Set());
  const [typeFilter, setTypeFilter] = useState('all');
  const [hideSolved, setHideSolved] = useState(false);

  useEffect(() => {
    getSheetDoneSet(sheet.slug).then(setDoneSet);
  }, [sheet.slug]);

  const progress = useMemo(() => computeSheetProgress(sheet, doneSet), [sheet, doneSet]);

  async function handleToggle(itemKey) {
    const next = await toggleSheetItem(sheet.slug, itemKey);
    setDoneSet(new Set(next));
  }

  return (
    <AppShell>
      <div className="w-full max-w-[920px] mx-auto py-8 space-y-6">
        <Link href="/academy" className="text-xs text-accent-primary hover:underline">
          &larr; Back to Academy
        </Link>

        <Card className="p-6 space-y-3">
          <p className="text-[11px] uppercase tracking-wider text-accent-primary">
            Sheet &middot; {sheet.level} &middot; {sheet.estimatedHours}h
          </p>
          <h1 className="font-display text-[26px] font-medium text-text-primary">{sheet.title}</h1>
          <p className="text-sm text-text-secondary">{sheet.description}</p>
          <div className="space-y-1 pt-2">
            <div className="flex justify-between text-xs text-text-muted">
              <span>
                {progress.completed} of {progress.total} completed
              </span>
              <span>{progress.percent}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-recessed overflow-hidden">
              <div
                className="h-full bg-accent-primary transition-all"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-sm text-text-primary"
          >
            <option value="all">All types</option>
            <option value="command">Commands</option>
            <option value="workflow">Workflows</option>
            <option value="error">Errors</option>
            <option value="task">Tasks</option>
            <option value="visual">Visuals</option>
            <option value="practice">Practice</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={hideSolved}
              onChange={(e) => setHideSolved(e.target.checked)}
            />
            Hide solved
          </label>
        </div>

        {(sheet.sections || []).map((section, sIdx) => {
          const secProgress = progress.sections[sIdx] || { completed: 0, total: 0, percent: 0 };
          const visibleItems = (section.items || []).filter((item) => {
            if (typeFilter !== 'all' && item.type !== typeFilter) return false;
            if (hideSolved && doneSet.has(`${item.type}:${item.ref}`)) return false;
            return true;
          });
          return (
            <Card key={section.title} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-text-primary">{section.title}</h2>
                <span className="text-xs text-text-muted">
                  {secProgress.completed}/{secProgress.total} ({secProgress.percent}%)
                </span>
              </div>
              <ul className="space-y-2">
                {visibleItems.map((item) => {
                  const key = `${item.type}:${item.ref}`;
                  const checked = doneSet.has(key);
                  return (
                    <li
                      key={key}
                      className="flex items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-border-subtle bg-recessed px-3 py-2.5"
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggle(key)}
                          className="mt-1"
                        />
                        <div className="min-w-0">
                          <Link
                            href={hrefForItem(item)}
                            className={`text-sm font-medium hover:text-accent-primary no-underline break-words ${
                              checked ? 'line-through text-text-muted' : 'text-text-primary'
                            }`}
                          >
                            {item.ref}
                          </Link>
                          {item.note && (
                            <p className="text-xs text-text-muted mt-0.5">{item.note}</p>
                          )}
                        </div>
                      </label>
                      <span className="text-[10px] uppercase tracking-wider text-text-muted shrink-0">
                        {item.type}
                      </span>
                    </li>
                  );
                })}
                {visibleItems.length === 0 && (
                  <li className="text-xs text-text-muted">No items match current filters.</li>
                )}
              </ul>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}

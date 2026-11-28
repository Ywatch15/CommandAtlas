'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { getLocalZeroResultQueries } from '@/lib/analytics/zeroResults.js';

export default function ZeroResultsClient({ staticAllCategories = [], dbQueries = [] }) {
  const [queries, setQueries] = useState(dbQueries);

  useEffect(() => {
    getLocalZeroResultQueries().then((localList) => {
      if (localList.length === 0) return;
      setQueries((prev) => {
        const merged = new Map();
        for (const item of [...prev, ...localList]) {
          const existing = merged.get(item.queryText);
          if (!existing || (item.count || 0) > (existing.count || 0)) {
            merged.set(item.queryText, item);
          }
        }
        return Array.from(merged.values()).sort((a, b) => (b.count || 0) - (a.count || 0));
      });
    });
  }, []);

  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[840px] mx-auto pb-8">
        <header className="mb-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Task Authoring Queue
          </span>
          <h1 className="font-display text-[26px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Zero-Result Search Insights
          </h1>
          <p className="text-[14px] text-text-secondary m-0">
            Privacy-preserving log of terms users searched for that produced 0 hits, ready to
            convert into <code className="font-mono text-accent-primary">content/tasks/</code>{' '}
            guides.
          </p>
        </header>

        {queries.length === 0 ? (
          <EmptyState
            title="No zero-result search queries recorded"
            message="Unmatched queries from offline and online search sessions appear here cleanly."
            actionLabel="Open Search"
            href="/search"
          />
        ) : (
          <Card className="p-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle text-[12px] uppercase tracking-wider text-text-muted">
                  <th className="py-2.5 pr-4">Query Term</th>
                  <th className="py-2.5 px-4">Count</th>
                  <th className="py-2.5 pl-4">Last Searched</th>
                </tr>
              </thead>
              <tbody>
                {queries.map((q) => (
                  <tr key={q.queryText} className="border-b border-border-subtle/50 text-[13.5px]">
                    <td className="py-2.5 pr-4 font-mono text-text-primary">{q.queryText}</td>
                    <td className="py-2.5 px-4">
                      <Badge variant="accent">{q.count || 1}</Badge>
                    </td>
                    <td className="py-2.5 pl-4 font-mono text-[12px] text-text-muted">
                      {q.lastQueriedAt ? new Date(q.lastQueriedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

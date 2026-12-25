'use client';

import { memo } from 'react';
import Link from 'next/link';

const ResultRow = memo(function ResultRow({ item }) {
  return (
    <Link
      href={item.href}
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[var(--radius-sm)] border border-border-subtle bg-surface hover:bg-elevated hover:border-accent-primary no-underline transition-colors"
    >
      <span className="text-sm font-medium text-text-primary truncate">
        {item.title || item.slug}
      </span>
      {item.domain && (
        <span className="text-[11px] font-mono text-text-muted shrink-0">{item.domain}</span>
      )}
    </Link>
  );
});

export default function SearchResultsList({
  items = [],
  loading = false,
  hasMore = false,
  onLoadMore,
  emptyText = 'No matching commands or errors.',
}) {
  if (loading && items.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading search results">
        {Array.from({ length: 5 }, (_, idx) => (
          <div
            key={idx}
            className="h-10 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return <div className="py-6 text-center text-sm text-text-muted">{emptyText}</div>;
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <ResultRow key={item.href || item.slug} item={item} />
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          className="w-full min-h-[40px] mt-1 px-4 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated hover:bg-hover text-xs font-medium text-text-primary cursor-pointer"
        >
          Show more results
        </button>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect } from 'react';
import { isBookmarked, toggleBookmark } from '@/lib/db/user-data.js';

export default function BookmarkButton({ commandSlug }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function check() {
      if (!commandSlug) return;
      const status = await isBookmarked(commandSlug);
      if (mounted) {
        setBookmarked(status);
        setLoading(false);
      }
    }
    check();
    return () => {
      mounted = false;
    };
  }, [commandSlug]);

  async function handleToggle() {
    if (loading || !commandSlug) return;
    const nextState = await toggleBookmark(commandSlug);
    setBookmarked(nextState);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark command'}
      title={bookmarked ? 'Bookmarked (click to remove)' : 'Bookmark command'}
      className={`ca-press inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-[var(--radius-sm)] border text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
        bookmarked
          ? 'bg-elevated border-[var(--tag-diff-med)]/40 text-[var(--tag-diff-med)] hover:bg-hover'
          : 'bg-elevated border-border-subtle text-text-secondary hover:bg-hover hover:border-border-section hover:text-text-primary'
      }`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill={bookmarked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
      <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
    </button>
  );
}

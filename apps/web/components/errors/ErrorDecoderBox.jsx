'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import { loadSearchIndex } from '@/lib/search/index.js';
import { db } from '@/lib/db/index.js';
import {
  matchError,
  getClosestErrors,
  normaliseErrorInput,
} from '@commandatlas/shared/errorMatcher.js';

const CONFIDENCE_VARIANT = {
  Exact: 'beginner',
  Close: 'intermediate',
  Possible: 'warning',
};

export default function ErrorDecoderBox({ compact = false, initialQuery = '' }) {
  const [input, setInput] = useState(initialQuery);
  const [errorEntries, setErrorEntries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loggedState, setLoggedState] = useState('idle'); // 'idle' | 'sending' | 'sent' | 'error'

  useEffect(() => {
    let active = true;
    async function hydrateErrors() {
      try {
        const idx = await loadSearchIndex();
        if (active && Array.isArray(idx?.errors) && idx.errors.length > 0) {
          setErrorEntries(idx.errors);
          setLoaded(true);
          return;
        }
      } catch {
        // Fallback to IndexedDB offline error packs
      }
      try {
        const local = await db.errors.toArray();
        if (active && Array.isArray(local)) {
          setErrorEntries(
            local.map((e) => ({
              slug: e.slug,
              title: e.title || e.frontmatter?.title || e.slug,
              tool: e.tool || e.frontmatter?.tool || '',
              category: (e.category || e.frontmatter?.category || '').split('/')[0],
              signatures: e.signatures || e.frontmatter?.signatures || [],
              alsoSeenAs: e.alsoSeenAs || e.frontmatter?.alsoSeenAs || [],
            }))
          );
        }
      } catch {
        // Ignore IDB unavailable
      } finally {
        if (active) setLoaded(true);
      }
    }
    hydrateErrors();
    return () => {
      active = false;
    };
  }, []);

  const trimmed = input.trim();

  const matches = useMemo(() => {
    if (!trimmed || errorEntries.length === 0) return [];
    return matchError(input, errorEntries);
  }, [input, trimmed, errorEntries]);

  const closestFallback = useMemo(() => {
    if (!trimmed || matches.length > 0 || errorEntries.length === 0) return [];
    return getClosestErrors(input, errorEntries, 5);
  }, [input, trimmed, matches.length, errorEntries]);

  const topicChips = useMemo(() => {
    const cats = new Set(closestFallback.map((e) => e.category).filter(Boolean));
    return Array.from(cats);
  }, [closestFallback]);

  const handleLogMissing = async () => {
    const normalised = normaliseErrorInput(input).slice(0, 100);
    if (!normalised || normalised.length < 2) return;
    setLoggedState('sending');
    try {
      const res = await fetch('/api/analytics/zero-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `err:${normalised}`.slice(0, 100) }),
      });
      setLoggedState(res.ok ? 'sent' : 'error');
    } catch {
      setLoggedState('error');
    }
  };

  return (
    <Card className={compact ? 'p-4' : 'p-5'} data-testid="ca-error-decoder-box">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-accent-primary block">
            Error Decoder · Offline Deterministic Match
          </span>
          <h2 className="font-display text-[17px] font-medium text-text-primary m-0">
            Paste an error message or terminal output
          </h2>
        </div>
        {input && (
          <button
            type="button"
            onClick={() => {
              setInput('');
              setLoggedState('idle');
            }}
            className="text-[12px] font-mono text-text-muted hover:text-text-primary px-2 py-1 rounded border border-border-subtle cursor-pointer bg-transparent"
          >
            Clear
          </button>
        )}
      </div>

      <label htmlFor="ca-error-decoder-input" className="sr-only">
        Paste terminal error output
      </label>
      <textarea
        id="ca-error-decoder-input"
        data-testid="ca-error-decoder-input"
        rows={compact ? 2 : 3}
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          if (loggedState !== 'idle') setLoggedState('idle');
        }}
        placeholder="e.g. alex@203.0.113.10: Permission denied (publickey). or CrashLoopBackOff or EADDRINUSE :::3000"
        className="w-full rounded-[var(--radius-sm)] border border-border-section bg-recessed px-3 py-2.5 font-mono text-[12.5px] text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary resize-y"
      />

      {trimmed.length > 0 && loaded && matches.length > 0 && (
        <div
          className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5"
          data-testid="ca-error-decoder-results"
        >
          {matches.map((hit) => (
            <Link
              key={hit.slug}
              href={`/errors/${hit.slug}`}
              data-testid={`ca-error-hit-${hit.slug}`}
              className="flex flex-col gap-1.5 p-3 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-accent-primary/60 no-underline hover:no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={CONFIDENCE_VARIANT[hit.confidence] || 'neutral'}>
                  {hit.confidence}
                </Badge>
                <span className="font-mono text-[10.5px] text-text-muted">
                  {hit.tool} · {hit.category}
                </span>
              </div>
              <span className="font-mono text-[13px] font-medium text-text-primary leading-snug">
                {hit.title}
              </span>
              {hit.matchedSignature && (
                <span className="font-mono text-[11px] text-text-secondary truncate">
                  {hit.matchedSignature}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {trimmed.length >= 3 && loaded && matches.length === 0 && (
        <div
          className="mt-3 p-3.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle flex flex-col gap-3"
          data-testid="ca-error-decoder-nomatch"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-text-secondary m-0">
              No confident signature match found. Closest known errors:
            </p>
            <button
              type="button"
              onClick={handleLogMissing}
              disabled={loggedState === 'sending' || loggedState === 'sent'}
              data-testid="ca-log-missing-error"
              className="text-[12px] font-mono px-2.5 py-1 rounded border border-border-section bg-surface text-text-primary hover:border-accent-primary cursor-pointer disabled:opacity-60"
            >
              {loggedState === 'sent'
                ? 'Logged (normalised, no PII) ✓'
                : loggedState === 'sending'
                  ? 'Logging...'
                  : 'Log this error for us'}
            </button>
          </div>

          {topicChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {topicChips.map((cat) => (
                <Link key={cat} href={`/category/${cat}`} className="no-underline">
                  <Chip>{cat}</Chip>
                </Link>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {closestFallback.map((item) => (
              <Link
                key={item.slug}
                href={`/errors/${item.slug}`}
                className="p-2.5 rounded border border-border-subtle bg-surface hover:border-accent-primary/60 text-left no-underline hover:no-underline"
              >
                <span className="font-mono text-[10px] uppercase text-text-muted block">
                  {item.category}
                </span>
                <span className="font-mono text-[12px] text-text-primary block truncate mt-0.5">
                  {item.title}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

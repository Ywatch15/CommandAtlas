'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import CategoryTile from '@/components/command/CategoryTile.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import RiftBoundary from '@/components/home/RiftBoundary.jsx';
import ErrorDecoderBox from '@/components/errors/ErrorDecoderBox.jsx';
import { ContinueLearningCard } from '@/components/academy/ContinueLearningCard.jsx';
import ContinueRoadmapCard from '@/components/roadmaps/ContinueRoadmapCard.jsx';
import { REVIEW_DECK_EVENT, getDueDeckSummary } from '@/lib/db/reviewDeck.js';
import { ATLAS_PROGRESS_EVENT, computeClientAtlasState } from '@/lib/db/atlas.js';
import {
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  readDisplayPrefsSync,
  resolveEffectiveEffects,
} from '@/lib/displayPrefs.js';
import { downloadAndInstallPack } from '@/lib/db/packs.js';
import { getRecentVisits } from '@/lib/recentHistory.js';
import { toLocalDateKey } from '@/lib/activityStats.js';
import { safeJsonLd } from '@commandatlas/shared/security.js';

const TYPED_SNIPPETS = [
  'grep -rn "ERROR" /var/log/app.log',
  'find . -name "*.js" -mtime -7',
  'git rebase -i HEAD~3',
  'docker ps --format "table {{.Names}}\\t{{.Status}}"',
];

function pickDailyIndex(dateKey, length) {
  if (!length || length <= 1 || !dateKey) return 0;
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

export default function HomePageClient({
  staticAllCategories = [],
  categoryCounts = {},
  mostUsedCommands = [],
  dailyCuratedPool = [],
}) {
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [typedText, setTypedText] = useState(TYPED_SNIPPETS[0]);
  const [recentState, setRecentState] = useState({ recent: [], lastVisited: null });
  const [deckSummary, setDeckSummary] = useState({ totalCards: 0, dueCount: 0 });
  const [atlasSummary, setAtlasSummary] = useState({ streak: 0, unlockedBadges: 0 });
  const [todayKey, setTodayKey] = useState('');
  const [effectiveEffects, setEffectiveEffects] = useState(null);
  const [isDesktopWidth, setIsDesktopWidth] = useState(false);
  const heroRef = useRef(null);

  useEffect(() => {
    setTodayKey(toLocalDateKey(new Date()) || '');
    let active = true;
    getRecentVisits().then((data) => {
      if (active) setRecentState(data);
    });

    let latestPrefs = readDisplayPrefsSync();
    const recomputeEffects = () => {
      if (!active) return;
      setEffectiveEffects(resolveEffectiveEffects(latestPrefs));
    };
    recomputeEffects();

    loadDisplayPrefs().then((loaded) => {
      latestPrefs = loaded;
      recomputeEffects();
    });

    const onPrefsUpdate = (e) => {
      if (e.detail) {
        latestPrefs = e.detail;
        recomputeEffects();
      }
    };

    const checkDesktop = () => {
      if (typeof window !== 'undefined') setIsDesktopWidth(window.innerWidth >= 1024);
    };
    checkDesktop();

    const refreshDue = () => {
      getDueDeckSummary(latestPrefs.reviewNewLimit || 20)
        .then((summary) => {
          if (active)
            setDeckSummary({ totalCards: summary.totalCards, dueCount: summary.dueCount });
        })
        .catch(() => {});
      fetch('/atlas.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((atlasData) => (atlasData ? computeClientAtlasState(atlasData) : null))
        .then((st) => {
          if (active && st) {
            setAtlasSummary({
              streak: st.streak.currentStreak,
              unlockedBadges: st.badges.filter((b) => b.unlocked).length,
            });
          }
        })
        .catch(() => {});
    };
    refreshDue();

    window.addEventListener(REVIEW_DECK_EVENT, refreshDue);
    window.addEventListener(ATLAS_PROGRESS_EVENT, refreshDue);
    window.addEventListener(DISPLAY_PREFS_EVENT, onPrefsUpdate);
    window.addEventListener('resize', checkDesktop, { passive: true });
    document.addEventListener('visibilitychange', recomputeEffects);

    return () => {
      active = false;
      window.removeEventListener(REVIEW_DECK_EVENT, refreshDue);
      window.removeEventListener(ATLAS_PROGRESS_EVENT, refreshDue);
      window.removeEventListener(DISPLAY_PREFS_EVENT, onPrefsUpdate);
      window.removeEventListener('resize', checkDesktop);
      document.removeEventListener('visibilitychange', recomputeEffects);
    };
  }, []);

  // Typed-command preview effect inside hero search trigger (respects reduced/off effects)
  useEffect(() => {
    if (effectiveEffects !== 'full') {
      setTypedText(TYPED_SNIPPETS[0]);
      return undefined;
    }

    let snippetIndex = 0;
    let charIndex = TYPED_SNIPPETS[0].length;
    let deleting = true;
    let timerId = null;

    const tick = () => {
      const current = TYPED_SNIPPETS[snippetIndex];
      if (deleting) {
        charIndex -= 1;
        setTypedText(current.slice(0, Math.max(0, charIndex)));
        if (charIndex <= 0) {
          deleting = false;
          snippetIndex = (snippetIndex + 1) % TYPED_SNIPPETS.length;
          timerId = setTimeout(tick, 260);
        } else {
          timerId = setTimeout(tick, 24);
        }
      } else {
        charIndex += 1;
        setTypedText(current.slice(0, charIndex));
        if (charIndex >= current.length) {
          deleting = true;
          timerId = setTimeout(tick, 1800);
        } else {
          timerId = setTimeout(tick, 42);
        }
      }
    };

    timerId = setTimeout(tick, 1600);
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [effectiveEffects]);

  const handleInstallPack = async (packId) => {
    setStatus('installing');
    setErrorMsg('');
    try {
      await downloadAndInstallPack(packId);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Unknown error');
    }
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('commandatlas:open-palette'));
  };

  const dailyCommand = useMemo(() => {
    if (!dailyCuratedPool || dailyCuratedPool.length === 0) return null;
    const idx = pickDailyIndex(todayKey, dailyCuratedPool.length);
    return dailyCuratedPool[idx];
  }, [dailyCuratedPool, todayKey]);

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'CommandAtlas',
    url: 'https://commandatlas.dev',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://commandatlas.dev/search?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  const totalCommandsCount = Object.values(categoryCounts).reduce((acc, n) => acc + n, 0);

  return (
    <AppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteSchema) }}
      />

      <div className="relative w-full max-w-[1440px] mx-auto pb-8">
        {/* Single subtle radial glow behind Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-full max-w-[820px] h-[340px]"
          style={{ background: 'var(--glow)' }}
        />

        {/* Hero Section */}
        <section
          ref={heroRef}
          data-testid="ca-home-hero"
          className="relative pt-4 pb-8 md:pt-8 md:pb-10 text-center max-w-[780px] mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated border border-border-subtle shadow-[inset_0_1px_0_var(--surface-hi)] mb-5">
            <span className="w-2 h-2 rounded-full bg-accent-primary shrink-0" aria-hidden="true" />
            <span className="text-[12px] font-medium text-text-secondary">
              Offline-first CLI Knowledge Base &middot; {totalCommandsCount || 366} Commands
            </span>
          </div>

          <h1 className="font-heading text-[30px] sm:text-[42px] lg:text-[48px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary mb-4">
            Every terminal command,{' '}
            <span className="text-accent-primary">crisp as a real shell.</span>
          </h1>

          <p className="text-[14px] sm:text-[15px] text-text-secondary leading-relaxed max-w-[580px] mx-auto mb-7">
            Curated flags, internals, security notes, and interactive practice — instant search and
            full documentation offline.
          </p>

          {/* Live-looking Search Trigger Box (opens ⌘K palette) */}
          <div className="max-w-[600px] mx-auto mb-6">
            <button
              type="button"
              onClick={openCommandPalette}
              className="w-full min-h-[50px] flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-recessed border border-border-section hover:border-accent-primary/60 text-left cursor-pointer shadow-[inset_0_1px_0_var(--surface-hi)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <span className="sr-only">Open command search palette</span>
              <span
                aria-hidden="true"
                className="flex items-center gap-2.5 min-w-0 flex-1 font-mono text-[13px] sm:text-[13.5px]"
              >
                <span className="text-accent-primary font-semibold select-none">$</span>
                <span className="text-text-primary truncate">{typedText}</span>
                <span className="inline-block w-[7px] h-[16px] bg-accent-primary/80 shrink-0" />
              </span>
              <span aria-hidden="true" className="inline-flex items-center gap-1.5 shrink-0">
                <Kbd>⌘K</Kbd>
              </span>
            </button>
          </div>

          {/* Primary Actions + Pack Sync Row */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleInstallPack('linux')}
              disabled={status === 'installing'}
              className={`ca-btn-primary min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-md text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                status === 'installing' ? 'opacity-60 cursor-not-allowed' : ''
              }`}
            >
              {status === 'installing' ? 'Installing Linux Pack...' : 'Install Linux Offline Pack'}
            </button>
            <Link
              href="/explain"
              className="inline-flex items-center min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-md bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-text-primary no-underline hover:no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              Deconstruct a One-Liner &rarr;
            </Link>
          </div>

          {status === 'success' && (
            <p role="status" className="mt-3 text-[13px] font-medium text-success">
              ✓ Linux Pack installed to IndexedDB for offline access.
            </p>
          )}
          {status === 'error' && (
            <div className="max-w-[520px] mx-auto mt-3 text-left">
              <EmptyState
                variant="error"
                title="Pack installation failed"
                message={errorMsg}
                actionLabel="Retry Install"
                onAction={() => handleInstallPack('linux')}
                secondaryActionLabel="Open Settings"
                secondaryHref="/settings"
              />
            </div>
          )}
        </section>

        {/* Error Decoder (Paste an Error) */}
        <section aria-label="Error decoder" className="mb-8">
          <ErrorDecoderBox compact />
        </section>

        {/* Review Deck Due Today Strip */}
        <section aria-label="Review deck due today" className="mb-8">
          <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-accent-primary">
                Due today
              </span>
              <span className="text-[13.5px] text-text-primary font-medium">
                {deckSummary.dueCount} flashcard{deckSummary.dueCount === 1 ? '' : 's'} due
              </span>
              <span className="text-[12px] font-mono text-text-muted">
                ({deckSummary.totalCards} in deck)
              </span>
            </div>
            <Link
              href="/review"
              className="text-[12.5px] font-mono font-medium text-accent-primary hover:underline no-underline"
            >
              {deckSummary.dueCount > 0 ? 'Start Review →' : 'Open Review Deck →'}
            </Link>
          </Card>
        </section>

        {/* Career Roadmaps Continue Card */}
        <section aria-label="Continue your roadmap" className="mb-4">
          <ContinueRoadmapCard />
        </section>

        {/* Academy Continue Learning */}
        <section aria-label="Academy continue learning" className="mb-8">
          <ContinueLearningCard streak={atlasSummary.streak} />
        </section>

        {/* Mastery Atlas Compact Card */}
        <section aria-label="Mastery atlas summary" className="mb-8">
          <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-accent-primary">
                Mastery Atlas
              </span>
              <span className="text-[13.5px] text-text-primary font-medium">
                {atlasSummary.streak}d streak · {atlasSummary.unlockedBadges} badges
              </span>
              <span className="text-[12px] font-mono text-text-muted">
                Today&apos;s step: explore the 21-topic constellation
              </span>
            </div>
            <Link
              href="/atlas"
              className="text-[12.5px] font-mono font-medium text-accent-primary hover:underline no-underline"
            >
              Open Atlas &rarr;
            </Link>
          </Card>
        </section>

        {/* Continue Where You Left Off + Recently Viewed (Local Only) */}
        {(recentState.lastVisited || recentState.recent.length > 0) && (
          <section aria-label="Continue and recently viewed" className="mb-8 ca-reveal">
            <Card className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {recentState.lastVisited && (
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted shrink-0">
                    Continue
                  </span>
                  <Chip href={recentState.lastVisited.href} active mono>
                    <span>&rarr;</span>
                    <span className="truncate max-w-[180px]">{recentState.lastVisited.label}</span>
                  </Chip>
                </div>
              )}

              {recentState.recent.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted shrink-0">
                    Recent
                  </span>
                  {recentState.recent.slice(0, 5).map((item) => (
                    <Chip key={item.href} href={item.href} mono>
                      {item.label}
                    </Chip>
                  ))}
                </div>
              )}
            </Card>
          </section>
        )}

        {/* Daily Curated Command */}
        {dailyCommand && (
          <section aria-label="Daily curated command" className="mb-10">
            <Card className="p-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-5 items-center">
              <div className="flex flex-col gap-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">Daily Curated Command</Badge>
                  {todayKey && (
                    <span className="text-[11.5px] font-mono text-text-muted">{todayKey}</span>
                  )}
                  <Badge variant={dailyCommand.difficulty} className="capitalize">
                    {dailyCommand.difficulty}
                  </Badge>
                  {dailyCommand.category && (
                    <Badge className="capitalize">{dailyCommand.category}</Badge>
                  )}
                </div>

                <h2 className="font-mono text-[22px] sm:text-[24px] font-semibold text-text-primary m-0">
                  <span className="text-accent-primary">$ </span>
                  {dailyCommand.name}
                </h2>

                <p className="text-[13.5px] text-text-secondary leading-relaxed max-w-[62ch] m-0">
                  {dailyCommand.summary}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href={`/command/${dailyCommand.slug}`}
                    className="ca-press ca-btn-primary inline-flex items-center min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-sm)] text-[12.5px] font-medium no-underline"
                  >
                    Read Reference &rarr;
                  </Link>
                  <Link
                    href={`/explain?q=${encodeURIComponent(dailyCommand.snippet.split('\n')[0])}`}
                    className="ca-press inline-flex items-center min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover text-[12.5px] font-medium text-text-primary no-underline"
                  >
                    Explain Usage &rarr;
                  </Link>
                </div>
              </div>

              <div className="min-w-0">
                <TerminalBlock
                  title={`${dailyCommand.name} — snippet`}
                  code={dailyCommand.snippet}
                />
              </div>
            </Card>
          </section>
        )}

        {/* Most Used Strip (Boundary 1: Hero/Upper -> Most Used) */}
        {mostUsedCommands.length > 0 && (
          <RiftBoundary
            active={effectiveEffects === 'full' && isDesktopWidth}
            testId="ca-rift-most-used"
          >
            <section aria-label="Most used commands" className="mb-10">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                  Most Used Commands
                </h2>
                <Link
                  href="/search"
                  className="text-[12.5px] font-medium text-accent-primary no-underline hover:no-underline focus-visible:no-underline transition-colors duration-fast hover:text-text-primary"
                >
                  Explore all commands &rarr;
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {mostUsedCommands.map((cmd) => (
                  <Chip key={cmd.slug} href={`/command/${cmd.slug}`} mono>
                    <span className="text-accent-primary">$</span>
                    <span className="text-text-primary">{cmd.name}</span>
                    <span className="text-[11px] font-sans text-text-muted capitalize">
                      {cmd.category}
                    </span>
                  </Chip>
                ))}
              </div>
            </section>
          </RiftBoundary>
        )}

        {/* Bento Grid of Categories (Boundary 2: Most Used -> Bento Grid) */}
        <RiftBoundary active={effectiveEffects === 'full' && isDesktopWidth} testId="ca-rift-bento">
          <section aria-label="Command categories">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-[18px] font-medium text-text-primary tracking-tight">
                Browse Categories
              </h2>
              <Link
                href="/categories"
                className="text-[12.5px] font-medium text-accent-primary no-underline hover:no-underline focus-visible:no-underline transition-colors duration-fast hover:text-text-primary"
              >
                All {staticAllCategories.length} domains &rarr;
              </Link>
            </div>

            {staticAllCategories.length === 0 ? (
              <EmptyState
                title="No categories loaded"
                message="Download an offline pack in Settings to populate your command index."
                actionLabel="Open Settings"
                href="/settings"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {staticAllCategories.map((cat, idx) => (
                  <CategoryTile
                    key={cat.slug}
                    category={cat}
                    count={categoryCounts[cat.slug] || 0}
                    className={idx < 2 ? 'lg:col-span-2' : ''}
                  />
                ))}
              </div>
            )}
          </section>
        </RiftBoundary>
      </div>
    </AppShell>
  );
}

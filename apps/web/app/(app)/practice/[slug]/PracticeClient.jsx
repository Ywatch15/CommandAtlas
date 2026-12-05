'use client';
import { useState, useEffect, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';
import { triggerSync } from '@/lib/db/sync.js';
import SortFilterBar from '@/components/common/SortFilterBar.jsx';
import TopicFilterBar from '@/components/common/TopicFilterBar.jsx';
import QACard from '@/components/common/QACard.jsx';
import ProgressRing from '@/components/ui/ProgressRing.jsx';
import Card from '@/components/ui/Card.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';
import InfiniteFeed from '@/components/ui/InfiniteFeed.jsx';
import { SkeletonCard, useDelayedSkeleton } from '@/components/ui/Skeleton.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import {
  parseBodySections,
  parsePracticeProblems,
  parseAndSanitizeMarkdown,
  extractCodeBlock,
} from '@/lib/markdown.js';
import { useGlobalKeybindings, nextWrappedIndex } from '@/lib/hooks/useGlobalKeybindings.js';

const DIFFICULTY_RANK = { beginner: 1, intermediate: 2, advanced: 3 };

function formatElapsed(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PracticeClient({ currentSlug, staticAllCommands, staticAllCategories }) {
  const [allCommands, setAllCommands] = useState(staticAllCommands);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [solvedProblems, setSolvedProblems] = useState(new Set());
  const [justSolvedSlug, setJustSolvedSlug] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [sortBy, setSortBy] = useState('topic');
  const [selectedDifficulties, setSelectedDifficulties] = useState(new Set());
  const [mobileTab, setMobileTab] = useState('list');
  const [timerActive, setTimerActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const showSkeleton = useDelayedSkeleton(loading && allCommands.length === 0, 150);

  useEffect(() => {
    if (!timerActive) return undefined;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  useEffect(() => {
    let active = true;
    async function loadLocalData() {
      const offline = isClientOffline();
      try {
        const localCmds = await db.commands.toArray();
        const localCats = await db.categories.toArray();
        const progressRecords = await db.progressLocal
          .filter((r) => typeof r.key === 'string' && r.key.startsWith('practice:'))
          .toArray();

        if (!active) return;
        setAllCommands(resolveCatalogItems(staticAllCommands, localCmds, offline));
        setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));

        const solved = new Set(progressRecords.map((r) => r.key.replace('practice:', '')));
        setSolvedProblems(solved);
      } catch {
        if (!active) return;
        if (offline) {
          setAllCommands([]);
          setAllCategories([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadLocalData();
    const unsub = subscribeOnlineStatus(loadLocalData);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sortParam = params.get('sort');
      if (
        sortParam &&
        ['topic', 'name-asc', 'name-desc', 'diff-asc', 'diff-desc'].includes(sortParam)
      ) {
        setSortBy(sortParam);
      }
    }
    return () => {
      active = false;
      unsub();
    };
  }, [staticAllCommands, staticAllCategories]);

  const handleSortChange = (newSort) => {
    setSortBy(newSort);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('sort', newSort);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const toggleDifficultyFilter = (diff) => {
    setSelectedDifficulties((prev) => {
      const next = new Set(prev);
      if (next.has(diff)) next.delete(diff);
      else next.add(diff);
      return next;
    });
  };

  const filteredCommands =
    currentSlug === 'all'
      ? allCommands
      : allCommands.filter(
          (c) => (c.frontmatter?.category || c.category || '').split('/')[0] === currentSlug
        );

  const rawPracticeItems = useMemo(() => {
    const list = [];
    for (const cmd of filteredCommands) {
      const diff = (cmd.frontmatter?.difficulty || 'intermediate').toLowerCase();
      if (selectedDifficulties.size > 0 && !selectedDifficulties.has(diff)) {
        continue;
      }

      const sections = parseBodySections(cmd.body || '');
      const pp = sections['Practice Problems'];
      if (pp && pp.trim() && !pp.includes('Not applicable')) {
        const topic = (cmd.frontmatter?.category || cmd.category || 'other').split('/')[0];
        const parsedProblems = parsePracticeProblems(pp).map((prob) => {
          const solutionCode = prob.solution ? extractCodeBlock(prob.solution) : '';
          const solutionProse = prob.solution
            ? prob.solution.replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/, '').trim()
            : '';
          return {
            problemHtml: parseAndSanitizeMarkdown(prob.problem),
            hintHtml: prob.hint ? parseAndSanitizeMarkdown(prob.hint) : '',
            solutionHtml: prob.solution ? parseAndSanitizeMarkdown(prob.solution) : '',
            solutionCode,
            solutionProseHtml: solutionProse ? parseAndSanitizeMarkdown(solutionProse) : '',
            expectedCommand: prob.expectedCommand || '',
          };
        });

        if (parsedProblems.length > 0) {
          list.push({ cmd, topic, diff, problems: parsedProblems });
        }
      }
    }
    return list;
  }, [filteredCommands, selectedDifficulties]);

  const practiceItems = useMemo(() => {
    return [...rawPracticeItems].sort((a, b) => {
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      if (sortBy === 'name-asc') return nameA.localeCompare(nameB);
      if (sortBy === 'name-desc') return nameB.localeCompare(nameA);
      if (sortBy === 'diff-asc') {
        const diffA = DIFFICULTY_RANK[a.diff] || 2;
        const diffB = DIFFICULTY_RANK[b.diff] || 2;
        return diffA !== diffB ? diffA - diffB : nameA.localeCompare(nameB);
      }
      if (sortBy === 'diff-desc') {
        const diffA = DIFFICULTY_RANK[a.diff] || 2;
        const diffB = DIFFICULTY_RANK[b.diff] || 2;
        return diffA !== diffB ? diffB - diffA : nameA.localeCompare(nameB);
      }
      if (a.topic !== b.topic) return a.topic.localeCompare(b.topic);
      return nameA.localeCompare(nameB);
    });
  }, [rawPracticeItems, sortBy]);

  // Topic mastery counts for progress rings per topic
  const topicProgressList = useMemo(() => {
    const map = new Map();
    for (const item of rawPracticeItems) {
      if (!map.has(item.topic)) map.set(item.topic, { topic: item.topic, total: 0, solved: 0 });
      const rec = map.get(item.topic);
      rec.total += 1;
      if (solvedProblems.has(item.cmd.slug)) rec.solved += 1;
    }
    return Array.from(map.values()).sort((a, b) => a.topic.localeCompare(b.topic));
  }, [rawPracticeItems, solvedProblems]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cmdParam = new URLSearchParams(window.location.search).get('cmd');
      if (cmdParam) {
        const matchIdx = practiceItems.findIndex((item) => item.cmd.slug === cmdParam);
        if (matchIdx >= 0) {
          setSelectedIndex(matchIdx);
          setMobileTab('detail');
          return;
        }
      }
    }
    setSelectedIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlug, sortBy, selectedDifficulties.size]);

  useGlobalKeybindings({
    isEnabled: practiceItems.length > 0,
    onNavNext: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, 1, practiceItems.length));
    },
    onNavPrev: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, -1, practiceItems.length));
    },
  });

  useEffect(() => {
    const activeEl = document.querySelector(`[data-practice-index="${selectedIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const activeItem = practiceItems[selectedIndex] || null;

  const toggleSolved = async (cmdSlug) => {
    const next = new Set(solvedProblems);
    const key = `practice:${cmdSlug}`;

    if (next.has(cmdSlug)) {
      next.delete(cmdSlug);
      setJustSolvedSlug(null);
      try {
        await db.progressLocal.delete(key);
      } catch {
        /* fallback */
      }
    } else {
      next.add(cmdSlug);
      setJustSolvedSlug(cmdSlug);
      setTimeout(() => setJustSolvedSlug((curr) => (curr === cmdSlug ? null : curr)), 900);
      showToast({
        title: `Solved ${cmdSlug}`,
        description: timerActive
          ? `Elapsed session time: ${formatElapsed(elapsedSeconds)}`
          : 'Progress saved offline',
        variant: 'success',
      });
      try {
        await db.progressLocal.put({
          key,
          pathSlug: 'practice',
          stepIndex: cmdSlug,
          completedAt: new Date().toISOString(),
          pendingSync: true,
        });
      } catch {
        /* fallback */
      }
    }

    setSolvedProblems(next);
    triggerSync();
  };

  const categorySlugs = ['all', ...(allCategories || []).map((c) => c.slug)];
  const totalCount = practiceItems.length;
  const solvedCount = practiceItems.filter((item) => solvedProblems.has(item.cmd.slug)).length;
  const solvedPct = totalCount > 0 ? solvedCount / totalCount : 0;

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Interactive Environment
            </span>
            <h1 className="font-display text-[24px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Terminal Practice Lab
            </h1>
            <p className="hidden sm:block text-[14px] text-text-secondary m-0">
              Hands-on scenario challenges with Hint &rarr; Solution ladder and local progress
              rings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Optional Session Timer */}
            <Card className="px-3 py-2 flex items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Timer
              </span>
              <span className="font-mono text-[13.5px] font-medium text-text-primary min-w-[46px]">
                {formatElapsed(elapsedSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setTimerActive((v) => !v)}
                className="ca-press px-2.5 py-1 min-h-[32px] rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-border-section text-[12px] font-medium text-accent-primary cursor-pointer"
              >
                {timerActive ? 'Pause' : 'Start'}
              </button>
              {elapsedSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTimerActive(false);
                    setElapsedSeconds(0);
                  }}
                  className="ca-press px-2 py-1 min-h-[32px] rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] text-text-muted hover:text-text-primary cursor-pointer"
                >
                  Reset
                </button>
              )}
            </Card>

            {/* Overall Solved Ring */}
            <Card className="px-4 py-2 flex items-center gap-3">
              <ProgressRing
                value={solvedCount}
                max={totalCount || 1}
                size={40}
                strokeWidth={3.5}
                label={`${solvedCount} / ${totalCount} solved`}
              />
              <div className="w-16 h-1.5 rounded-full bg-recessed overflow-hidden hidden sm:block">
                <div
                  className="ca-progress-fill h-full w-full bg-accent-primary"
                  style={{ transform: `scaleX(${solvedPct})` }}
                />
              </div>
            </Card>
          </div>
        </div>

        {/* Progress Ring Per Topic */}
        {topicProgressList.length > 1 && (
          <div
            tabIndex={0}
            role="region"
            aria-label="Topic progress summary"
            className="flex items-center gap-3 overflow-x-auto pb-2 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-[var(--radius-sm)]"
          >
            {topicProgressList.map((tp) => (
              <Card key={tp.topic} className="px-3 py-2 shrink-0 flex items-center gap-2.5">
                <ProgressRing value={tp.solved} max={tp.total} size={30} strokeWidth={3} />
                <div className="flex flex-col leading-tight">
                  <span className="text-[12px] font-medium text-text-primary capitalize">
                    {tp.topic}
                  </span>
                  <span className="text-[11px] font-mono text-text-muted">
                    {tp.solved}/{tp.total}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Shared Topic Filter Strip */}
        <TopicFilterBar
          label="Category Filter:"
          items={categorySlugs.map((slug) => ({
            key: slug,
            label: slug,
            iconSlug: slug === 'all' ? null : slug,
            href: `/practice/${slug}`,
            active: slug === currentSlug,
          }))}
        />

        {/* Shared Global Filter/Sort Bar */}
        <SortFilterBar
          sortBy={sortBy}
          onSortChange={handleSortChange}
          selectedDifficulties={selectedDifficulties}
          onToggleDifficulty={toggleDifficultyFilter}
          collapsibleMobile
        />

        {showSkeleton ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : practiceItems.length === 0 ? (
          <EmptyState
            title="No practice problems found"
            message="No coding or CLI practice problems matched this topic and difficulty selection."
            actionLabel={
              selectedDifficulties.size > 0
                ? 'Reset Difficulty Filters'
                : currentSlug !== 'all'
                  ? 'Show All Topics'
                  : 'Browse Categories'
            }
            onAction={
              selectedDifficulties.size > 0 ? () => setSelectedDifficulties(new Set()) : undefined
            }
            href={
              selectedDifficulties.size > 0
                ? undefined
                : currentSlug !== 'all'
                  ? '/practice/all'
                  : '/categories'
            }
          />
        ) : (
          <div>
            {/* Mobile View Toggle Bar: below 768px only */}
            <div className="flex md:hidden gap-2 mb-3">
              <button
                type="button"
                className={`ca-press flex-1 px-3 py-2.5 min-h-[44px] rounded-[var(--radius-sm)] border text-[13px] font-medium cursor-pointer ${
                  mobileTab === 'list'
                    ? 'bg-accent-bg text-accent-primary border-accent-primary font-semibold'
                    : 'bg-elevated text-text-muted border-border-subtle'
                }`}
                onClick={() => setMobileTab('list')}
              >
                Problem List ({practiceItems.length})
              </button>
              <button
                type="button"
                className={`ca-press flex-1 px-3 py-2.5 min-h-[44px] rounded-[var(--radius-sm)] border text-[13px] font-medium cursor-pointer ${
                  mobileTab === 'detail'
                    ? 'bg-accent-bg text-accent-primary border-accent-primary font-semibold'
                    : 'bg-elevated text-text-muted border-border-subtle'
                }`}
                onClick={() => setMobileTab('detail')}
              >
                Problem Details
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[minmax(260px,320px)_minmax(0,1fr)] gap-5 items-start">
              {/* Left Rail */}
              <div
                className={`ca-card p-3.5 md:max-h-[calc(100vh-180px)] md:overflow-y-auto md:sticky md:top-[76px] ${
                  mobileTab === 'detail' ? 'hidden md:block' : 'block'
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted pb-2 mb-2 border-b border-border-subtle">
                  Problem Set ({practiceItems.length})
                </div>
                <InfiniteFeed
                  items={practiceItems}
                  getKey={(item) => item.cmd.slug}
                  storageKey={`practice:${currentSlug}`}
                  className="flex flex-col gap-1"
                  renderItem={(item, idx) => {
                    const isSelected = idx === selectedIndex;
                    const isDone = solvedProblems.has(item.cmd.slug);
                    const name = item.cmd.frontmatter?.name || item.cmd.slug;
                    return (
                      <button
                        key={item.cmd.slug}
                        type="button"
                        data-practice-index={idx}
                        className={`group ca-press flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius-sm)] border text-left w-full min-h-[44px] min-w-0 cursor-pointer transition-colors duration-fast ${
                          isSelected
                            ? 'bg-accent-bg text-text-primary border-accent-primary font-semibold'
                            : 'bg-transparent text-text-secondary border-transparent hover:bg-hover hover:text-text-primary'
                        }`}
                        title={name}
                        onClick={() => {
                          setSelectedIndex(idx);
                          setMobileTab('detail');
                          if (typeof window !== 'undefined' && window.innerWidth <= 768) {
                            const reduce = window.matchMedia(
                              '(prefers-reduced-motion: reduce)'
                            ).matches;
                            requestAnimationFrame(() => {
                              document.querySelector('.problem-main-view')?.scrollIntoView({
                                behavior: reduce ? 'auto' : 'smooth',
                                block: 'start',
                              });
                            });
                          }
                        }}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 border ${
                            isDone
                              ? 'bg-success text-accent-foreground border-success'
                              : isSelected
                                ? 'bg-recessed text-accent-primary border-accent-primary'
                                : 'bg-recessed text-text-muted border-border-subtle'
                          }`}
                        >
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <CommandIcon
                          slug={item.cmd.slug}
                          category={item.topic}
                          size={14}
                          active={isSelected}
                        />
                        <span className="font-mono text-[13px] leading-snug break-words flex-1 min-w-0">
                          {name}
                        </span>
                      </button>
                    );
                  }}
                />
              </div>

              {/* Main Focused Problem Area */}
              {activeItem && (
                <div
                  className={`problem-main-view min-w-0 w-full ${
                    mobileTab === 'list' ? 'hidden md:block' : 'block'
                  }`}
                >
                  <QACard
                    mode="practice"
                    title={activeItem.cmd.frontmatter?.name || activeItem.cmd.slug}
                    commandSlug={activeItem.cmd.slug}
                    topic={activeItem.topic}
                    difficulty={activeItem.cmd.frontmatter?.difficulty || 'intermediate'}
                    problems={activeItem.problems}
                    isSolved={solvedProblems.has(activeItem.cmd.slug)}
                    justSolved={justSolvedSlug === activeItem.cmd.slug}
                    onToggleSolved={() => toggleSolved(activeItem.cmd.slug)}
                    onBackToList={() => setMobileTab('list')}
                    selectedIndex={selectedIndex}
                    totalCount={practiceItems.length}
                    onPrev={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
                    onNext={() =>
                      setSelectedIndex((prev) => Math.min(practiceItems.length - 1, prev + 1))
                    }
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

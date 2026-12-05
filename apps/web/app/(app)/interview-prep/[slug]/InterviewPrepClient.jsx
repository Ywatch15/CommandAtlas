'use client';
import { useState, useEffect, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';
import SortFilterBar from '@/components/common/SortFilterBar.jsx';
import TopicFilterBar from '@/components/common/TopicFilterBar.jsx';
import QACard from '@/components/common/QACard.jsx';
import ProgressRing from '@/components/ui/ProgressRing.jsx';
import Card from '@/components/ui/Card.jsx';
import InfiniteFeed from '@/components/ui/InfiniteFeed.jsx';
import { SkeletonCard, useDelayedSkeleton } from '@/components/ui/Skeleton.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { parseBodySections, parseInterviewQuestions } from '@/lib/markdown.js';

const DIFFICULTY_RANK = { beginner: 1, intermediate: 2, advanced: 3 };

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor((((Math.sin(i * 9301 + 49297) % 1) + 1) % 1) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function InterviewPrepClient({
  currentSlug,
  staticAllCommands,
  staticAllCategories,
}) {
  const [allCommands, setAllCommands] = useState(staticAllCommands);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [openItems, setOpenItems] = useState(new Set());
  const [revealedQuestions, setRevealedQuestions] = useState(() => new Set());
  const [questionConfidence, setQuestionConfidence] = useState(() => new Map());
  const [sortBy, setSortBy] = useState('topic');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [selectedDifficulties, setSelectedDifficulties] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const showSkeleton = useDelayedSkeleton(loading && allCommands.length === 0, 150);

  useEffect(() => {
    let active = true;
    async function loadLocal() {
      const offline = isClientOffline();
      try {
        const [localCmds, localCats, iqRecords] = await Promise.all([
          db.commands.toArray(),
          db.categories.toArray(),
          db.progressLocal
            .filter((r) => typeof r.key === 'string' && r.key.startsWith('iq:'))
            .toArray(),
        ]);
        if (!active) return;
        setAllCommands(resolveCatalogItems(staticAllCommands, localCmds, offline));
        setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));

        const confMap = new Map();
        for (const rec of iqRecords) {
          const id = rec.key.slice(3); // cmdSlug:idx
          const status = rec.status === 'review-again' ? 'review-again' : 'got-it';
          confMap.set(id, status);
        }
        setQuestionConfidence(confMap);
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
    loadLocal();
    const unsub = subscribeOnlineStatus(loadLocal);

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
    setIsShuffled(false);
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

  const handleMarkConfidence = async (cmdSlug, qIdx, status) => {
    const id = `${cmdSlug}:${qIdx}`;
    const key = `iq:${id}`;
    setQuestionConfidence((prev) => {
      const next = new Map(prev);
      next.set(id, status);
      return next;
    });

    try {
      await db.progressLocal.put({
        key,
        pathSlug: 'interview',
        stepIndex: id,
        status,
        completedAt: new Date().toISOString(),
        pendingSync: false,
      });
    } catch {
      /* local IndexedDB optional */
    }
  };

  const filteredCommands =
    currentSlug === 'all'
      ? allCommands
      : allCommands.filter(
          (c) => (c.frontmatter?.category || c.category || '').split('/')[0] === currentSlug
        );

  const allMatchingItems = useMemo(() => {
    const list = [];
    for (const cmd of filteredCommands) {
      const diff = (cmd.frontmatter?.difficulty || 'intermediate').toLowerCase();
      if (selectedDifficulties.size > 0 && !selectedDifficulties.has(diff)) {
        continue;
      }
      const sections = parseBodySections(cmd.body || '');
      const iq = sections['Interview Questions'];
      if (iq && iq.trim() && !iq.includes('Not applicable')) {
        const catKey = (cmd.frontmatter?.category || cmd.category || 'other').split('/')[0];
        const pairs = parseInterviewQuestions(iq);
        if (pairs.length > 0) {
          list.push({ cmd, pairs, catKey, diff });
        }
      }
    }
    return list;
  }, [filteredCommands, selectedDifficulties]);

  const isGroupedByTopic = sortBy === 'topic' && !isShuffled;

  const grouped = useMemo(() => {
    const map = {};
    for (const item of allMatchingItems) {
      if (!map[item.catKey]) map[item.catKey] = [];
      map[item.catKey].push(item);
    }
    for (const catKey of Object.keys(map)) {
      map[catKey].sort((a, b) => {
        const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
        const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }
    return map;
  }, [allMatchingItems]);

  const sortedFlatItems = useMemo(() => {
    if (isShuffled) {
      const base = shuffleArray(allMatchingItems);
      if (shuffleSeed % 2 === 1) base.reverse();
      return base;
    }
    return [...allMatchingItems].sort((a, b) => {
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      if (sortBy === 'name-asc') return nameA.localeCompare(nameB);
      if (sortBy === 'name-desc') return nameB.localeCompare(nameA);
      if (sortBy === 'diff-asc') {
        const dA = DIFFICULTY_RANK[a.diff] || 2;
        const dB = DIFFICULTY_RANK[b.diff] || 2;
        return dA !== dB ? dA - dB : nameA.localeCompare(nameB);
      }
      if (sortBy === 'diff-desc') {
        const dA = DIFFICULTY_RANK[a.diff] || 2;
        const dB = DIFFICULTY_RANK[b.diff] || 2;
        return dA !== dB ? dB - dA : nameA.localeCompare(nameB);
      }
      return 0;
    });
  }, [allMatchingItems, sortBy, isShuffled, shuffleSeed]);

  const singleMatchingSlug = allMatchingItems.length === 1 ? allMatchingItems[0].cmd.slug : null;

  useEffect(() => {
    if (singleMatchingSlug) {
      setOpenItems(new Set([singleMatchingSlug]));
    }
  }, [singleMatchingSlug]);

  const toggleItem = (slug) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const expandAllGlobal = () => {
    setOpenItems(new Set(allMatchingItems.map(({ cmd }) => cmd.slug)));
  };

  const collapseAllGlobal = () => {
    setOpenItems(new Set());
  };

  const categorySlugs = ['all', ...(allCategories || []).map((c) => c.slug)];

  const toggleRevealQuestion = (cmdSlug, qIdx) => {
    const key = `${cmdSlug}:${qIdx}`;
    setRevealedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const totalQuestionsCount = allMatchingItems.reduce((sum, item) => sum + item.pairs.length, 0);
  const masteredCount = allMatchingItems.reduce(
    (sum, item) =>
      sum +
      item.pairs.filter((_, idx) => questionConfidence.get(`${item.cmd.slug}:${idx}`) === 'got-it')
        .length,
    0
  );
  const sessionPct = totalQuestionsCount > 0 ? masteredCount / totalQuestionsCount : 0;

  const renderCard = ({ cmd, pairs }) => (
    <QACard
      key={cmd.slug}
      mode="interview"
      title={cmd.frontmatter?.name || cmd.name || cmd.slug}
      commandSlug={cmd.slug}
      topic={cmd.frontmatter?.category || cmd.category || ''}
      difficulty={cmd.frontmatter?.difficulty || 'intermediate'}
      isOpen={openItems.has(cmd.slug)}
      onToggle={() => toggleItem(cmd.slug)}
      qaPairs={pairs}
      revealedQuestions={revealedQuestions}
      onToggleRevealQuestion={toggleRevealQuestion}
      questionConfidence={questionConfidence}
      onMarkConfidence={handleMarkConfidence}
    />
  );

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-4 md:mb-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Technical Assessment &amp; Preparation
            </span>
            <h1 className="font-display text-[24px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 sm:mb-2 tracking-tight">
              Terminal &amp; System Interview Prep
            </h1>
            <p className="hidden sm:block text-[14px] text-text-secondary leading-relaxed max-w-[680px]">
              Flashcard-style interview questions, Got it / Review again mastery tracking, and topic
              mastery rings stored locally offline.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setIsShuffled(true);
                setShuffleSeed((s) => s + 1);
              }}
              className={`ca-press min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-sm)] border text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                isShuffled
                  ? 'bg-accent-bg border-accent-primary text-accent-primary'
                  : 'bg-elevated border-border-subtle text-text-primary hover:bg-hover hover:border-border-section'
              }`}
            >
              ⇄ {isShuffled ? 'Reshuffle' : 'Shuffle'}
            </button>
            {isShuffled && (
              <button
                type="button"
                onClick={() => setIsShuffled(false)}
                className="ca-press min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12.5px] text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Reset order
              </button>
            )}
            <div className="ca-card px-4 py-2.5 shrink-0 flex items-center gap-3">
              <ProgressRing
                value={masteredCount}
                max={totalQuestionsCount || 1}
                size={42}
                label={`${masteredCount} / ${totalQuestionsCount} mastered`}
              />
            </div>
          </div>
        </div>

        {/* Session Mastery Progress Bar */}
        {totalQuestionsCount > 0 && (
          <Card className="px-4 py-3 mb-5">
            <div className="flex items-center justify-between gap-2 text-[12px] text-text-muted mb-1.5">
              <span>Session Flashcard Mastery</span>
              <span className="font-mono text-text-primary">
                {Math.round(sessionPct * 100)}% ({masteredCount} / {totalQuestionsCount})
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Session flashcard mastery"
              aria-valuenow={Math.round(sessionPct * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 rounded-full bg-recessed border border-border-subtle overflow-hidden"
            >
              <div
                className="ca-progress-fill h-full w-full bg-accent-primary"
                style={{ transform: `scaleX(${sessionPct})` }}
              />
            </div>
          </Card>
        )}

        {/* Shared Topic Filter Strip */}
        <TopicFilterBar
          label="Filter Topic:"
          items={categorySlugs.map((slug) => ({
            key: slug,
            label: slug,
            iconSlug: slug === 'all' ? null : slug,
            href: `/interview-prep/${slug}`,
            active: slug === currentSlug,
          }))}
        />

        {/* Global Filter/Sort Bar */}
        <SortFilterBar
          sortBy={sortBy}
          onSortChange={handleSortChange}
          selectedDifficulties={selectedDifficulties}
          onToggleDifficulty={toggleDifficultyFilter}
          onExpandAll={expandAllGlobal}
          onCollapseAll={collapseAllGlobal}
          collapsibleMobile
        />

        {/* Content Grouped by Topic (with per-topic Mastery Rings) or Flat/Shuffled List */}
        {showSkeleton ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : allMatchingItems.length === 0 ? (
          <EmptyState
            title="No interview questions found"
            message="Try clearing active difficulty filters or switching to all interview topics."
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
                  ? '/interview-prep/all'
                  : '/categories'
            }
          />
        ) : isGroupedByTopic ? (
          Object.entries(grouped).map(([topic, items]) => {
            const topicTotal = items.reduce((sum, it) => sum + it.pairs.length, 0);
            const topicMastered = items.reduce(
              (sum, it) =>
                sum +
                it.pairs.filter(
                  (_, idx) => questionConfidence.get(`${it.cmd.slug}:${idx}`) === 'got-it'
                ).length,
              0
            );
            return (
              <div key={topic} className="mb-10">
                <div className="flex items-center justify-between gap-3 mb-3.5 pb-2 border-b border-border-section">
                  <h2 className="font-display text-[18px] font-semibold text-accent-primary capitalize m-0">
                    {topic}
                  </h2>
                  <ProgressRing
                    value={topicMastered}
                    max={topicTotal || 1}
                    size={32}
                    strokeWidth={3.5}
                    label={`${topicMastered}/${topicTotal}`}
                  />
                </div>
                <InfiniteFeed
                  items={items}
                  getKey={(item) => item.cmd.slug}
                  storageKey={`iq:${currentSlug}:${topic}`}
                  className="flex flex-col gap-3"
                  renderItem={(item) => renderCard(item)}
                />
              </div>
            );
          })
        ) : (
          <InfiniteFeed
            items={sortedFlatItems}
            getKey={(item) => item.cmd.slug}
            storageKey={`iq:${currentSlug}:flat`}
            className="flex flex-col gap-3 mb-10"
            renderItem={(item) => renderCard(item)}
          />
        )}
      </div>
    </AppShell>
  );
}

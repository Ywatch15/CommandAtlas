'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { db } from '@/lib/db/index.js';
import {
  REVIEW_DECK_EVENT,
  addTopicCardsToDeck,
  getAllDeckCards,
  getNewCardsUsedToday,
  reviewDeckCard,
  toggleSuspendDeckCard,
} from '@/lib/db/reviewDeck.js';
import { REVIEW_GRADES, getDueCards, toLocalDateKey } from '@commandatlas/shared/sm2.js';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  resolveEffectiveEffects,
} from '@/lib/displayPrefs.js';
import { computeActivityStats } from '@/lib/activityStats.js';
import { parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const LEVEL_CLASSES = [
  'bg-recessed border-border-subtle',
  'bg-accent-primary/25 border-accent-primary/40',
  'bg-accent-primary/45 border-accent-primary/60',
  'bg-accent-primary/70 border-accent-primary/80',
  'bg-accent-primary border-accent-primary',
];

export default function ReviewDeckClient({ catalogCards = [], categories = [] }) {
  const [deckCards, setDeckCards] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [newLimit, setNewLimit] = useState(DEFAULT_DISPLAY_PREFS.reviewNewLimit);
  const [instantFlip, setInstantFlip] = useState(false);
  const [newUsedToday, setNewUsedToday] = useState(0);
  const [activityStats, setActivityStats] = useState(() => computeActivityStats({}));
  const [loading, setLoading] = useState(true);

  const [sessionQueue, setSessionQueue] = useState([]);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [gradeStats, setGradeStats] = useState({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [sessionDone, setSessionDone] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const hydrate = useCallback(async () => {
    try {
      const [cards, used, prefs, logs] = await Promise.all([
        getAllDeckCards(),
        getNewCardsUsedToday(),
        loadDisplayPrefs(),
        db.progressLocal
          .filter((r) => typeof r.key === 'string' && r.key.startsWith('rd-log:'))
          .toArray(),
      ]);
      setDeckCards(cards);
      setNewUsedToday(used);
      setNewLimit(prefs.reviewNewLimit || 20);
      setInstantFlip(resolveEffectiveEffects(prefs) !== 'full');

      const dayCounts = {};
      for (const row of logs) {
        const key = toLocalDateKey(row.completedAt);
        if (key) dayCounts[key] = (dayCounts[key] || 0) + 1;
      }
      setActivityStats(computeActivityStats(dayCounts));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
    const onDeck = () => hydrate();
    const onPrefs = (e) => {
      if (e.detail) {
        setNewLimit(e.detail.reviewNewLimit || 20);
        setInstantFlip(resolveEffectiveEffects(e.detail) !== 'full');
      }
    };
    window.addEventListener(REVIEW_DECK_EVENT, onDeck);
    window.addEventListener(DISPLAY_PREFS_EVENT, onPrefs);
    return () => {
      window.removeEventListener(REVIEW_DECK_EVENT, onDeck);
      window.removeEventListener(DISPLAY_PREFS_EVENT, onPrefs);
    };
  }, [hydrate]);

  const dueCards = useMemo(
    () =>
      getDueCards(deckCards, {
        todayKey: toLocalDateKey(),
        deck: selectedTopic,
        newLimit,
        newUsedToday,
      }),
    [deckCards, selectedTopic, newLimit, newUsedToday]
  );

  // Initialize or refresh session queue when dueCards load initially
  useEffect(() => {
    if (!loading && sessionTotal === 0 && !sessionDone && dueCards.length > 0) {
      setSessionQueue(dueCards);
      setSessionTotal(dueCards.length);
    }
  }, [loading, dueCards, sessionTotal, sessionDone]);

  const startSessionForTopic = (topic) => {
    setSelectedTopic(topic);
    const nextDue = getDueCards(deckCards, {
      todayKey: toLocalDateKey(),
      deck: topic,
      newLimit,
      newUsedToday,
    });
    setSessionQueue(nextDue);
    setSessionTotal(nextDue.length);
    setReviewedCount(0);
    setGradeStats({ 1: 0, 2: 0, 3: 0, 4: 0 });
    setIsFlipped(false);
    setSessionDone(false);
    setStatusNote('');
  };

  const handleAddAllTopic = async () => {
    const matching =
      selectedTopic === 'all' ? catalogCards : catalogCards.filter((c) => c.deck === selectedTopic);
    const added = await addTopicCardsToDeck(matching);
    const updatedCards = await getAllDeckCards();
    setDeckCards(updatedCards);
    const nextDue = getDueCards(updatedCards, {
      todayKey: toLocalDateKey(),
      deck: selectedTopic,
      newLimit,
      newUsedToday,
    });
    setSessionQueue(nextDue);
    setSessionTotal(nextDue.length);
    setReviewedCount(0);
    setIsFlipped(false);
    setSessionDone(false);
    setStatusNote(
      added > 0
        ? `Added ${added} card(s) to your Review Deck.`
        : 'All cards for this topic are already in your deck.'
    );
  };

  const currentCard = sessionQueue[0] || null;

  const handleGrade = useCallback(
    async (grade) => {
      if (!currentCard || !isFlipped) return;
      const updated = await reviewDeckCard(currentCard.id, grade);
      setGradeStats((prev) => ({ ...prev, [grade]: (prev[grade] || 0) + 1 }));

      const remaining = sessionQueue.slice(1);
      if (grade === REVIEW_GRADES.AGAIN && updated) {
        remaining.push(updated);
      } else {
        setReviewedCount((c) => c + 1);
      }

      setIsFlipped(false);
      if (remaining.length === 0) {
        setSessionQueue([]);
        setSessionDone(true);
      } else {
        setSessionQueue(remaining);
      }
    },
    [currentCard, isFlipped, sessionQueue]
  );

  const handleSuspend = async () => {
    if (!currentCard) return;
    await toggleSuspendDeckCard(currentCard.id);
    const remaining = sessionQueue.slice(1);
    setIsFlipped(false);
    if (remaining.length === 0) {
      setSessionQueue([]);
      setSessionDone(true);
    } else {
      setSessionQueue(remaining);
    }
    setStatusNote(`Suspended card "${currentCard.id}".`);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!currentCard) return;

      if (
        e.code === 'Space' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp'
      ) {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleGrade(Number(e.key));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, isFlipped, handleGrade]);

  const progressPct = sessionTotal > 0 ? Math.min(1, reviewedCount / sessionTotal) : 0;
  const topicOptions = useMemo(
    () => [
      { slug: 'all', name: 'All Topics' },
      ...categories.map((c) => ({ slug: c.slug, name: c.name || c.slug })),
    ],
    [categories]
  );

  return (
    <AppShell>
      <div className="w-full max-w-[920px] mx-auto pb-10">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Offline Spaced Repetition (SM-2)
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Review Deck
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              {dueCards.length} due today · {deckCards.filter((c) => !c.suspended).length} active
              cards · {activityStats.currentStreak}d streak
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="ca-review-topic" className="sr-only">
              Filter review topic
            </label>
            <select
              id="ca-review-topic"
              value={selectedTopic}
              onChange={(e) => startSessionForTopic(e.target.value)}
              className="min-h-[38px] rounded-[var(--radius-sm)] border border-border-section bg-recessed px-3 py-1.5 text-[13px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              {topicOptions.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleAddAllTopic}
              className="ca-press min-h-[38px] px-3 py-1.5 rounded-[var(--radius-sm)] border border-accent-primary/40 bg-accent-primary/10 text-[13px] font-medium text-accent-primary hover:bg-accent-primary/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              + Add all of this topic
            </button>
          </div>
        </header>

        {statusNote && (
          <p className="text-[13px] font-mono text-accent-primary mb-4" role="status">
            {statusNote}
          </p>
        )}

        {/* Session Progress */}
        {sessionTotal > 0 && (
          <Card className="p-4 mb-5">
            <div className="flex items-center justify-between text-[12px] text-text-muted mb-1.5">
              <span>Session Progress</span>
              <span className="font-mono text-text-primary">
                {reviewedCount} / {sessionTotal}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Review session progress"
              aria-valuenow={Math.round(progressPct * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 rounded-full bg-recessed border border-border-subtle overflow-hidden"
            >
              <div
                className="ca-progress-fill h-full w-full bg-accent-primary"
                style={{ transform: `scaleX(${progressPct})` }}
              />
            </div>
          </Card>
        )}

        {/* Active Card / Summary / Empty */}
        {loading ? (
          <Card className="p-6 text-[14px] text-text-muted">Loading review deck...</Card>
        ) : sessionDone ? (
          <Card className="p-6 mb-6" data-testid="ca-review-summary">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0 mb-2">
              Session Complete
            </h2>
            <p className="text-[14px] text-text-secondary mb-4">
              Reviewed {reviewedCount} card(s) in this session.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] uppercase text-text-muted">Again (1)</div>
                <div className="font-mono text-[18px] text-text-primary">{gradeStats[1]}</div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] uppercase text-text-muted">Hard (2)</div>
                <div className="font-mono text-[18px] text-text-primary">{gradeStats[2]}</div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] uppercase text-text-muted">Good (3)</div>
                <div className="font-mono text-[18px] text-accent-primary">{gradeStats[3]}</div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] uppercase text-text-muted">Easy (4)</div>
                <div className="font-mono text-[18px] text-text-primary">{gradeStats[4]}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => startSessionForTopic(selectedTopic)}
                className="px-4 py-2 rounded-[var(--radius-sm)] bg-accent-primary text-black font-semibold text-[13px] cursor-pointer"
              >
                Check Due Cards
              </button>
              <Link
                href="/interview-prep/all"
                className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-section text-[13px] text-text-primary no-underline"
              >
                Browse Interview Q&amp;A
              </Link>
            </div>
          </Card>
        ) : !currentCard ? (
          <div className="mb-6">
            <EmptyState
              title={deckCards.length === 0 ? 'Your Review Deck is Empty' : 'All Caught Up Today'}
              message={
                deckCards.length === 0
                  ? 'Add questions from Interview Prep or click "Add all of this topic" above to start spaced repetition.'
                  : 'No more cards due today for this topic. Come back tomorrow or add another topic.'
              }
              actionLabel="Browse Interview Q&A"
              href="/interview-prep/all"
            />
          </div>
        ) : (
          <Card className="p-6 mb-6" data-testid="ca-review-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="neutral">{currentCard.deck}</Badge>
                <Badge variant="beginner">{currentCard.sourceType}</Badge>
                <span className="text-[12px] font-mono text-text-muted">
                  box {currentCard.box} · interval {currentCard.interval}d
                </span>
              </div>
              <button
                type="button"
                onClick={handleSuspend}
                className="px-2.5 py-1 rounded-[var(--radius-sm)] border border-border-subtle text-[12px] font-mono text-text-muted hover:text-text-primary bg-transparent cursor-pointer"
              >
                Suspend card
              </button>
            </div>

            <div
              className={
                instantFlip
                  ? 'min-h-[140px] flex flex-col justify-center'
                  : 'min-h-[140px] flex flex-col justify-center transition-opacity duration-150'
              }
            >
              <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted mb-2">
                Question
              </div>
              <div
                className="text-[17px] font-medium text-text-primary markdown-body mb-4"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(currentCard.front),
                }}
              />

              {isFlipped && (
                <div
                  className="pt-4 border-t border-border-subtle"
                  data-testid="ca-review-card-back"
                >
                  <div className="text-[11px] font-mono uppercase tracking-wider text-accent-primary mb-2">
                    Answer
                  </div>
                  <div
                    className="text-[14px] text-text-secondary markdown-body"
                    dangerouslySetInnerHTML={{
                      __html: parseAndSanitizeMarkdown(currentCard.back),
                    }}
                  />
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
              {!isFlipped ? (
                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="ca-press px-4 py-2 rounded-[var(--radius-sm)] bg-accent-primary text-black font-semibold text-[13px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                  Reveal Answer (Space)
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGrade(REVIEW_GRADES.AGAIN)}
                    className="ca-press px-3.5 py-2 rounded-[var(--radius-sm)] border border-danger/40 bg-danger/10 text-danger text-[13px] font-medium cursor-pointer"
                  >
                    1 · Again
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(REVIEW_GRADES.HARD)}
                    className="ca-press px-3.5 py-2 rounded-[var(--radius-sm)] border border-border-section bg-recessed text-text-primary text-[13px] font-medium cursor-pointer"
                  >
                    2 · Hard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(REVIEW_GRADES.GOOD)}
                    className="ca-press px-3.5 py-2 rounded-[var(--radius-sm)] border border-accent-primary/50 bg-accent-primary/15 text-accent-primary text-[13px] font-semibold cursor-pointer"
                  >
                    3 · Good
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(REVIEW_GRADES.EASY)}
                    className="ca-press px-3.5 py-2 rounded-[var(--radius-sm)] border border-success/40 bg-success/10 text-success text-[13px] font-medium cursor-pointer"
                  >
                    4 · Easy
                  </button>
                </div>
              )}
              <span className="text-[11px] font-mono text-text-muted">
                Keys: Space/Arrows flip · 1–4 grade
              </span>
            </div>
          </Card>
        )}

        {/* Streak + 12-Week Activity Heatmap */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-text-muted m-0">
              12-Week Review Activity ({activityStats.currentStreak}d streak ·{' '}
              {activityStats.longestStreak}d best)
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
              <span>Less</span>
              {LEVEL_CLASSES.map((cls, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`inline-block w-3 h-3 rounded-[3px] border ${cls}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
          <div className="overflow-x-auto pb-1">
            <div
              role="img"
              aria-label={`12-week review activity heatmap: ${activityStats.totalEvents} reviews across ${activityStats.totalActiveDays} active days`}
              className="inline-grid grid-flow-col gap-1.5"
            >
              {activityStats.weeks.map((week, wIdx) => (
                <div key={wIdx} aria-hidden="true" className="grid grid-rows-7 gap-1.5">
                  {week.map((cell) => (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.count} review(s)`}
                      className={`w-3.5 h-3.5 rounded-[3px] border ${LEVEL_CLASSES[cell.level] || LEVEL_CLASSES[0]}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

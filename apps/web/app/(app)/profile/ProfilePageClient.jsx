'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { getCurrentUser, clearAuthSession } from '@/lib/auth.js';
import { getSyncStatus, subscribeSyncStatus, triggerSync, SyncStatus } from '@/lib/db/sync.js';
import { db } from '@/lib/db/index.js';
import { computeActivityStats, toLocalDateKey } from '@/lib/activityStats.js';
import { getDueDeckSummary } from '@/lib/db/reviewDeck.js';

const LEVEL_CLASSES = [
  'bg-recessed border-border-subtle',
  'bg-accent-primary/25 border-accent-primary/40',
  'bg-accent-primary/45 border-accent-primary/60',
  'bg-accent-primary/70 border-accent-primary/80',
  'bg-accent-primary border-accent-primary',
];

const SYNC_META = {
  [SyncStatus.IDLE]: { label: 'Local Only', variant: 'default' },
  [SyncStatus.SYNCING]: { label: 'Syncing...', variant: 'intermediate' },
  [SyncStatus.SUCCESS]: { label: 'Synced', variant: 'beginner' },
  [SyncStatus.OFFLINE]: { label: 'Offline', variant: 'default' },
  [SyncStatus.AUTH_EXPIRED]: { label: 'Session Expired', variant: 'advanced' },
  [SyncStatus.ERROR]: { label: 'Sync Error', variant: 'advanced' },
};

export default function ProfilePageClient() {
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatusState] = useState(SyncStatus.IDLE);
  const [mergedCount, setMergedCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [localTotals, setLocalTotals] = useState({ bookmarks: 0, notes: 0, progress: 0 });
  const [reviewStats, setReviewStats] = useState({ totalCards: 0, dueCount: 0 });
  const [activityStats, setActivityStats] = useState(() => computeActivityStats({}));
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadLocalStats = useCallback(async () => {
    setLoadingActivity(true);
    setLoadError('');
    try {
      const [bookmarks, notes, progress, activityRow, recentRow, deckSummary] = await Promise.all([
        db.bookmarksLocal.toArray(),
        db.notesLocal.toArray(),
        db.progressLocal.toArray(),
        db.meta.get('activity_days'),
        db.meta.get('recent_history'),
        getDueDeckSummary().catch(() => ({ totalCards: 0, dueCount: 0 })),
      ]);
      setReviewStats({ totalCards: deckSummary.totalCards, dueCount: deckSummary.dueCount });

      const dayCounts = {};
      if (activityRow?.value && typeof activityRow.value === 'object') {
        for (const [k, v] of Object.entries(activityRow.value)) {
          if (typeof v === 'number' && v > 0) dayCounts[k] = v;
        }
      }

      const bump = (iso) => {
        if (!iso) return;
        const key = toLocalDateKey(iso);
        if (key) dayCounts[key] = (dayCounts[key] || 0) + 1;
      };

      for (const bm of bookmarks) bump(bm.createdAt);
      for (const n of notes) bump(n.updatedAt);
      for (const p of progress) bump(p.completedAt);
      if (Array.isArray(recentRow?.value)) {
        for (const item of recentRow.value) bump(item?.visitedAt);
      }

      const pending =
        bookmarks.filter((b) => Boolean(b.pendingSync)).length +
        notes.filter((n) => Boolean(n.pendingSync)).length;

      setPendingCount(pending);
      setLocalTotals({
        bookmarks: bookmarks.length,
        notes: notes.length,
        progress: progress.length,
      });
      setActivityStats(computeActivityStats(dayCounts));
    } catch {
      setLoadError('Unable to aggregate local activity from IndexedDB.');
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    setUser(getCurrentUser());
    setSyncStatusState(getSyncStatus());
    const count = localStorage.getItem('commandatlas_last_merged_count');
    if (count) setMergedCount(parseInt(count, 10));
    const syncedAt = localStorage.getItem('commandatlas_last_synced_at');
    if (syncedAt) setLastSyncedAt(syncedAt);

    const unsubscribe = subscribeSyncStatus((next) => {
      setSyncStatusState(next);
      if (next === SyncStatus.SUCCESS) {
        setLastSyncedAt(localStorage.getItem('commandatlas_last_synced_at'));
        loadLocalStats();
      }
    });

    loadLocalStats();
    return () => unsubscribe();
  }, [loadLocalStats]);

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    window.location.href = '/login';
  }

  async function handleManualSync() {
    await triggerSync();
    const status = getSyncStatus();
    setSyncStatusState(status);
    if (status === SyncStatus.SUCCESS) {
      showToast({ title: 'Sync completed', variant: 'success' });
    } else if (status === SyncStatus.OFFLINE) {
      showToast({
        title: 'Currently offline',
        description: 'Changes remain queued safely in IndexedDB.',
        variant: 'warn',
      });
    }
  }

  const syncBadge = SYNC_META[syncStatus] || SYNC_META[SyncStatus.IDLE];

  return (
    <AppShell>
      <div className="w-full max-w-[960px] mx-auto pb-8 flex flex-col gap-6">
        <header>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Local Activity &amp; Sync
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
            Profile &amp; Activity
          </h1>
          <p className="text-[14px] text-text-secondary m-0">
            Streaks and activity heatmap computed from your local IndexedDB history, plus optional
            cloud sync status.
          </p>
        </header>

        {/* Streak + Activity Heatmap */}
        {loadingActivity ? (
          <Skeleton className="h-[220px] w-full rounded-[var(--radius-md)]" />
        ) : loadError ? (
          <EmptyState
            variant="error"
            title="Could not read local activity"
            message={loadError}
            actionLabel="Retry"
            onAction={loadLocalStats}
          />
        ) : (
          <Card className="p-5 flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Current Streak
                </div>
                <div className="font-mono text-[22px] font-semibold text-accent-primary mt-1">
                  {activityStats.currentStreak}d
                </div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Longest Streak
                </div>
                <div className="font-mono text-[22px] font-semibold text-text-primary mt-1">
                  {activityStats.longestStreak}d
                </div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Active Days
                </div>
                <div className="font-mono text-[22px] font-semibold text-text-primary mt-1">
                  {activityStats.totalActiveDays}
                </div>
              </div>
              <div className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Local Records
                </div>
                <div className="font-mono text-[22px] font-semibold text-text-primary mt-1">
                  {localTotals.bookmarks + localTotals.notes + localTotals.progress}
                </div>
                <div className="text-[11px] font-mono text-text-muted mt-1">
                  Review: {reviewStats.dueCount} due / {reviewStats.totalCards} cards
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-[13px] font-semibold uppercase tracking-wider text-text-muted m-0">
                  12-Week Activity Heatmap
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                  <span>Less</span>
                  {LEVEL_CLASSES.map((cls, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className={`w-3 h-3 rounded-[3px] border ${cls}`}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>

              {activityStats.totalEvents === 0 ? (
                <EmptyState
                  title="No local activity recorded yet"
                  message="Visit commands, save bookmarks, write notes, or solve practice problems to build your offline streak."
                  actionLabel="Explore Commands"
                  href="/categories"
                />
              ) : (
                <div className="overflow-x-auto pb-1">
                  <div
                    role="img"
                    aria-label={`12-week local activity heatmap: ${activityStats.totalEvents} total local actions across ${activityStats.totalActiveDays} active days`}
                    className="inline-grid grid-flow-col gap-1.5"
                  >
                    {activityStats.weeks.map((week, wIdx) => (
                      <div key={wIdx} aria-hidden="true" className="grid grid-rows-7 gap-1.5">
                        {week.map((cell) => (
                          <div
                            key={cell.date}
                            title={`${cell.date}: ${cell.count} local ${
                              cell.count === 1 ? 'action' : 'actions'
                            }`}
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[3px] border ${
                              LEVEL_CLASSES[cell.level]
                            }`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Account & Sync */}
        {user ? (
          <div className="flex flex-col gap-4">
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-medium text-text-primary mb-2">
                    Account Information
                  </h2>
                  <p className="text-[14px] text-text-secondary m-0">
                    <strong className="text-text-primary">Name:</strong> {user.name || 'User'}
                  </p>
                  <p className="text-[14px] text-text-secondary mt-1 mb-0">
                    <strong className="text-text-primary">Email:</strong> {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ca-press min-h-[40px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-transparent border border-[var(--callout-danger-border)] text-danger text-[13px] font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </Card>

            {mergedCount > 0 && (
              <Callout variant="info">
                Account merge confirmed: {mergedCount} pre-existing local item(s) were merged into
                your account on first login with zero data loss.
              </Callout>
            )}

            <Card className="p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-[16px] font-medium text-text-primary m-0">
                      Cross-Device Sync
                    </h2>
                    <Badge variant={syncBadge.variant}>{syncBadge.label}</Badge>
                  </div>
                  <p className="text-[12.5px] text-text-muted m-0 font-mono">
                    {pendingCount} pending local changes
                    {lastSyncedAt
                      ? ` · Last synced ${new Date(lastSyncedAt).toLocaleString()}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncStatus === SyncStatus.SYNCING}
                  className="ca-press ca-btn-primary min-h-[42px] px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer disabled:opacity-60"
                >
                  {syncStatus === SyncStatus.SYNCING ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>

              {syncStatus === SyncStatus.AUTH_EXPIRED && (
                <Callout variant="danger">
                  Your session expired while offline. Local data is preserved. Please{' '}
                  <Link href="/login" className="text-accent-primary underline">
                    sign in again
                  </Link>{' '}
                  to resume cross-device sync.
                </Callout>
              )}

              {syncStatus === SyncStatus.ERROR && (
                <EmptyState
                  variant="error"
                  title="Sync temporarily unavailable"
                  message="Your bookmarks and notes remain saved locally in IndexedDB and will sync automatically when reachable."
                  actionLabel="Retry Sync"
                  onAction={handleManualSync}
                />
              )}
            </Card>
          </div>
        ) : (
          <EmptyState
            title="Offline Local Profile Active"
            message="All bookmarks, notes, streaks, and progress are saved locally on this device. Sign in optionally to sync across devices."
            actionLabel="Sign In"
            href="/login"
            secondaryActionLabel="Create Account"
            secondaryHref="/signup"
          />
        )}
      </div>
    </AppShell>
  );
}

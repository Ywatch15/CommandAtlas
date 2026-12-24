'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '../../lib/auth.js';
import { DEFAULT_AUTH_MODE, resolveAuthMode } from '@commandatlas/shared/auth.js';

const DISMISS_KEY = 'commandatlas_sync_card_dismissed';

function safeClientAuthMode() {
  try {
    return resolveAuthMode(process.env.NEXT_PUBLIC_AUTH_MODE);
  } catch {
    return DEFAULT_AUTH_MODE;
  }
}

/**
 * Friendly, dismissible card shown only in `academy` mode after the learner
 * completes their first lesson or review while signed out.
 */
export function SignInSyncCard({ hasCompletedActivity = false }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (safeClientAuthMode() !== 'academy') return;
    if (!hasCompletedActivity) return;
    if (getCurrentUser()) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      return;
    }
    setVisible(true);
  }, [hasCompletedActivity]);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <aside
      aria-label="Sync your progress"
      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-[var(--fg-primary)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="font-semibold">Sign in to sync your progress</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Your local bookmarks, notes, and review history stay safe on this device. Create a free
            account anytime to back them up across devices.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/signup"
            className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-black hover:opacity-90"
          >
            Create account
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-elevated)]"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss sign in card"
            className="rounded-lg px-2 py-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            Not now
          </button>
        </div>
      </div>
    </aside>
  );
}

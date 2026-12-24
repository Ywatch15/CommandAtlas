'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { getSyncStatus, subscribeSyncStatus, triggerSync, SyncStatus } from '@/lib/db/sync.js';
import { showToast } from '@/components/ui/Toast.jsx';

export default function SyncStatusIndicator({ compact = false }) {
  const [status, setStatus] = useState(SyncStatus.IDLE);
  const [isOffline, setIsOffline] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    setStatus(getSyncStatus());
    const initialOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    setIsOffline(initialOffline);
    wasOfflineRef.current = initialOffline;

    const unsubscribe = subscribeSyncStatus((newStatus) => {
      setStatus(newStatus);
    });

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOffline(true);
    };

    const handleOnline = () => {
      const returning = wasOfflineRef.current;
      wasOfflineRef.current = false;
      setIsOffline(false);
      if (returning) {
        showToast({
          title: 'Back online. Syncing...',
          variant: 'success',
          duration: 2800,
        });
        triggerSync().catch(() => {
          // triggerSync manages its own retry/status state
        });
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      unsubscribe();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (compact && !isOffline) return null;
  if (!isOffline && status === SyncStatus.IDLE) return null;

  let label = 'Synced';
  let color = 'var(--success)';

  if (isOffline || status === SyncStatus.OFFLINE) {
    label = 'Offline';
    color = 'var(--warning)';
  } else if (status === SyncStatus.SYNCING) {
    label = 'Syncing...';
    color = 'var(--warning)';
  } else if (status === SyncStatus.AUTH_EXPIRED) {
    label = 'Re-auth needed';
    color = 'var(--danger)';
  } else if (status === SyncStatus.ERROR) {
    label = 'Sync retrying...';
    color = 'var(--warning)';
  }

  return (
    <Link
      href={isOffline ? '/offline' : '/profile'}
      aria-live="polite"
      data-testid="connectivity-pill"
      title={
        isOffline
          ? 'You are offline. Cached pages and installed packs stay available.'
          : status === SyncStatus.AUTH_EXPIRED
            ? 'Token expired. Sign in again to resume sync.'
            : 'Sync Status'
      }
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium no-underline whitespace-nowrap shrink-0 transition-colors"
      style={{
        color,
        backgroundColor: isOffline ? 'var(--callout-warn-bg)' : 'var(--bg-elevated)',
        borderColor: isOffline ? 'var(--callout-warn-border)' : 'var(--border-subtle)',
      }}
    >
      <span
        className={status === SyncStatus.SYNCING && !isOffline ? 'ca-pulse-node' : undefined}
        aria-hidden="true"
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: color,
          display: 'inline-block',
        }}
      />
      <span>{label}</span>
    </Link>
  );
}

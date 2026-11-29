'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { getInstalledPacks } from '@/lib/db/packs.js';
import { getLocalBookmarks, getLocalNotes } from '@/lib/db/user-data.js';

export default function OfflinePageClient() {
  const [online, setOnline] = useState(false);
  const [localStats, setLocalStats] = useState({ packs: 0, bookmarks: 0, notes: 0 });

  useEffect(() => {
    const updateNet = () => setOnline(typeof navigator !== 'undefined' ? navigator.onLine : false);
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);

    Promise.all([
      getInstalledPacks().catch(() => []),
      getLocalBookmarks().catch(() => []),
      getLocalNotes().catch(() => []),
    ]).then(([packs, bookmarks, notes]) => {
      setLocalStats({
        packs: packs.length,
        bookmarks: bookmarks.length,
        notes: notes.length,
      });
    });

    return () => {
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
    };
  }, []);

  return (
    <AppShell>
      <div className="w-full max-w-[680px] mx-auto py-8 sm:py-14 flex flex-col gap-4">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Badge variant={online ? 'beginner' : 'intermediate'}>
            {online ? 'Connection Restored' : 'Offline Mode'}
          </Badge>
          <Badge className="font-mono">{localStats.packs} cached packs</Badge>
          <Badge className="font-mono">{localStats.bookmarks} bookmarks</Badge>
          <Badge className="font-mono">{localStats.notes} notes</Badge>
        </div>

        <EmptyState
          code="LOCAL-FIRST"
          headingLevel={1}
          title={online ? 'Connection is back online' : 'You are currently offline'}
          message="CommandAtlas runs from your cached app shell and IndexedDB packs. You can continue searching downloaded commands, viewing bookmarks, and editing plain-text notes."
          actionLabel={online ? 'Reload Page' : 'Return Home'}
          href={online ? undefined : '/'}
          onAction={online ? () => window.location.reload() : undefined}
          secondaryActionLabel="Open Bookmarks"
          secondaryHref="/bookmarks"
        />
      </div>
    </AppShell>
  );
}

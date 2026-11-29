'use client';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import {
  DEFAULT_COLLECTION,
  createBookmarkCollection,
  deleteBookmarkCollection,
  getBookmarkCollections,
  getLocalBookmarks,
  reorderBookmarks,
  setBookmarkCollection,
  toggleBookmark,
} from '@/lib/db/user-data.js';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';

export default function BookmarksPageClient({ staticAllCategories }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [collections, setCollections] = useState([DEFAULT_COLLECTION]);
  const [activeCollection, setActiveCollection] = useState('All');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [commands, setCommands] = useState([]);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [draggedSlug, setDraggedSlug] = useState(null);
  const [dragOverSlug, setDragOverSlug] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    const offline = isClientOffline();
    try {
      const [bms, cols, localCmds, localCats] = await Promise.all([
        getLocalBookmarks(),
        getBookmarkCollections(),
        db.commands.toArray(),
        db.categories.toArray(),
      ]);
      setBookmarks(bms);
      setCollections(cols);
      setCommands(localCmds);
      setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));
    } catch {
      setLoadError('Unable to read saved bookmarks from IndexedDB on this browser.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return subscribeOnlineStatus(loadData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staticAllCategories]);

  const commandMap = useMemo(() => {
    const map = new Map();
    for (const c of commands) map.set(c.slug, c);
    return map;
  }, [commands]);

  const collectionCounts = useMemo(() => {
    const counts = { All: bookmarks.length };
    for (const c of collections) counts[c] = 0;
    for (const bm of bookmarks) {
      const col = bm.collection || DEFAULT_COLLECTION;
      counts[col] = (counts[col] || 0) + 1;
    }
    return counts;
  }, [bookmarks, collections]);

  const visibleBookmarks = useMemo(() => {
    if (activeCollection === 'All') return bookmarks;
    return bookmarks.filter((bm) => (bm.collection || DEFAULT_COLLECTION) === activeCollection);
  }, [bookmarks, activeCollection]);

  const handleRemove = async (slug) => {
    await toggleBookmark(slug);
    setBookmarks((prev) => prev.filter((b) => b.commandSlug !== slug));
    showToast({ title: 'Bookmark removed', description: slug });
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    const nextCols = await createBookmarkCollection(trimmed);
    setCollections(nextCols);
    setNewCollectionName('');
    setActiveCollection(trimmed);
    showToast({ title: 'Collection created', description: trimmed, variant: 'success' });
  };

  const handleDeleteCollection = async (name) => {
    if (name === DEFAULT_COLLECTION) return;
    const nextCols = await deleteBookmarkCollection(name);
    setCollections(nextCols);
    setBookmarks((prev) =>
      prev.map((bm) =>
        (bm.collection || DEFAULT_COLLECTION) === name
          ? { ...bm, collection: DEFAULT_COLLECTION }
          : bm
      )
    );
    if (activeCollection === name) setActiveCollection('All');
    showToast({ title: 'Collection removed', description: `Moved items to ${DEFAULT_COLLECTION}` });
  };

  const handleMoveCollection = async (slug, nextCollection) => {
    await setBookmarkCollection(slug, nextCollection);
    setBookmarks((prev) =>
      prev.map((bm) => (bm.commandSlug === slug ? { ...bm, collection: nextCollection } : bm))
    );
    showToast({
      title: 'Moved bookmark',
      description: `${slug} → ${nextCollection}`,
      variant: 'success',
    });
  };

  const commitReorder = async (sourceSlug, targetSlug) => {
    if (!sourceSlug || !targetSlug || sourceSlug === targetSlug) return;
    const currentOrder = bookmarks.map((b) => b.commandSlug);
    const fromIdx = currentOrder.indexOf(sourceSlug);
    const toIdx = currentOrder.indexOf(targetSlug);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextList = [...bookmarks];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    const updated = nextList.map((bm, idx) => ({ ...bm, order: idx }));
    setBookmarks(updated);
    await reorderBookmarks(updated.map((bm) => bm.commandSlug));
  };

  const moveByOffset = async (slug, delta) => {
    const visibleIndex = visibleBookmarks.findIndex((b) => b.commandSlug === slug);
    const target = visibleBookmarks[visibleIndex + delta];
    if (!target) return;
    await commitReorder(slug, target.commandSlug);
  };

  const sidebarItems = allCategories.map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[960px] mx-auto pb-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Offline Library
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Bookmarked Commands
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              Group commands into collections and drag rows (or use arrows) to reorder locally.
            </p>
          </div>
          <Badge variant="accent" className="self-start sm:self-auto font-mono">
            {bookmarks.length} saved
          </Badge>
        </header>

        {/* Collections Filter & Quick Creator */}
        {!loading && !loadError && bookmarks.length > 0 && (
          <Card className="p-4 mb-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {['All', ...collections].map((col) => {
                const isActive = activeCollection === col;
                return (
                  <div key={col} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveCollection(col)}
                      className={`ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] border text-[12.5px] font-medium cursor-pointer transition-colors duration-fast ${
                        isActive
                          ? 'bg-accent-bg border-accent-primary text-accent-primary'
                          : 'bg-recessed border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary'
                      }`}
                    >
                      {col}{' '}
                      <span className="font-mono opacity-75">({collectionCounts[col] || 0})</span>
                    </button>
                    {col !== 'All' && col !== DEFAULT_COLLECTION && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCollection(col)}
                        aria-label={`Delete collection ${col}`}
                        title={`Delete ${col}`}
                        className="w-7 h-7 rounded-[var(--radius-sm)] text-text-muted hover:text-danger hover:bg-hover border border-transparent hover:border-border-subtle flex items-center justify-center text-[12px] cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleCreateCollection}
              className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle"
            >
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                maxLength={32}
                placeholder="New collection (e.g. Daily, K8s Ops)..."
                aria-label="New bookmark collection name"
                className="flex-1 min-w-[200px] min-h-[38px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[13px] text-text-primary focus:outline-none focus:border-accent-primary"
              />
              <button
                type="submit"
                disabled={!newCollectionName.trim()}
                className="ca-press min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-border-section text-[12.5px] font-medium text-accent-primary cursor-pointer disabled:opacity-50"
              >
                + Add Collection
              </button>
            </form>
          </Card>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[72px] w-full rounded-[var(--radius-md)]" />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState
            variant="error"
            title="Could not load bookmarks"
            message={loadError}
            actionLabel="Retry"
            onAction={loadData}
            secondaryActionLabel="Browse Categories"
            secondaryHref="/categories"
          />
        ) : bookmarks.length === 0 ? (
          <EmptyState
            title="No Bookmarked Commands"
            message="Click 'Bookmark' on any command reference page to organize commands into offline collections."
            actionLabel="Explore Categories"
            href="/categories"
          />
        ) : visibleBookmarks.length === 0 ? (
          <EmptyState
            title={`No bookmarks in "${activeCollection}"`}
            message="Assign commands to this collection using the collection selector on any saved command."
            actionLabel="Show All Bookmarks"
            onAction={() => setActiveCollection('All')}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {visibleBookmarks.map((bm, idx) => {
              const cmd = commandMap.get(bm.commandSlug);
              const bmCollection = bm.collection || DEFAULT_COLLECTION;
              const isDragging = draggedSlug === bm.commandSlug;
              const isDragTarget =
                dragOverSlug === bm.commandSlug && draggedSlug !== bm.commandSlug;

              return (
                <Card
                  key={bm.commandSlug}
                  draggable
                  onDragStart={(e) => {
                    setDraggedSlug(bm.commandSlug);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', bm.commandSlug);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlug !== bm.commandSlug) setDragOverSlug(bm.commandSlug);
                  }}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const source = draggedSlug || e.dataTransfer.getData('text/plain');
                    setDraggedSlug(null);
                    setDragOverSlug(null);
                    await commitReorder(source, bm.commandSlug);
                  }}
                  onDragEnd={() => {
                    setDraggedSlug(null);
                    setDragOverSlug(null);
                  }}
                  className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-transform duration-fast ${
                    isDragging ? 'opacity-50 scale-[0.99]' : ''
                  } ${isDragTarget ? 'border-accent-primary bg-accent-bg/40' : ''}`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <span
                      title="Drag to reorder"
                      aria-hidden="true"
                      className="hidden sm:inline-flex items-center justify-center w-6 h-8 text-text-muted hover:text-text-primary cursor-grab select-none font-mono text-[14px]"
                    >
                      ⋮⋮
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/command/${bm.commandSlug}`}
                          className="font-mono text-[15px] font-semibold text-accent-primary hover:underline truncate"
                        >
                          $ {cmd?.frontmatter?.name || bm.commandSlug}
                        </Link>
                        {cmd?.frontmatter?.category && (
                          <Badge className="capitalize">{cmd.frontmatter.category}</Badge>
                        )}
                      </div>
                      {cmd?.frontmatter?.summary && (
                        <p className="text-[12.5px] text-text-secondary truncate mt-0.5 mb-0">
                          {cmd.frontmatter.summary}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Collection for ${bm.commandSlug}`}
                      value={bmCollection}
                      onChange={(e) => handleMoveCollection(bm.commandSlug, e.target.value)}
                      className="min-h-[40px] sm:min-h-[34px] px-2.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12.5px] text-text-primary cursor-pointer"
                    >
                      {collections.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveByOffset(bm.commandSlug, -1)}
                        aria-label={`Move ${bm.commandSlug} up`}
                        title="Move up"
                        className="ca-press min-h-[40px] sm:min-h-[34px] min-w-[36px] px-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] text-text-secondary hover:text-text-primary cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === visibleBookmarks.length - 1}
                        onClick={() => moveByOffset(bm.commandSlug, 1)}
                        aria-label={`Move ${bm.commandSlug} down`}
                        title="Move down"
                        className="ca-press min-h-[40px] sm:min-h-[34px] min-w-[36px] px-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] text-text-secondary hover:text-text-primary cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        ↓
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(bm.commandSlug)}
                      className="ca-press min-h-[40px] sm:min-h-[34px] px-3 rounded-[var(--radius-sm)] bg-transparent border border-border-subtle hover:border-[var(--callout-danger-border)] text-[12.5px] font-medium text-danger cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

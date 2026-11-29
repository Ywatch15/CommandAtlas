'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { Skeleton } from '@/components/ui/Skeleton.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { getLocalNotes, saveNote } from '@/lib/db/user-data.js';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';

export default function NotesPageClient({ staticAllCategories }) {
  const [notes, setNotes] = useState([]);
  const [commands, setCommands] = useState([]);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [saveStates, setSaveStates] = useState({}); // { [slug]: 'saving' | 'saved' | 'dirty' | 'error' }
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const timersRef = useRef({});

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    const offline = isClientOffline();
    try {
      const [localNotes, localCmds, localCats] = await Promise.all([
        getLocalNotes(),
        db.commands.toArray(),
        db.categories.toArray(),
      ]);
      setNotes(localNotes);
      setCommands(localCmds);
      setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));
    } catch {
      setLoadError('Unable to read personal notes from IndexedDB on this browser.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeOnlineStatus(loadData);
    const timers = timersRef.current;
    return () => {
      unsub();
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staticAllCategories]);

  const commandMap = useMemo(() => {
    const map = new Map();
    for (const c of commands) map.set(c.slug, c);
    return map;
  }, [commands]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) => n.commandSlug.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const handleNoteEdit = (slug, nextText) => {
    setNotes((prev) => prev.map((n) => (n.commandSlug === slug ? { ...n, content: nextText } : n)));
    setSaveStates((prev) => ({ ...prev, [slug]: 'dirty' }));

    if (timersRef.current[slug]) clearTimeout(timersRef.current[slug]);
    timersRef.current[slug] = setTimeout(async () => {
      setSaveStates((prev) => ({ ...prev, [slug]: 'saving' }));
      try {
        await saveNote(slug, nextText);
        if (!nextText.trim()) {
          setNotes((prev) => prev.filter((n) => n.commandSlug !== slug));
        } else {
          setSaveStates((prev) => ({ ...prev, [slug]: 'saved' }));
        }
      } catch {
        setSaveStates((prev) => ({ ...prev, [slug]: 'error' }));
      }
    }, 650);
  };

  const handleDelete = async (slug) => {
    if (timersRef.current[slug]) clearTimeout(timersRef.current[slug]);
    await saveNote(slug, '');
    setNotes((prev) => prev.filter((n) => n.commandSlug !== slug));
    showToast({ title: 'Note deleted', description: slug });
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
              Plain-Text Annotations · ADR-010
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              My Notes
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              Strict plain text stored locally on your device. Edits autosave automatically.
            </p>
          </div>
          <Badge variant="accent" className="self-start sm:self-auto font-mono">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </Badge>
        </header>

        {!loading && !loadError && notes.length > 0 && (
          <div className="mb-5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter notes by command or keyword..."
              aria-label="Filter personal notes"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-[var(--radius-md)] bg-elevated border border-border-subtle text-[13.5px] text-text-primary focus:outline-none focus:border-accent-primary"
            />
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[140px] w-full rounded-[var(--radius-md)]" />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState
            variant="error"
            title="Could not load notes"
            message={loadError}
            actionLabel="Retry"
            onAction={loadData}
            secondaryActionLabel="Browse Commands"
            secondaryHref="/categories"
          />
        ) : notes.length === 0 ? (
          <EmptyState
            title="No Saved Notes"
            message="Open any command reference page to jot down plain-text notes, flag combinations, and cheat sheets locally."
            actionLabel="Browse Commands"
            href="/categories"
          />
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            title="No matching notes"
            message={`No saved notes matched "${searchQuery.trim()}".`}
            actionLabel="Clear Search"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {filteredNotes.map((note) => {
              const cmd = commandMap.get(note.commandSlug);
              const state = saveStates[note.commandSlug] || 'saved';
              return (
                <Card key={note.commandSlug} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Link
                        href={`/command/${note.commandSlug}`}
                        className="font-mono text-[15px] font-semibold text-accent-primary hover:underline truncate"
                      >
                        $ {cmd?.frontmatter?.name || note.commandSlug}
                      </Link>
                      {state === 'saving' && <Badge variant="accent">Saving...</Badge>}
                      {state === 'dirty' && <Badge variant="intermediate">Unsaved</Badge>}
                      {state === 'error' && <Badge variant="advanced">Error</Badge>}
                      {state === 'saved' && <Badge variant="beginner">Saved</Badge>}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/command/${note.commandSlug}#sec-notes`}
                        className="min-h-[34px] px-2.5 inline-flex items-center rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] text-text-secondary hover:text-text-primary no-underline"
                      >
                        Open Page &rarr;
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(note.commandSlug)}
                        className="ca-press min-h-[34px] px-3 rounded-[var(--radius-sm)] bg-transparent border border-border-subtle hover:border-[var(--callout-danger-border)] text-[12px] font-medium text-danger cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* ADR-010: Plain text textarea only — zero HTML or Markdown rendering */}
                  <textarea
                    value={note.content}
                    onChange={(e) => handleNoteEdit(note.commandSlug, e.target.value)}
                    maxLength={10000}
                    rows={4}
                    aria-label={`Plain text note for ${note.commandSlug}`}
                    className="w-full bg-recessed text-text-primary border border-border-subtle focus:border-accent-primary focus:outline-none rounded-[var(--radius-sm)] p-3 font-mono text-[13px] leading-relaxed resize-y box-border"
                  />
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

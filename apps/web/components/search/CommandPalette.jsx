'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/Command.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';
import { performSearch, loadSearchIndex } from '@/lib/search/index.js';
import { matchError } from '@commandatlas/shared/errorMatcher.js';
import { db } from '@/lib/db/index.js';
import { isBookmarked, toggleBookmark } from '@/lib/db/user-data.js';
import { getRecentVisits, navigateWithTransition } from '@/lib/recentHistory.js';

let cachedCategories = null;

const CORE_PAGES = [
  { label: 'Home', href: '/', shortcut: 'g h', icon: '~' },
  { label: 'All Categories', href: '/categories', shortcut: 'g c', icon: '#' },
  { label: 'Explain One-Liner', href: '/explain', shortcut: '/explain', icon: '$' },
  { label: 'Practice Labs', href: '/practice', shortcut: 'g p', icon: '>_ ' },
  { label: 'Interview Prep', href: '/interview-prep', shortcut: 'g i', icon: '?' },
  { label: 'Review Deck', href: '/review', shortcut: '/review', icon: '↻' },
  { label: 'Mastery Atlas', href: '/atlas', shortcut: '/atlas', icon: '✦' },
  { label: 'Compare Commands', href: '/compare', shortcut: '/compare', icon: '⇄' },
  { label: 'Error Decoder', href: '/errors', shortcut: '/errors', icon: '!' },
  { label: 'Command Builder', href: '/build', shortcut: '/build', icon: '⚒' },
  { label: 'Learning Paths', href: '/learning', shortcut: '/learning', icon: '★' },
  { label: 'Bookmarks & Notes', href: '/bookmarks', shortcut: '/bookmarks', icon: '☆' },
  { label: 'Settings & Sync', href: '/settings', shortcut: '/settings', icon: '⚙' },
];

async function fetchCategoriesTree() {
  if (cachedCategories) return cachedCategories;
  try {
    const res = await fetch('/packs/categories/category-tree.json');
    if (!res.ok) return [];
    const data = await res.json();
    cachedCategories = Array.isArray(data.roots) ? data.roots : [];
    return cachedCategories;
  } catch {
    return [];
  }
}

export default function CommandPalette({ isOpen, onClose, onOpenShortcuts }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [facetsMap, setFacetsMap] = useState({});
  const [errorEntries, setErrorEntries] = useState([]);
  const [errorHits, setErrorHits] = useState([]);
  const [answerHits, setAnswerHits] = useState([]);
  const [commandHits, setCommandHits] = useState([]);
  const [localCommands, setLocalCommands] = useState([]);
  const [localTasks, setLocalTasks] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [isCurrentBookmarked, setIsCurrentBookmarked] = useState(false);

  const activeCommandSlug = useMemo(() => {
    if (!pathname || !pathname.startsWith('/command/')) return null;
    return pathname.replace('/command/', '').split('/')[0] || null;
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');

    let active = true;
    async function hydratePaletteData() {
      const [idx, cats, recentData] = await Promise.all([
        loadSearchIndex(),
        fetchCategoriesTree(),
        getRecentVisits(),
      ]);
      if (!active) return;
      if (idx?.facets) setFacetsMap(idx.facets);
      if (Array.isArray(idx?.errors)) setErrorEntries(idx.errors);
      if (cats.length > 0) setCategories(cats);
      setRecentItems((recentData.recent || []).slice(0, 5));

      try {
        const [cmds, tks] = await Promise.all([
          db.commands.toArray(),
          db.tasks.toArray().catch(() => []),
        ]);
        if (active && cmds.length > 0) setLocalCommands(cmds);
        if (active && tks.length > 0) setLocalTasks(tks);
      } catch {
        // IndexedDB optional
      }

      if (activeCommandSlug) {
        const bm = await isBookmarked(activeCommandSlug);
        if (active) setIsCurrentBookmarked(bm);
      }
    }

    hydratePaletteData();
    return () => {
      active = false;
    };
  }, [isOpen, activeCommandSlug]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setAnswerHits([]);
      setCommandHits([]);
      setErrorHits([]);
      return;
    }

    const isErrorMode = trimmed.startsWith('>');
    const errorQuery = isErrorMode ? trimmed.slice(1).trim() : trimmed;
    if (errorQuery && errorEntries.length > 0) {
      setErrorHits(matchError(errorQuery, errorEntries));
    } else {
      setErrorHits([]);
    }
    if (isErrorMode) {
      setAnswerHits([]);
      setCommandHits([]);
      return;
    }

    let isCurrent = true;
    async function runSearch() {
      const hits = await performSearch(trimmed);
      if (!isCurrent) return;
      const localCmdBySlug = new Map(localCommands.map((c) => [c.slug, c]));
      const localTaskBySlug = new Map(localTasks.map((t) => [t.slug, t]));

      const rawAnswers = hits.filter((h) => h.type === 'task').slice(0, 5);
      const rawCommands = hits.filter((h) => h.type !== 'task').slice(0, 8);

      setAnswerHits(
        rawAnswers.map((hit) => {
          const local = localTaskBySlug.get(hit.slug);
          const facet = Object.hasOwn(facetsMap, hit.slug) ? facetsMap[hit.slug] : {};
          return {
            slug: hit.slug,
            question: local?.frontmatter?.question || local?.question || facet.question || hit.slug,
            matchedPhrase: hit.matchedPhrase,
            category: local?.frontmatter?.category || facet.category || '',
          };
        })
      );

      setCommandHits(
        rawCommands.map((hit) => {
          const local = localCmdBySlug.get(hit.slug);
          const facet = Object.hasOwn(facetsMap, hit.slug) ? facetsMap[hit.slug] : {};
          return {
            slug: hit.slug,
            name: local?.frontmatter?.name || local?.name || hit.slug,
            matchedPhrase: hit.matchedPhrase,
            category: local?.frontmatter?.category || facet.category || '',
            difficulty: local?.frontmatter?.difficulty || facet.difficulty || '',
          };
        })
      );
    }

    runSearch();
    return () => {
      isCurrent = false;
    };
  }, [query, isOpen, localCommands, localTasks, facetsMap, errorEntries]);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = categories || [];
    if (!q) return list.slice(0, 5);
    return list
      .filter(
        (cat) =>
          (cat.name || '').toLowerCase().includes(q) ||
          (cat.slug || '').toLowerCase().includes(q) ||
          (cat.description || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [categories, query]);

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CORE_PAGES;
    return CORE_PAGES.filter(
      (p) => p.label.toLowerCase().includes(q) || p.href.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredRecent = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentItems;
    return recentItems.filter(
      (r) => (r.label || '').toLowerCase().includes(q) || (r.slug || '').toLowerCase().includes(q)
    );
  }, [recentItems, query]);

  const navigateAndClose = (href) => {
    onClose();
    navigateWithTransition(router, href);
  };

  const handleToggleBookmark = async () => {
    if (!activeCommandSlug) return;
    const next = await toggleBookmark(activeCommandSlug);
    setIsCurrentBookmarked(next);
    onClose();
  };

  const trimmedQuery = query.trim();

  return (
    <CommandDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      shouldFilter={false}
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder='Search commands, topics, or prefix ">" to decode an error...'
      />
      <CommandList>
        <CommandEmpty>No matching commands, topics, or pages found.</CommandEmpty>

        {errorHits.length > 0 && (
          <CommandGroup heading="Decode Error">
            {errorHits.map((hit) => (
              <CommandItem
                key={hit.slug}
                value={`error-${hit.slug}-${hit.title}`}
                onSelect={() => navigateAndClose(`/errors/${hit.slug}`)}
              >
                <span className="ca-cmdk-item-icon">!</span>
                <span className="ca-cmdk-item-label">
                  {hit.title}{' '}
                  <span className="text-[11px] font-mono text-accent-primary ml-1">
                    [{hit.confidence}]
                  </span>
                </span>
                <CommandShortcut>{hit.tool || hit.category}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Query Actions when typing */}
        {(trimmedQuery || activeCommandSlug) && (
          <CommandGroup heading="Quick Actions">
            {trimmedQuery && !trimmedQuery.startsWith('>') && (
              <CommandItem
                value={`action-decode-error-${trimmedQuery}`}
                onSelect={() => setQuery(`> ${trimmedQuery}`)}
              >
                <span className="ca-cmdk-item-icon">!</span>
                <span className="ca-cmdk-item-label">
                  Decode error <code className="ca-cmdk-inline-code">{trimmedQuery}</code>
                </span>
                <CommandShortcut>&gt; error</CommandShortcut>
              </CommandItem>
            )}

            {trimmedQuery && (
              <CommandItem
                value={`action-explain-query-${trimmedQuery}`}
                onSelect={() => navigateAndClose(`/explain?q=${encodeURIComponent(trimmedQuery)}`)}
              >
                <span className="ca-cmdk-item-icon">&#9889;</span>
                <span className="ca-cmdk-item-label">
                  Explain <code className="ca-cmdk-inline-code">{trimmedQuery}</code>
                </span>
                <CommandShortcut>Deconstruct</CommandShortcut>
              </CommandItem>
            )}

            {activeCommandSlug && (
              <CommandItem
                value={`action-bookmark-${activeCommandSlug}`}
                onSelect={handleToggleBookmark}
              >
                <span className="ca-cmdk-item-icon">{isCurrentBookmarked ? '★' : '☆'}</span>
                <span className="ca-cmdk-item-label">
                  {isCurrentBookmarked ? 'Remove bookmark' : 'Bookmark'}{' '}
                  <code className="ca-cmdk-inline-code">{activeCommandSlug}</code>
                </span>
                <CommandShortcut>Bookmark</CommandShortcut>
              </CommandItem>
            )}

            {trimmedQuery && (
              <CommandItem
                value={`action-full-search-${trimmedQuery}`}
                onSelect={() => navigateAndClose(`/search?q=${encodeURIComponent(trimmedQuery)}`)}
              >
                <span className="ca-cmdk-item-icon">&#8981;</span>
                <span className="ca-cmdk-item-label">
                  Search all results for &ldquo;{trimmedQuery}&rdquo;
                </span>
                <CommandShortcut>/search</CommandShortcut>
              </CommandItem>
            )}
          </CommandGroup>
        )}

        {/* Answers (Tasks) */}
        {answerHits.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Answers">
              {answerHits.map((ans) => (
                <CommandItem
                  key={ans.slug}
                  value={`task-${ans.slug}`}
                  onSelect={() => navigateAndClose(`/how/${ans.slug}`)}
                >
                  <span className="ca-cmdk-item-icon">?</span>
                  <span className="ca-cmdk-item-label">{ans.question}</span>
                  {ans.category && <CommandShortcut>{ans.category}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Commands */}
        {commandHits.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Commands">
              {commandHits.map((cmd) => (
                <CommandItem
                  key={cmd.slug}
                  value={`cmd-${cmd.slug}`}
                  onSelect={() => navigateAndClose(`/command/${cmd.slug}`)}
                >
                  <span className="ca-cmdk-item-icon ca-cmdk-tool-icon">
                    <CommandIcon slug={cmd.slug} category={cmd.category} size={15} inheritColor />
                  </span>
                  <code className="ca-cmdk-cmd-name">{cmd.name}</code>
                  <span className="ca-cmdk-item-meta">{cmd.category}</span>
                  {cmd.difficulty && <CommandShortcut>{cmd.difficulty}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Recent */}
        {filteredRecent.length > 0 && (
          <>
            {(trimmedQuery || activeCommandSlug || commandHits.length > 0) && <CommandSeparator />}
            <CommandGroup heading="Recent">
              {filteredRecent.map((item) => (
                <CommandItem
                  key={`recent-${item.href}`}
                  value={`recent-${item.href}`}
                  onSelect={() => navigateAndClose(item.href)}
                >
                  <span className="ca-cmdk-item-icon">&#8634;</span>
                  <span className="ca-cmdk-item-label font-mono">{item.label}</span>
                  <CommandShortcut>{item.kind}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Topics */}
        {filteredTopics.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Topics">
              {filteredTopics.map((cat) => (
                <CommandItem
                  key={cat.slug}
                  value={`topic-${cat.slug}`}
                  onSelect={() => navigateAndClose(`/category/${cat.slug}`)}
                >
                  <span className="ca-cmdk-item-icon ca-cmdk-tool-icon">
                    <CategoryIcon slug={cat.slug} size={15} inheritColor />
                  </span>
                  <span className="ca-cmdk-item-label">{cat.name || cat.slug}</span>
                  <CommandShortcut>{cat.commandCount || 0} cmds</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Pages */}
        {filteredPages.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Pages">
              {filteredPages.map((p) => (
                <CommandItem
                  key={p.href}
                  value={`page-${p.href}`}
                  onSelect={() => navigateAndClose(p.href)}
                >
                  <span className="ca-cmdk-item-icon">{p.icon.trim()}</span>
                  <span className="ca-cmdk-item-label">{p.label}</span>
                  <CommandShortcut>{p.shortcut}</CommandShortcut>
                </CommandItem>
              ))}
              {!trimmedQuery && (
                <CommandItem
                  value="page-shortcuts"
                  onSelect={() => {
                    onClose();
                    if (onOpenShortcuts) onOpenShortcuts();
                  }}
                >
                  <span className="ca-cmdk-item-icon">⌨</span>
                  <span className="ca-cmdk-item-label">Keyboard Shortcuts</span>
                  <CommandShortcut>?</CommandShortcut>
                </CommandItem>
              )}
            </CommandGroup>
          </>
        )}
      </CommandList>

      <div className="ca-cmdk-footer">
        <span>
          <Kbd>↑↓</Kbd> Navigate
        </span>
        <span>
          <Kbd>↵</Kbd> Open
        </span>
        <span>
          <Kbd>Esc</Kbd> Close
        </span>
        <span>
          <Kbd>?</Kbd> Shortcuts
        </span>
      </div>
    </CommandDialog>
  );
}

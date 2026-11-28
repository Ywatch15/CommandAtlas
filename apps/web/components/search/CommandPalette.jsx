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
import { performSearch, loadSearchIndex } from '@/lib/search/index.js';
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
  { label: 'Compare Commands', href: '/compare', shortcut: '/compare', icon: '⇄' },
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
  const [commandHits, setCommandHits] = useState([]);
  const [localCommands, setLocalCommands] = useState([]);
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
      if (cats.length > 0) setCategories(cats);
      setRecentItems((recentData.recent || []).slice(0, 5));

      try {
        const cmds = await db.commands.toArray();
        if (active && cmds.length > 0) setLocalCommands(cmds);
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
      setCommandHits([]);
      return;
    }

    let isCurrent = true;
    async function runSearch() {
      const hits = await performSearch(trimmed);
      if (!isCurrent) return;
      const topSlugs = hits.slice(0, 8);
      const localBySlug = new Map(localCommands.map((c) => [c.slug, c]));

      const enriched = topSlugs.map((hit) => {
        const local = localBySlug.get(hit.slug);
        const facet = Object.hasOwn(facetsMap, hit.slug) ? facetsMap[hit.slug] : {};
        return {
          slug: hit.slug,
          name: local?.frontmatter?.name || local?.name || hit.slug,
          category: local?.frontmatter?.category || facet.category || '',
          difficulty: local?.frontmatter?.difficulty || facet.difficulty || '',
        };
      });
      setCommandHits(enriched);
    }

    runSearch();
    return () => {
      isCurrent = false;
    };
  }, [query, isOpen, localCommands, facetsMap]);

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
        placeholder="Search commands, topics, pages, or paste a one-liner..."
      />
      <CommandList>
        <CommandEmpty>No matching commands, topics, or pages found.</CommandEmpty>

        {/* Query Actions when typing */}
        {(trimmedQuery || activeCommandSlug) && (
          <CommandGroup heading="Quick Actions">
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

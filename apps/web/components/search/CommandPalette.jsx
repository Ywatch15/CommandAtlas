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
import { performSearch, loadSearchIndex } from '@/lib/search/index.js';
import { db } from '@/lib/db/index.js';
import { isBookmarked, toggleBookmark } from '@/lib/db/user-data.js';

let cachedCategories = null;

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
  const [isCurrentBookmarked, setIsCurrentBookmarked] = useState(false);

  // Detect active command page for instant bookmark toggle action
  const activeCommandSlug = useMemo(() => {
    if (!pathname || !pathname.startsWith('/command/')) return null;
    return pathname.replace('/command/', '').split('/')[0] || null;
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');

    let active = true;
    async function hydratePaletteData() {
      const [idx, cats] = await Promise.all([loadSearchIndex(), fetchCategoriesTree()]);
      if (!active) return;
      if (idx?.facets) setFacetsMap(idx.facets);
      if (cats.length > 0) setCategories(cats);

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

  // Run trigram/exact search whenever query changes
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
        const facet = facetsMap[hit.slug] || {};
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

  const filteredCategories = useMemo(() => {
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

  const practiceMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    // Prefer commands that contain Practice Problems in local IndexedDB, fallback to commandHits
    if (localCommands.length > 0) {
      return localCommands
        .filter((cmd) => {
          const hasPractice =
            cmd.body &&
            cmd.body.includes('## Practice Problems') &&
            !cmd.body.includes('## Practice Problems\n\nNot applicable');
          if (!hasPractice) return false;
          const name = (cmd.frontmatter?.name || cmd.name || cmd.slug).toLowerCase();
          return name.includes(q) || cmd.slug.toLowerCase().includes(q);
        })
        .slice(0, 4)
        .map((cmd) => ({
          slug: cmd.slug,
          name: cmd.frontmatter?.name || cmd.name || cmd.slug,
          category: (cmd.frontmatter?.category || cmd.category || 'all').split('/')[0],
        }));
    }

    return commandHits.slice(0, 3).map((hit) => ({
      slug: hit.slug,
      name: hit.name,
      category: (hit.category || 'all').split('/')[0],
    }));
  }, [query, localCommands, commandHits]);

  const navigateAndClose = (href) => {
    onClose();
    router.push(href);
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
        placeholder="Search commands, categories, practice, or paste a one-liner..."
      />
      <CommandList>
        <CommandEmpty>No matching commands or categories found.</CommandEmpty>

        {/* Quick Actions */}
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
              <CommandShortcut>Action</CommandShortcut>
            </CommandItem>
          )}

          {!trimmedQuery && (
            <CommandItem value="action-explain" onSelect={() => navigateAndClose('/explain')}>
              <span className="ca-cmdk-item-icon">&#9889;</span>
              <span className="ca-cmdk-item-label">Explain Command (One-Liner Deconstructor)</span>
              <CommandShortcut>/explain</CommandShortcut>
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

          {!trimmedQuery && (
            <>
              <CommandItem value="action-bookmarks" onSelect={() => navigateAndClose('/bookmarks')}>
                <span className="ca-cmdk-item-icon">★</span>
                <span className="ca-cmdk-item-label">Open Bookmarks</span>
                <CommandShortcut>/bookmarks</CommandShortcut>
              </CommandItem>
              <CommandItem value="action-practice" onSelect={() => navigateAndClose('/practice')}>
                <span className="ca-cmdk-item-icon">&gt;_</span>
                <span className="ca-cmdk-item-label">Open Terminal Practice Lab</span>
                <CommandShortcut>/practice</CommandShortcut>
              </CommandItem>
              <CommandItem value="action-compare" onSelect={() => navigateAndClose('/compare')}>
                <span className="ca-cmdk-item-icon">&#8644;</span>
                <span className="ca-cmdk-item-label">Compare Two Commands</span>
                <CommandShortcut>/compare</CommandShortcut>
              </CommandItem>
              <CommandItem
                value="action-categories"
                onSelect={() => navigateAndClose('/categories')}
              >
                <span className="ca-cmdk-item-icon">#</span>
                <span className="ca-cmdk-item-label">Browse All Categories</span>
                <CommandShortcut>/categories</CommandShortcut>
              </CommandItem>
              <CommandItem
                value="action-shortcuts"
                onSelect={() => {
                  onClose();
                  if (onOpenShortcuts) onOpenShortcuts();
                }}
              >
                <span className="ca-cmdk-item-icon">?</span>
                <span className="ca-cmdk-item-label">View Keyboard Shortcuts</span>
                <CommandShortcut>?</CommandShortcut>
              </CommandItem>
            </>
          )}
        </CommandGroup>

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

        {/* Categories */}
        {filteredCategories.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Categories">
              {filteredCategories.map((cat) => (
                <CommandItem
                  key={cat.slug}
                  value={`cat-${cat.slug}`}
                  onSelect={() => navigateAndClose(`/category/${cat.slug}`)}
                >
                  <span className="ca-cmdk-item-label">{cat.name || cat.slug}</span>
                  <CommandShortcut>{cat.commandCount || 0} cmds</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Practice Scenarios */}
        {practiceMatches.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Practice Scenarios">
              {practiceMatches.map((item) => (
                <CommandItem
                  key={`practice-${item.slug}`}
                  value={`practice-${item.slug}`}
                  onSelect={() =>
                    navigateAndClose(
                      `/practice/${item.category}?cmd=${encodeURIComponent(item.slug)}`
                    )
                  }
                >
                  <span className="ca-cmdk-item-icon">&gt;_</span>
                  <span className="ca-cmdk-item-label">
                    Practice: <code className="ca-cmdk-inline-code">{item.name}</code>
                  </span>
                  <CommandShortcut>{item.category}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>

      <div className="ca-cmdk-footer">
        <span>
          <kbd className="ca-kbd">↑↓</kbd> Navigate
        </span>
        <span>
          <kbd className="ca-kbd">↵</kbd> Open
        </span>
        <span>
          <kbd className="ca-kbd">?</kbd> Shortcuts
        </span>
      </div>
    </CommandDialog>
  );
}

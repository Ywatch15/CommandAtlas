'use client';
import { useState, useEffect, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import CategoryTile from '@/components/command/CategoryTile.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { CATEGORY_GROUPS } from '@/lib/categoryGroups.js';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';

export default function CategoriesPageClient({ staticAllCategories = [], categoryCounts = {} }) {
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [counts, setCounts] = useState(categoryCounts);
  const [filterQuery, setFilterQuery] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadLocal() {
      const offline = isClientOffline();
      if (active) setOfflineMode(offline);
      try {
        const [localCats, localCmds] = await Promise.all([
          db.categories.toArray(),
          db.commands.toArray(),
        ]);
        if (!active) return;
        setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));

        const localMap = {};
        for (const cmd of localCmds) {
          const k = (cmd.frontmatter?.category || cmd.category || '').split('/')[0];
          if (k) localMap[k] = (localMap[k] || 0) + 1;
        }
        setCounts(offline ? localMap : { ...categoryCounts, ...localMap });
      } catch {
        if (!active) return;
        if (offline) {
          setAllCategories([]);
          setCounts({});
        }
      }
    }
    loadLocal();
    const unsub = subscribeOnlineStatus(loadLocal);
    return () => {
      active = false;
      unsub();
    };
  }, [staticAllCategories, categoryCounts]);

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const normalizedQuery = filterQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return allCategories || [];
    return (allCategories || []).filter((cat) => {
      const name = (cat.frontmatter?.name || cat.name || cat.slug || '').toLowerCase();
      const desc = (cat.frontmatter?.description || cat.description || '').toLowerCase();
      const slug = (cat.slug || '').toLowerCase();
      return (
        name.includes(normalizedQuery) ||
        desc.includes(normalizedQuery) ||
        slug.includes(normalizedQuery)
      );
    });
  }, [allCategories, normalizedQuery]);

  const groupedSections = useMemo(() => {
    const bySlug = new Map((filteredCategories || []).map((c) => [c.slug, c]));
    const assigned = new Set();

    const sections = CATEGORY_GROUPS.map((group) => {
      const items = group.slugs.map((s) => bySlug.get(s)).filter(Boolean);
      items.forEach((c) => assigned.add(c.slug));
      return { ...group, items };
    }).filter((g) => g.items.length > 0);

    const extras = (filteredCategories || []).filter((c) => !assigned.has(c.slug));
    if (extras.length > 0) {
      const cloudGroup = sections.find((s) => s.id === 'cloud-and-devops');
      if (cloudGroup) {
        cloudGroup.items.push(...extras);
      } else {
        sections.push({
          id: 'cloud-and-devops',
          title: 'Cloud and DevOps',
          items: extras,
        });
      }
    }

    return sections;
  }, [filteredCategories]);

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-8">
        {/* Header + Filter Topics Input */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-border-subtle">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Topic Directory
            </span>
            <div className="flex flex-wrap items-center gap-3 mt-1 mb-2">
              <h1 className="font-display text-[26px] sm:text-[32px] font-medium text-text-primary tracking-tight">
                Command Categories
              </h1>
              <Badge variant="accent" className="font-mono">
                {filteredCategories.length} / {allCategories.length} topics
              </Badge>
            </div>
            <p className="text-[14px] text-text-secondary leading-relaxed max-w-[640px]">
              Browse every terminal domain in CommandAtlas, organized across shell internals,
              containers, networking, text processing, and DevOps infrastructure.
            </p>
          </div>

          <div className="w-full md:w-[320px] shrink-0">
            <label htmlFor="filter-topics-input" className="ca-sr-only">
              Filter topics
            </label>
            <div className="relative flex items-center">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none absolute left-3.5 text-text-muted"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="filter-topics-input"
                type="search"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter topics..."
                aria-label="Filter topics"
                className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-lg bg-recessed text-text-primary placeholder:text-text-muted border border-border-subtle hover:border-border-section focus-visible:border-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary text-[14px] transition-colors duration-150"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label="Clear topic filter"
                  className="absolute right-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-text-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Grouped Category Tiles */}
        {groupedSections.length === 0 ? (
          offlineMode && allCategories.length === 0 ? (
            <EmptyState
              title="No offline packs downloaded"
              message="You are currently offline and no command packs are saved in IndexedDB yet. Reconnect or open Settings to manage downloaded packs."
              actionLabel="Open Settings"
              href="/settings"
            />
          ) : (
            <EmptyState
              title="No matching topics"
              message={`No command categories match "${filterQuery.trim()}". Try clearing the filter to browse all ${allCategories.length} topics.`}
              actionLabel="Clear topic filter"
              onAction={() => setFilterQuery('')}
            />
          )
        ) : (
          <div className="flex flex-col gap-10">
            {groupedSections.map((group) => (
              <section key={group.id} aria-labelledby={`cat-group-${group.id}`}>
                <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-border-subtle">
                  <h2
                    id={`cat-group-${group.id}`}
                    className="font-display text-[17px] font-medium text-text-primary tracking-tight"
                  >
                    {group.title}
                  </h2>
                  <span className="text-[12px] font-mono text-text-muted">
                    {group.items.length} {group.items.length === 1 ? 'topic' : 'topics'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {group.items.map((cat) => (
                    <CategoryTile key={cat.slug} category={cat} count={counts[cat.slug] || 0} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandCard from '@/components/command/CommandCard.jsx';
import { CategoryIcon } from '@/components/command/CategoryTile.jsx';
import SortFilterBar from '@/components/common/SortFilterBar.jsx';
import TopicFilterBar from '@/components/common/TopicFilterBar.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import Badge from '@/components/ui/Badge.jsx';
import SegmentedControl from '@/components/ui/SegmentedControl.jsx';
import { SkeletonCard, useDelayedSkeleton } from '@/components/ui/Skeleton.jsx';
import { useIndexedDBCategory } from '@/lib/db/hooks.js';
import { extractCommandSummary } from '@/lib/markdown.js';
import { useGlobalKeybindings, nextWrappedIndex } from '@/lib/hooks/useGlobalKeybindings.js';

const CLOUD_PROVIDERS = [
  { id: 'aws', label: 'AWS' },
  { id: 'azure', label: 'Azure' },
  { id: 'gcp', label: 'GCP' },
];

const DIFFICULTY_RANK = { beginner: 1, intermediate: 2, advanced: 3 };

function sortCommands(list, sortBy) {
  return [...list].sort((a, b) => {
    const nameA = (a.frontmatter?.name || a.name || a.slug || '').toLowerCase();
    const nameB = (b.frontmatter?.name || b.name || b.slug || '').toLowerCase();
    if (sortBy === 'name-desc') return nameB.localeCompare(nameA);
    if (sortBy === 'diff-asc' || sortBy === 'diff-desc') {
      const rankA =
        DIFFICULTY_RANK[(a.frontmatter?.difficulty || 'intermediate').toLowerCase()] || 2;
      const rankB =
        DIFFICULTY_RANK[(b.frontmatter?.difficulty || 'intermediate').toLowerCase()] || 2;
      if (rankA !== rankB) return sortBy === 'diff-asc' ? rankA - rankB : rankB - rankA;
      return nameA.localeCompare(nameB);
    }
    return nameA.localeCompare(nameB);
  });
}

export default function CategoryPageClient({
  slug,
  staticCategory,
  staticCommands,
  staticAllCategories,
}) {
  const router = useRouter();
  const { category, commands, allCategories, loading } = useIndexedDBCategory(
    slug,
    staticCategory,
    staticCommands,
    staticAllCategories
  );
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [sortBy, setSortBy] = useState('name-asc');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedDifficulties, setSelectedDifficulties] = useState(() => new Set());
  const showSkeleton = useDelayedSkeleton(loading && (!commands || commands.length === 0), 150);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem('ca_category_view');
      if (saved === 'grid' || saved === 'list') setViewMode(saved);
    } catch {
      // ignore storage unavailable
    }
  }, []);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      window.sessionStorage.setItem('ca_category_view', mode);
    } catch {
      // ignore
    }
  };

  const toggleDifficultyFilter = (diff) => {
    setSelectedDifficulties((prev) => {
      const next = new Set(prev);
      if (next.has(diff)) next.delete(diff);
      else next.add(diff);
      return next;
    });
  };

  const resetFilters = () => {
    setSelectedDifficulties(new Set());
    setSortBy('name-asc');
  };

  const allCmds = useMemo(() => commands || [], [commands]);

  const filteredCommands = useMemo(() => {
    const matching =
      selectedDifficulties.size === 0
        ? allCmds
        : allCmds.filter((cmd) =>
            selectedDifficulties.has((cmd.frontmatter?.difficulty || 'intermediate').toLowerCase())
          );
    return sortCommands(matching, sortBy);
  }, [allCmds, selectedDifficulties, sortBy]);

  const cloudSections = useMemo(() => {
    if (slug !== 'cloud-cli') return [];
    const groups = CLOUD_PROVIDERS.map((provider) => ({
      id: provider.id,
      label: provider.label,
      items: filteredCommands.filter((cmd) => {
        const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) => String(t).toLowerCase());
        return tags.includes(provider.id);
      }),
    })).filter((g) => g.items.length > 0);

    const generalItems = filteredCommands.filter((cmd) => {
      const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) => String(t).toLowerCase());
      return !tags.includes('aws') && !tags.includes('azure') && !tags.includes('gcp');
    });

    if (generalItems.length > 0) {
      groups.push({ id: 'general', label: 'General', items: generalItems });
    }
    return groups;
  }, [filteredCommands, slug]);

  const orderedCommands = useMemo(() => {
    if (slug === 'cloud-cli') {
      return cloudSections.flatMap((g) => g.items);
    }
    return filteredCommands;
  }, [slug, cloudSections, filteredCommands]);

  const selectedSlug =
    selectedIndex >= 0 && selectedIndex < orderedCommands.length
      ? orderedCommands[selectedIndex].slug
      : null;

  useGlobalKeybindings({
    isEnabled: orderedCommands.length > 0,
    onNavNext: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, 1, orderedCommands.length));
    },
    onNavPrev: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, -1, orderedCommands.length));
    },
  });

  useEffect(() => {
    setSelectedIndex(-1);
  }, [slug, sortBy, selectedDifficulties.size]);

  useEffect(() => {
    if (!selectedSlug) return;
    const cardEl = document.querySelector(`[data-command-slug="${selectedSlug}"]`);
    if (cardEl && typeof cardEl.scrollIntoView === 'function') {
      cardEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return undefined;
    const handleEnter = (e) => {
      if (e.key !== 'Enter') return;
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (['INPUT', 'TEXTAREA', 'SELECT', 'A', 'BUTTON'].includes(tag)) return;
      e.preventDefault();
      router.push(`/command/${selectedSlug}`);
    };
    window.addEventListener('keydown', handleEnter);
    return () => window.removeEventListener('keydown', handleEnter);
  }, [selectedSlug, router]);

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
    active: cat.slug === slug,
  }));

  if (!category) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div className="w-full max-w-[1440px] mx-auto">
          <EmptyState
            title="Category not found"
            message={`The category "${slug}" could not be found in the local command corpus.`}
            actionLabel="Browse all categories"
            href="/categories"
          />
        </div>
      </AppShell>
    );
  }

  const categoryName = category.frontmatter?.name || category.name || slug;
  const categoryDesc = category.frontmatter?.description || category.description || '';

  const renderCommandCard = (cmd) => (
    <CommandCard
      key={cmd.slug}
      slug={cmd.slug}
      name={cmd.frontmatter?.name || cmd.name || cmd.slug}
      summary={extractCommandSummary(cmd)}
      difficulty={cmd.frontmatter?.difficulty}
      supportedOS={cmd.frontmatter?.supportedOS}
      category={categoryName}
      categorySlug={slug}
      variant={viewMode}
      isSelected={cmd.slug === selectedSlug}
    />
  );

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-6 min-w-0">
        {/* Shared Topic Filter Strip */}
        <TopicFilterBar
          label="Browse Topics:"
          items={[
            {
              key: 'all-categories',
              label: 'All Categories',
              href: '/categories',
              active: false,
            },
            ...(allCategories || []).map((cat) => ({
              key: cat.slug,
              label: cat.frontmatter?.name || cat.name || cat.slug,
              iconSlug: cat.slug,
              href: `/category/${cat.slug}`,
              active: cat.slug === slug,
            })),
          ]}
        />

        {/* Category Header with Icon, Count, and Description */}
        <header className="pb-6 border-b border-border-subtle">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-accent-bg border border-accent-primary/25 text-accent-primary shrink-0">
              <CategoryIcon slug={slug} size={18} active />
            </span>
            <h1 className="font-display text-[26px] sm:text-[32px] font-medium text-text-primary tracking-tight break-words">
              {categoryName}
            </h1>
            <Badge variant="accent" className="font-mono shrink-0">
              {selectedDifficulties.size > 0
                ? `${filteredCommands.length} / ${allCmds.length} commands`
                : `${allCmds.length} ${allCmds.length === 1 ? 'command' : 'commands'}`}
            </Badge>
          </div>
          {categoryDesc && (
            <p className="text-[14px] text-text-secondary leading-relaxed max-w-[780px] break-words">
              {categoryDesc}
            </p>
          )}
        </header>

        {/* Shared Sort & Difficulty Filter Toolbar + Grid/List Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div className="flex-1 min-w-0">
            <SortFilterBar
              sortBy={sortBy}
              onSortChange={setSortBy}
              selectedDifficulties={selectedDifficulties}
              onToggleDifficulty={toggleDifficultyFilter}
              className="mb-0"
            />
          </div>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <span className="text-[12.5px] font-medium text-text-muted">View:</span>
            <SegmentedControl
              value={viewMode}
              onChange={handleViewModeChange}
              ariaLabel="Layout view mode"
              options={[
                { value: 'grid', label: 'Grid' },
                { value: 'list', label: 'List' },
              ]}
            />
          </div>
        </div>

        {/* Commands Grid / List / Skeleton / Empty State */}
        <section aria-label={`${categoryName} commands`}>
          {showSkeleton ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : filteredCommands.length === 0 ? (
            selectedDifficulties.size > 0 ? (
              <EmptyState
                title="No commands match selected difficulty"
                message={`No commands in ${categoryName} match the active difficulty filter.`}
                actionLabel="Reset difficulty filters"
                onAction={resetFilters}
              />
            ) : (
              <EmptyState
                title="No commands in this category yet"
                message="Install content packs or browse another topic to explore commands."
                actionLabel="Browse all categories"
                href="/categories"
              />
            )
          ) : slug === 'cloud-cli' ? (
            <div className="flex flex-col gap-8">
              {cloudSections.map((group) => (
                <section key={group.id} aria-labelledby={`heading-${group.id}`}>
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-border-subtle">
                    <h2
                      id={`heading-${group.id}`}
                      className="font-display text-[17px] font-medium text-text-primary"
                    >
                      {group.label}
                    </h2>
                    <span className="text-[12px] font-mono text-text-muted">
                      {group.items.length} cmds
                    </span>
                  </div>
                  <div
                    className={
                      viewMode === 'list'
                        ? 'ca-stagger flex flex-col gap-2.5 w-full'
                        : 'ca-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full'
                    }
                  >
                    {group.items.map(renderCommandCard)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div
              className={
                viewMode === 'list'
                  ? 'ca-stagger flex flex-col gap-2.5 w-full'
                  : 'ca-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full'
              }
            >
              {filteredCommands.map(renderCommandCard)}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

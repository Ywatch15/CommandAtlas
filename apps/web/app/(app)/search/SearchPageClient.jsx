'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import SearchBar from '@/components/search/SearchBar.jsx';
import ErrorDecoderBox from '@/components/errors/ErrorDecoderBox.jsx';
import SearchResultRow from '@/components/search/SearchResultRow.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import FacetSidebar from '@/components/search/FacetSidebar.jsx';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { SkeletonCard, useDelayedSkeleton } from '@/components/ui/Skeleton.jsx';
import { performSearch, loadSearchIndex } from '@/lib/search/index.js';
import { getEmptyResultSuggestions } from '@/lib/search/fallbackTasks.js';
import { logZeroResultQuery } from '@/lib/analytics/zeroResults.js';
import { db } from '@/lib/db/index.js';

export default function SearchPageClient({ staticAllCategories = [] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [facets, setFacets] = useState({
    category: null,
    difficulty: null,
    supportedOS: null,
  });

  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const showSkeleton = useDelayedSkeleton(isSearching, 150);
  const [searchIndexData, setSearchIndexData] = useState(null);
  const [commandsMap, setCommandsMap] = useState(new Map());
  const [tasksMap, setTasksMap] = useState(new Map());
  const loggedQueriesRef = useRef(new Set());

  useEffect(() => {
    const syncOnline = () => setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  useEffect(() => {
    loadSearchIndex().then((idx) => {
      if (idx) setSearchIndexData(idx);
    });
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
  }, [searchParams]);

  const handleQueryChange = (newQuery) => {
    setQuery(newQuery);
    const params = new URLSearchParams(searchParams.toString());
    if (newQuery) {
      params.set('q', newQuery);
    } else {
      params.delete('q');
    }
    router.replace(`/search?${params.toString()}`);
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    let isCurrent = true;
    async function runSearch() {
      setIsSearching(true);
      try {
        const hits = await performSearch(trimmed, facets);
        if (!isCurrent) return;
        setResults(hits);
        setHasSearched(true);

        const cmdSlugs = hits.filter((h) => h.type !== 'task').map((h) => h.slug);
        const taskSlugs = hits.filter((h) => h.type === 'task').map((h) => h.slug);

        if (cmdSlugs.length > 0) {
          const localCmds = await db.commands.where('slug').anyOf(cmdSlugs).toArray();
          const map = new Map();
          for (const c of localCmds) map.set(c.slug, c);
          if (isCurrent) setCommandsMap(map);
        }
        if (taskSlugs.length > 0) {
          try {
            const localTasks = await db.tasks.where('slug').anyOf(taskSlugs).toArray();
            const tMap = new Map();
            for (const t of localTasks) tMap.set(t.slug, t);
            if (isCurrent) setTasksMap(tMap);
          } catch {
            // db.tasks fallback
          }
        }
      } finally {
        if (isCurrent) setIsSearching(false);
      }
    }

    runSearch();
    return () => {
      isCurrent = false;
    };
  }, [query, facets]);

  // Debounced zero-result analytics logging so maintainers can author missing tasks
  useEffect(() => {
    const clean = query.trim().toLowerCase();
    if (!hasSearched || !clean || clean.length < 2 || results.length > 0) return;
    if (loggedQueriesRef.current.has(clean)) return;

    const timer = setTimeout(() => {
      loggedQueriesRef.current.add(clean);
      logZeroResultQuery(clean);
    }, 600);

    return () => clearTimeout(timer);
  }, [query, results.length, hasSearched]);

  const indexFacets = useMemo(() => searchIndexData?.facets || {}, [searchIndexData]);

  const { answerHits, commandHits, answersFirst } = useMemo(() => {
    const answers = results.filter((r) => r.type === 'task');
    const cmds = results.filter((r) => r.type !== 'task');
    const isQuestionFirst =
      results[0]?.isQuestion || (answers.length > 0 && results[0]?.type === 'task');
    return {
      answerHits: answers,
      commandHits: cmds,
      answersFirst: Boolean(isQuestionFirst),
    };
  }, [results]);

  const emptySuggestions = useMemo(() => {
    if (results.length > 0 || !searchIndexData) {
      return { closestTasks: [], popularTasks: [] };
    }
    return getEmptyResultSuggestions(query, searchIndexData, { closestLimit: 5, popularLimit: 6 });
  }, [query, results.length, searchIndexData]);

  const renderAnswerSection = () =>
    answerHits.length > 0 && (
      <section aria-label="Answers" className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border-subtle pb-1.5">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-accent-primary m-0">
            Answers ({answerHits.length})
          </h2>
        </div>
        <div className="ca-stagger flex flex-col gap-3">
          {answerHits.map((hit) => {
            const meta = Object.hasOwn(indexFacets, hit.slug) ? indexFacets[hit.slug] : {};
            const taskData = tasksMap.get(hit.slug) || {
              slug: hit.slug,
              question: meta.question || hit.slug,
              commands: meta.commands || [],
              category: meta.category || '',
              difficulty: meta.difficulty || '',
              supportedOS: meta.supportedOS || [],
            };
            return <SearchResultRow key={hit.slug} command={taskData} hit={hit} />;
          })}
        </div>
      </section>
    );

  const renderCommandSection = () =>
    commandHits.length > 0 && (
      <section aria-label="Commands" className="flex flex-col gap-3">
        {answerHits.length > 0 && (
          <div className="flex items-center justify-between border-b border-border-subtle pb-1.5">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted m-0">
              Commands ({commandHits.length})
            </h2>
          </div>
        )}
        <div className="ca-stagger flex flex-col gap-3">
          {commandHits.map((hit) => {
            const meta = Object.hasOwn(indexFacets, hit.slug) ? indexFacets[hit.slug] : {};
            const cmdData = commandsMap.get(hit.slug) || {
              slug: hit.slug,
              name: hit.slug,
              category: meta.category || '',
              difficulty: meta.difficulty || '',
              supportedOS: meta.supportedOS || [],
              hasBuilder: Boolean(meta.hasBuilder),
            };
            return (
              <SearchResultRow
                key={hit.slug}
                command={{ ...cmdData, hasBuilder: Boolean(meta.hasBuilder || cmdData.hasBuilder) }}
                hit={hit}
              />
            );
          })}
        </div>
      </section>
    );

  const hasActiveQueryOrFacet =
    Boolean(query.trim()) ||
    Boolean(facets.category) ||
    Boolean(facets.difficulty) ||
    Boolean(facets.supportedOS);

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-medium tracking-tight mb-4 text-text-primary">
            Search Commands &amp; Answers
          </h1>
          <SearchBar value={query} onChange={handleQueryChange} />
          {isOffline && (
            <div
              role="status"
              aria-live="polite"
              className="mt-3 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--callout-warn-border)] bg-[var(--callout-warn-bg)] px-3 py-1.5 text-[12.5px] font-medium text-warning"
            >
              <span className="w-2 h-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
              <span>Searching installed packs only</span>
            </div>
          )}
          <div className="mt-4">
            <ErrorDecoderBox compact />
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-stretch md:items-start w-full">
          <FacetSidebar
            facets={facets}
            onFacetChange={setFacets}
            categories={staticAllCategories}
          />

          <main className="flex-1 min-w-0 flex flex-col gap-6">
            {showSkeleton ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <SkeletonCard key={idx} />
                ))}
              </div>
            ) : results.length > 0 ? (
              answersFirst ? (
                <>
                  {renderAnswerSection()}
                  {renderCommandSection()}
                </>
              ) : (
                <>
                  {renderCommandSection()}
                  {renderAnswerSection()}
                </>
              )
            ) : (
              <div className="flex flex-col gap-5">
                <EmptyState
                  title={
                    query.trim()
                      ? `No results found matching "${query.trim()}"`
                      : 'Search CommandAtlas'
                  }
                  message={
                    query.trim()
                      ? 'This query was logged for future how-to coverage. Try one of the related answers or topics below.'
                      : 'Type a command name, alias, or question (e.g. "how do I find large files") to start searching.'
                  }
                  actionLabel={
                    hasActiveQueryOrFacet ? 'Reset Search & Filters' : 'Browse Categories'
                  }
                  onAction={
                    hasActiveQueryOrFacet
                      ? () => {
                          setFacets({ category: null, difficulty: null, supportedOS: null });
                          handleQueryChange('');
                        }
                      : undefined
                  }
                  href={hasActiveQueryOrFacet ? undefined : '/categories'}
                />

                {/* Try one of these: closest 5 tasks + 6 popular tasks + topic chips */}
                {(emptySuggestions.closestTasks.length > 0 ||
                  emptySuggestions.popularTasks.length > 0 ||
                  staticAllCategories.length > 0) && (
                  <Card className="p-5 flex flex-col gap-5">
                    <div>
                      <h2 className="font-display text-[17px] font-medium text-text-primary mb-1">
                        Try one of these
                      </h2>
                      <p className="text-[13px] text-text-secondary m-0">
                        Closest how-to answers by keyword overlap, popular tasks, and topic indexes.
                      </p>
                    </div>

                    {query.trim() && emptySuggestions.closestTasks.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
                          Closest Tasks ({emptySuggestions.closestTasks.length})
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {emptySuggestions.closestTasks.map((task) => (
                            <Link
                              key={`close-${task.slug}`}
                              href={`/how/${task.slug}`}
                              className="ca-press p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-accent-primary/60 flex items-center justify-between gap-2 no-underline"
                            >
                              <span className="text-[13.5px] font-medium text-text-primary truncate">
                                {task.question}
                              </span>
                              <Badge className="shrink-0 capitalize">{task.category}</Badge>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {emptySuggestions.popularTasks.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                          Popular How-To Tasks ({emptySuggestions.popularTasks.length})
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {emptySuggestions.popularTasks.map((task) => (
                            <Link
                              key={`pop-${task.slug}`}
                              href={`/how/${task.slug}`}
                              className="ca-press p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-border-section flex items-center justify-between gap-2 no-underline"
                            >
                              <span className="text-[13.5px] font-medium text-text-primary truncate">
                                {task.question}
                              </span>
                              {task.commands?.[0] && (
                                <Badge variant="accent" className="shrink-0 font-mono">
                                  $ {task.commands[0]}
                                </Badge>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {staticAllCategories.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                          Browse Topics
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {staticAllCategories.map((cat) => (
                            <Chip key={cat.slug} href={`/category/${cat.slug}`}>
                              {cat.frontmatter?.name || cat.name || cat.slug}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </AppShell>
  );
}

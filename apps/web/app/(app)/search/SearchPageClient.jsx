'use client';
import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import SearchBar from '@/components/search/SearchBar.jsx';
import SearchResultRow from '@/components/search/SearchResultRow.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import FacetSidebar from '@/components/search/FacetSidebar.jsx';
import { performSearch, loadSearchIndex } from '@/lib/search/index.js';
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
  const [indexFacets, setIndexFacets] = useState({});
  const [commandsMap, setCommandsMap] = useState(new Map());
  const [tasksMap, setTasksMap] = useState(new Map());

  useEffect(() => {
    loadSearchIndex().then((idx) => {
      if (idx?.facets) setIndexFacets(idx.facets);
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
    if (!query.trim()) {
      setResults([]);
      return;
    }

    let isCurrent = true;
    async function runSearch() {
      const hits = await performSearch(query, facets);
      if (!isCurrent) return;
      setResults(hits);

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
          // db.tasks upgrade fallback
        }
      }
    }

    runSearch();
    return () => {
      isCurrent = false;
    };
  }, [query, facets]);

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
            };
            return <SearchResultRow key={hit.slug} command={cmdData} hit={hit} />;
          })}
        </div>
      </section>
    );

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-medium tracking-tight mb-4 text-text-primary">
            Search Commands &amp; Answers
          </h1>
          <SearchBar value={query} onChange={handleQueryChange} />
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-stretch md:items-start w-full">
          <FacetSidebar
            facets={facets}
            onFacetChange={setFacets}
            categories={staticAllCategories}
          />

          <div className="flex-1 min-w-0 flex flex-col gap-6">
            {results.length > 0 ? (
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
              <EmptyState
                title={query ? `No commands found matching "${query}"` : 'Search CommandAtlas'}
                message={
                  query
                    ? 'Try checking for typos, searching for broader terms, or removing facet filters.'
                    : 'Type a command name, alias, or question (e.g. "how do I find large files") to start searching.'
                }
                actionLabel={
                  query || facets.category || facets.difficulty || facets.supportedOS
                    ? 'Reset Search & Filters'
                    : 'Browse Categories'
                }
                onAction={
                  query || facets.category || facets.difficulty || facets.supportedOS
                    ? () => {
                        setFacets({ category: null, difficulty: null, supportedOS: null });
                        handleQueryChange('');
                      }
                    : undefined
                }
                href={
                  query || facets.category || facets.difficulty || facets.supportedOS
                    ? undefined
                    : '/categories'
                }
              />
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

'use client';
import { useState, useEffect } from 'react';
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
  const [commandsMap, setCommandsMap] = useState(new Map());

  useEffect(() => {
    loadSearchIndex();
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

      const slugs = hits.map((h) => h.slug);
      if (slugs.length > 0) {
        const localCmds = await db.commands.where('slug').anyOf(slugs).toArray();
        const map = new Map();
        for (const c of localCmds) map.set(c.slug, c);
        if (isCurrent) setCommandsMap(map);
      }
    }

    runSearch();
    return () => {
      isCurrent = false;
    };
  }, [query, facets]);

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-display text-[28px] font-medium tracking-tight mb-4 text-text-primary">
            Search Commands
          </h1>
          <SearchBar value={query} onChange={handleQueryChange} />
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-6 items-stretch md:items-start w-full">
          <FacetSidebar
            facets={facets}
            onFacetChange={setFacets}
            categories={staticAllCategories}
          />

          <main className="flex-1 min-w-0 flex flex-col gap-3">
            {results.length > 0 ? (
              <div className="ca-stagger flex flex-col gap-3">
                {results.map((hit) => {
                  const cmdData = commandsMap.get(hit.slug) || {
                    slug: hit.slug,
                    name: hit.slug,
                  };
                  return <SearchResultRow key={hit.slug} command={cmdData} />;
                })}
              </div>
            ) : (
              <EmptyState
                title={query ? `No commands found matching "${query}"` : 'Search CommandAtlas'}
                message={
                  query
                    ? 'Try checking for typos, searching for broader terms, or removing facet filters.'
                    : 'Type a command name, alias, or intent (e.g. "search text") to start searching.'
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
          </main>
        </div>
      </div>
    </AppShell>
  );
}

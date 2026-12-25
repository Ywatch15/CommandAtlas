'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const inflightCache = new Map();

export function useCommandSearch(
  query,
  {
    delayMs = 180,
    pageSize = 24,
    fetcher, // optional async (q, signal) => items[]; if omitted, pass localItems
    localItems = [],
  } = {}
) {
  const safeQuery = typeof query === 'string' ? query.trim() : '';
  const [debouncedQuery, setDebouncedQuery] = useState(safeQuery);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(safeQuery);
      setPage(1);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [safeQuery, delayMs]);

  useEffect(() => {
    if (abortRef.current) abortRef.current.abort();

    if (!fetcher) {
      const q = debouncedQuery.toLowerCase();
      const matched = q
        ? localItems.filter((item) =>
            `${item.slug || ''} ${item.title || ''} ${item.domain || ''}`.toLowerCase().includes(q)
          )
        : localItems;
      setResults(matched);
      setLoading(false);
      setError(null);
      return;
    }

    const cacheKey = debouncedQuery.toLowerCase();
    const controller = new AbortController();
    abortRef.current = controller;

    let promise = inflightCache.get(cacheKey);
    if (!promise) {
      setLoading(true);
      promise = Promise.resolve(fetcher(debouncedQuery, controller.signal)).finally(() => {
        if (inflightCache.get(cacheKey) === promise) {
          inflightCache.delete(cacheKey);
        }
      });
      inflightCache.set(cacheKey, promise);
    }

    promise
      .then((data) => {
        if (controller.signal.aborted) return;
        setResults(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, fetcher, localItems]);

  const paginatedResults = useMemo(
    () => results.slice(0, page * pageSize),
    [results, page, pageSize]
  );

  return {
    query: debouncedQuery,
    results: paginatedResults,
    totalCount: results.length,
    hasMore: paginatedResults.length < results.length,
    loadMore: () => setPage((p) => p + 1),
    loading,
    error,
  };
}

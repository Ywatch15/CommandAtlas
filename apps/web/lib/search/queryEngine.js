/**
 * queryEngine.js — Deterministic, field-weighted, rule-based search engine.
 * ARCHITECTURE.md §9
 */

import { MATCH_TYPE_MULTIPLIER } from '@commandatlas/shared/constants.js';
import { MAX_SEARCH_QUERY_LENGTH, MAX_SEARCH_TOKENS } from '@commandatlas/shared/security.js';
import { findFuzzyCandidates } from './fuzzyMatch.js';

/**
 * Tokenizes search query with strict bounds to prevent CPU/ReDoS exhaustion.
 * @param {string} rawQuery
 * @returns {string[]}
 */
export function tokenizeQuery(rawQuery) {
  if (!rawQuery || typeof rawQuery !== 'string') return [];
  const bounded = rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH);
  return bounded
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t.length > 0)
    .slice(0, MAX_SEARCH_TOKENS);
}

/**
 * Executes a search query against a pre-built search index object.
 *
 * @param {string} rawQuery - raw text query
 * @param {object} indexData - pre-built index JSON { tokens, trigrams, facets }
 * @param {object} [facetsFilter] - { category, difficulty, supportedOS, tags }
 * @returns {Array<{ slug: string, score: number }>} ranked search results
 */
export function searchIndex(rawQuery, indexData, facetsFilter = null) {
  if (!rawQuery || typeof rawQuery !== 'string' || !indexData || !indexData.tokens) return [];

  const boundedQuery = rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH);
  const queryClean = boundedQuery.trim().toLowerCase();
  const queryTokens = tokenizeQuery(boundedQuery);
  if (queryTokens.length === 0) return [];

  const scores = new Map(); // slug => score

  const allIndexTokens = Object.keys(indexData.tokens);
  const trigramIdx = indexData.trigrams || {};

  for (const qToken of queryTokens) {
    // 1. Exact match lookups (Object.hasOwn prevents __proto__/constructor hits)
    const exactEntries = Object.hasOwn(indexData.tokens, qToken) ? indexData.tokens[qToken] : null;
    if (Array.isArray(exactEntries)) {
      for (const entry of exactEntries) {
        let mult = MATCH_TYPE_MULTIPLIER.EXACT;
        // Check for full phrase exact match bonus
        if (entry.phrase && entry.phrase === queryClean) {
          mult *= MATCH_TYPE_MULTIPLIER.INTENT_PHRASE_EXACT;
        }
        const scoreInc = entry.boost * mult;
        scores.set(entry.slug, (scores.get(entry.slug) || 0) + scoreInc);
      }
    }

    // 2. Prefix match lookups (if qToken length >= 2)
    if (qToken.length >= 2) {
      for (const idxToken of allIndexTokens) {
        if (idxToken !== qToken && idxToken.startsWith(qToken)) {
          const prefixEntries = Object.hasOwn(indexData.tokens, idxToken)
            ? indexData.tokens[idxToken]
            : null;
          if (!Array.isArray(prefixEntries)) continue;
          for (const entry of prefixEntries) {
            const scoreInc = entry.boost * MATCH_TYPE_MULTIPLIER.PREFIX;
            scores.set(entry.slug, (scores.get(entry.slug) || 0) + scoreInc);
          }
        }
      }
    }

    // 3. Fuzzy match lookups (if qToken length >= 3 and no exact matches found or secondary candidate)
    const fuzzyCandidateTokens = findFuzzyCandidates(qToken, trigramIdx, allIndexTokens);
    for (const fuzzyToken of fuzzyCandidateTokens) {
      const fuzzyEntries = Object.hasOwn(indexData.tokens, fuzzyToken)
        ? indexData.tokens[fuzzyToken]
        : null;
      if (Array.isArray(fuzzyEntries)) {
        for (const entry of fuzzyEntries) {
          const scoreInc = entry.boost * MATCH_TYPE_MULTIPLIER.FUZZY;
          scores.set(entry.slug, (scores.get(entry.slug) || 0) + scoreInc);
        }
      }
    }
  }

  // Convert scores to array
  let results = [];
  for (const [slug, score] of scores.entries()) {
    results.push({ slug, score });
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  // Apply Facets filtering via Set intersection (applied AFTER scoring, never affects score)
  if (facetsFilter && indexData.facets) {
    results = results.filter((item) => {
      const metadata = Object.hasOwn(indexData.facets, item.slug)
        ? indexData.facets[item.slug]
        : null;
      if (!metadata) return true;

      if (facetsFilter.category && metadata.category !== facetsFilter.category) {
        return false;
      }
      if (facetsFilter.difficulty && metadata.difficulty !== facetsFilter.difficulty) {
        return false;
      }
      if (
        facetsFilter.supportedOS &&
        facetsFilter.supportedOS.length > 0 &&
        !facetsFilter.supportedOS.some((os) => (metadata.supportedOS || []).includes(os))
      ) {
        return false;
      }
      if (
        facetsFilter.tags &&
        facetsFilter.tags.length > 0 &&
        !facetsFilter.tags.some((tag) => (metadata.tags || []).includes(tag))
      ) {
        return false;
      }

      return true;
    });
  }

  return results;
}

/**
 * queryEngine.js — Deterministic, field-weighted, rule-based search engine.
 * ARCHITECTURE.md §9 & ADR-015
 */

import { FIELD_BOOST, MATCH_TYPE_MULTIPLIER } from '@commandatlas/shared/constants.js';
import { MAX_SEARCH_QUERY_LENGTH, MAX_SEARCH_TOKENS } from '@commandatlas/shared/security.js';
import { findFuzzyCandidates } from './fuzzyMatch.js';
import { normalizeSearchQuery, tokenizeRaw } from './normalizer.js';

const SYNONYM_WEIGHT_MULTIPLIER = 0.45;

/**
 * Tokenizes search query with strict bounds to prevent CPU/ReDoS exhaustion.
 * @param {string} rawQuery
 * @returns {string[]}
 */
export function tokenizeQuery(rawQuery) {
  return tokenizeRaw(rawQuery).slice(0, MAX_SEARCH_TOKENS);
}

/**
 * Picks the best matching phrase for a slug given query tokens / cleaned string.
 */
function pickMatchedPhrase(slug, candidatePhrases, queryClean, queryTokens) {
  if (!candidatePhrases || candidatePhrases.length === 0) return null;

  let bestPhrase = null;
  let bestOverlap = 0;

  for (const phrase of candidatePhrases) {
    if (!phrase || typeof phrase !== 'string') continue;
    const pLower = phrase.toLowerCase().trim();
    if (pLower === queryClean) return phrase;

    const pTokens = tokenizeRaw(pLower);
    let overlap = 0;
    for (const qt of queryTokens) {
      if (pTokens.includes(qt)) overlap += 1;
    }
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestPhrase = phrase;
    }
  }

  return bestOverlap > 0 ? bestPhrase : null;
}

/**
 * Executes a search query against a pre-built search index object.
 *
 * @param {string} rawQuery - raw text query
 * @param {object} indexData - pre-built index JSON { tokens, trigrams, facets, synonyms }
 * @param {object} [facetsFilter] - { category, difficulty, supportedOS, tags }
 * @returns {Array<{ slug: string, score: number, type: string, matchedPhrase: string | null, isQuestion: boolean }>}
 */
export function searchIndex(rawQuery, indexData, facetsFilter = null) {
  if (!rawQuery || typeof rawQuery !== 'string' || !indexData || !indexData.tokens) return [];

  const norm = normalizeSearchQuery(rawQuery, indexData.synonyms || {});
  const boundedQuery = rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH);
  const queryClean = norm.normalizedQuery || boundedQuery.trim().toLowerCase();
  const queryTokens = norm.tokens;
  if (queryTokens.length === 0) return [];

  const scores = new Map(); // slug => score
  const matchedPhrasesBySlug = new Map(); // slug => Set<string>

  const allIndexTokens = Object.keys(indexData.tokens);
  const trigramIdx = indexData.trigrams || {};
  const facets = indexData.facets || {};

  const recordPhrase = (slug, phrase) => {
    if (!phrase) return;
    if (!matchedPhrasesBySlug.has(slug)) matchedPhrasesBySlug.set(slug, new Set());
    matchedPhrasesBySlug.get(slug).add(phrase);
  };

  const scoreTokens = (tokens, weightFactor, allowFuzzy) => {
    for (const qToken of tokens) {
      // 1. Exact match lookups (Object.hasOwn prevents __proto__/constructor hits)
      const exactEntries = Object.hasOwn(indexData.tokens, qToken)
        ? indexData.tokens[qToken]
        : null;
      if (Array.isArray(exactEntries)) {
        for (const entry of exactEntries) {
          let mult = MATCH_TYPE_MULTIPLIER.EXACT;
          if (entry.phrase && entry.phrase === queryClean) {
            mult *= MATCH_TYPE_MULTIPLIER.INTENT_PHRASE_EXACT;
          }
          if (entry.phrase) recordPhrase(entry.slug, entry.phrase);
          const scoreInc = entry.boost * mult * weightFactor;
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
              if (entry.phrase) recordPhrase(entry.slug, entry.phrase);
              const scoreInc = entry.boost * MATCH_TYPE_MULTIPLIER.PREFIX * weightFactor;
              scores.set(entry.slug, (scores.get(entry.slug) || 0) + scoreInc);
            }
          }
        }
      }

      // 3. Fuzzy match lookups (only on original base tokens, not synthetic synonyms)
      if (allowFuzzy) {
        const fuzzyCandidateTokens = findFuzzyCandidates(qToken, trigramIdx, allIndexTokens);
        for (const fuzzyToken of fuzzyCandidateTokens) {
          const fuzzyEntries = Object.hasOwn(indexData.tokens, fuzzyToken)
            ? indexData.tokens[fuzzyToken]
            : null;
          if (Array.isArray(fuzzyEntries)) {
            for (const entry of fuzzyEntries) {
              if (entry.phrase) recordPhrase(entry.slug, entry.phrase);
              const scoreInc = entry.boost * MATCH_TYPE_MULTIPLIER.FUZZY * weightFactor;
              scores.set(entry.slug, (scores.get(entry.slug) || 0) + scoreInc);
            }
          }
        }
      }
    }
  };

  scoreTokens(queryTokens, 1.0, true);
  if (norm.expandedTokens.length > 0) {
    scoreTokens(norm.expandedTokens, SYNONYM_WEIGHT_MULTIPLIER, false);
  }

  // Synonym tag matching + Task alsoAsked exact-phrase bonus
  const synTargetsSet = new Set(norm.synonymTargets);
  for (const [slug, meta] of Object.entries(facets)) {
    if (!Object.hasOwn(facets, slug) || !meta) continue;

    // If a synonym target is a tag on this record, grant tag-tier partial boost
    if (synTargetsSet.size > 0 && Array.isArray(meta.tags)) {
      for (const tag of meta.tags) {
        if (synTargetsSet.has(String(tag).toLowerCase())) {
          scores.set(slug, (scores.get(slug) || 0) + FIELD_BOOST.TAGS * SYNONYM_WEIGHT_MULTIPLIER);
        }
      }
    }

    // For tasks with multiple alsoAsked paraphrases, check exact phrase match and question token overlap
    if (meta.type === 'task' && scores.has(slug)) {
      if (meta.question) {
        const qTokens = new Set(tokenizeRaw(meta.question));
        let qHits = 0;
        for (const qt of queryTokens) {
          if (qTokens.has(qt)) qHits += 1;
        }
        if (qHits > 0) {
          const coverage = qHits / Math.max(1, queryTokens.length);
          scores.set(
            slug,
            (scores.get(slug) || 0) +
              qHits * FIELD_BOOST.NAME +
              coverage * FIELD_BOOST.INTENT_PHRASES
          );
        }
      }
      const taskPhrases = [
        ...(meta.question ? [meta.question] : []),
        ...(Array.isArray(meta.alsoAsked) ? meta.alsoAsked : []),
      ];
      for (const p of taskPhrases) {
        recordPhrase(slug, p);
        if (String(p).toLowerCase().trim() === queryClean) {
          scores.set(
            slug,
            (scores.get(slug) || 0) +
              FIELD_BOOST.INTENT_PHRASES * (MATCH_TYPE_MULTIPLIER.INTENT_PHRASE_EXACT - 1)
          );
        }
      }
    }
  }

  // Convert scores to array with type & matchedPhrase
  let results = [];
  for (const [slug, score] of scores.entries()) {
    const meta = Object.hasOwn(facets, slug) ? facets[slug] : null;
    const type = meta?.type || 'command';
    const candidatePhrases = matchedPhrasesBySlug.has(slug)
      ? Array.from(matchedPhrasesBySlug.get(slug))
      : [];
    const matchedPhrase = pickMatchedPhrase(slug, candidatePhrases, queryClean, queryTokens);

    results.push({
      slug,
      score,
      type,
      matchedPhrase,
      isQuestion: norm.isQuestion,
    });
  }

  // Sort: tasks above commands when raw query began with a question phrase; otherwise commands first
  results.sort((a, b) => {
    const aIsTask = a.type === 'task';
    const bIsTask = b.type === 'task';
    if (aIsTask !== bIsTask) {
      if (norm.isQuestion) return aIsTask ? -1 : 1;
      return aIsTask ? 1 : -1;
    }
    if (b.score !== a.score) return b.score - a.score;
    return a.slug.localeCompare(b.slug);
  });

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

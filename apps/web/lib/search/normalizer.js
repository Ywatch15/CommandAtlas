/**
 * normalizer.js — Deterministic offline query normalizer & synonym expander.
 * Zero AI/ML dependencies (ADR-001, ADR-015).
 */

import { MAX_SEARCH_QUERY_LENGTH, MAX_SEARCH_TOKENS } from '@commandatlas/shared/security.js';

// Ordered longest-first so multi-word prefixes match before shorter prefixes.
export const LEADING_QUESTION_PHRASES = Object.freeze([
  'what is the command to',
  'is there a way to',
  'how would i',
  'how can i',
  'how do i',
  'what command',
  'i want to',
  'i need to',
  'how to',
  'can i',
]);

const STOP_FILLERS = new Set(['the', 'a', 'an', 'on', 'in', 'to', 'my', 'for', 'of', 'with', 'do']);

export function tokenizeRaw(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .slice(0, MAX_SEARCH_QUERY_LENGTH)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t.length > 0);
}

/**
 * Strips leading natural-language question phrases and expands tokens via curated synonyms.
 *
 * @param {string} rawQuery
 * @param {Record<string, string[]>} [synonymsMap]
 * @returns {{
 *   rawQuery: string,
 *   normalizedQuery: string,
 *   strippedPhrase: string | null,
 *   isQuestion: boolean,
 *   tokens: string[],
 *   expandedTokens: string[],
 *   synonymTargets: string[]
 * }}
 */
export function normalizeSearchQuery(rawQuery, synonymsMap = {}) {
  if (!rawQuery || typeof rawQuery !== 'string') {
    return {
      rawQuery: '',
      normalizedQuery: '',
      strippedPhrase: null,
      isQuestion: false,
      tokens: [],
      expandedTokens: [],
      synonymTargets: [],
    };
  }

  const bounded = rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH);
  const collapsed = bounded.trim().toLowerCase().replace(/\s+/g, ' ');
  const withoutTrailingPunct = collapsed.replace(/[?!.]+$/g, '').trim();

  let strippedPhrase = null;
  let remainder = withoutTrailingPunct;

  for (const phrase of LEADING_QUESTION_PHRASES) {
    if (withoutTrailingPunct === phrase) {
      strippedPhrase = phrase;
      remainder = '';
      break;
    }
    if (withoutTrailingPunct.startsWith(`${phrase} `)) {
      strippedPhrase = phrase;
      remainder = withoutTrailingPunct.slice(phrase.length).trim();
      break;
    }
  }

  const isQuestion = Boolean(strippedPhrase);
  const baseTokens = tokenizeRaw(remainder || withoutTrailingPunct).slice(0, MAX_SEARCH_TOKENS);

  // Drop filler words only when non-filler tokens remain and we have multi-word input
  const meaningfulTokens =
    baseTokens.length > 2 ? baseTokens.filter((t) => !STOP_FILLERS.has(t)) : baseTokens;
  const finalBaseTokens = meaningfulTokens.length > 0 ? meaningfulTokens : baseTokens;

  const expandedSet = new Set();
  const targetsSet = new Set();
  const syn = synonymsMap && typeof synonymsMap === 'object' ? synonymsMap : {};

  for (const tok of finalBaseTokens) {
    if (Object.hasOwn(syn, tok) && Array.isArray(syn[tok])) {
      for (const target of syn[tok]) {
        const cleanTarget = String(target).toLowerCase().trim();
        if (!cleanTarget) continue;
        targetsSet.add(cleanTarget);
        for (const subTok of tokenizeRaw(cleanTarget)) {
          if (!finalBaseTokens.includes(subTok)) {
            expandedSet.add(subTok);
          }
        }
      }
    }
  }

  return {
    rawQuery: bounded,
    normalizedQuery: remainder || withoutTrailingPunct,
    strippedPhrase,
    isQuestion,
    tokens: finalBaseTokens,
    expandedTokens: Array.from(expandedSet).slice(0, MAX_SEARCH_TOKENS),
    synonymTargets: Array.from(targetsSet).slice(0, MAX_SEARCH_TOKENS),
  };
}

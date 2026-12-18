/**
 * 06-gen-search.js — Stage 06: Build inverted + trigram search indexes.
 */

import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { parse as parseYaml } from 'yaml';
import { GLOBAL_SEARCH_INDEX_BUDGET_BYTES, FIELD_BOOST } from '../../packages/shared/constants.js';

export function tokenizeText(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t.length > 0);
}

export function generateTrigrams(token) {
  if (!token || token.length < 2) return [];
  const padded = `^${token}$`;
  const trigrams = [];
  for (let i = 0; i <= padded.length - 3; i++) {
    trigrams.push(padded.substring(i, i + 3));
  }
  return trigrams;
}

function addTokenToIndex(indexObj, token, slug, boost, isPhrase = false, fullPhrase = '') {
  if (!indexObj.tokens[token]) {
    indexObj.tokens[token] = [];
  }
  const existing = indexObj.tokens[token].find((entry) => entry.slug === slug);
  if (existing) {
    if (boost > existing.boost) {
      existing.boost = boost;
    }
    if (isPhrase && fullPhrase && !existing.phrase) {
      existing.phrase = fullPhrase;
    }
  } else {
    const entry = { slug, boost };
    if (isPhrase) {
      entry.phrase = fullPhrase;
    }
    indexObj.tokens[token].push(entry);
  }

  const trigrams = generateTrigrams(token);
  for (const tri of trigrams) {
    if (!indexObj.trigrams[tri]) {
      indexObj.trigrams[tri] = [];
    }
    if (!indexObj.trigrams[tri].includes(token)) {
      indexObj.trigrams[tri].push(token);
    }
  }
}

export default async function genSearch(context, _options) {
  const searchDir = path.join(context.generatedDir, 'search-index');
  await fs.mkdir(searchDir, { recursive: true });

  const globalIndex = { tokens: {}, trigrams: {}, facets: {}, synonyms: {}, errors: [] };
  const perPackIndexes = new Map();

  // Load curated synonyms map if present (validated in stage 03)
  if (context.contentDir) {
    const synPath = path.join(context.contentDir, 'search', 'synonyms.yaml');
    try {
      const rawSyn = await fs.readFile(synPath, 'utf-8');
      const parsedSyn = parseYaml(rawSyn);
      const synMap =
        parsedSyn?.synonyms && typeof parsedSyn.synonyms === 'object' ? parsedSyn.synonyms : {};
      for (const [term, targets] of Object.entries(synMap)) {
        if (['__proto__', 'constructor', 'prototype'].includes(term)) continue;
        if (Array.isArray(targets)) {
          globalIndex.synonyms[term.toLowerCase().trim()] = targets.map((t) =>
            String(t).toLowerCase().trim()
          );
        }
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  const builderCommandSlugs = new Set(
    context.records.filter((r) => r.type === 'builder').map((r) => r.frontmatter?.command || r.slug)
  );

  for (const record of context.records) {
    if (record.type === 'category' || record.type === 'builder') continue;

    const slug = record.slug;
    const fm = record.frontmatter || {};
    const packId = (record.category || fm.category || '').split('/')[0] || 'global';

    if (!perPackIndexes.has(packId)) {
      perPackIndexes.set(packId, { tokens: {}, trigrams: {}, facets: {} });
    }
    const packIdx = perPackIndexes.get(packId);

    if (record.type === 'task') {
      // Tasks: question + alsoAsked go into the GLOBAL tier at intent-phrase weight
      const phrases = [
        ...(fm.question ? [fm.question] : []),
        ...(Array.isArray(fm.alsoAsked) ? fm.alsoAsked : []),
      ];

      for (const phrase of phrases) {
        const phraseLower = String(phrase).toLowerCase().trim();
        for (const t of tokenizeText(phraseLower)) {
          addTokenToIndex(globalIndex, t, slug, FIELD_BOOST.INTENT_PHRASES);
          addTokenToIndex(packIdx, t, slug, FIELD_BOOST.INTENT_PHRASES);
        }
      }

      // Referenced commands boost task recall when querying command + verb together
      for (const cmdSlug of fm.commands || []) {
        for (const t of tokenizeText(cmdSlug)) {
          addTokenToIndex(packIdx, t, slug, FIELD_BOOST.RELATED_COMMANDS);
        }
      }

      const category = fm.category || record.category || '';
      for (const t of tokenizeText(category)) {
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.CATEGORY);
      }

      for (const t of tokenizeText(record.body || '')) {
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.DESCRIPTION);
      }

      for (const idxOfChoice of [globalIndex, packIdx]) {
        if (!idxOfChoice.facets[slug]) {
          idxOfChoice.facets[slug] = {
            type: 'task',
            question: fm.question || slug,
            alsoAsked: Array.isArray(fm.alsoAsked) ? fm.alsoAsked : [],
            commands: Array.isArray(fm.commands) ? fm.commands : [],
            category: (fm.category || record.category || '').split('/')[0],
            difficulty: fm.difficulty,
            supportedOS: fm.supportedOS || [],
            tags: fm.tags || [],
          };
        }
      }
      continue;
    }

    if (record.type === 'error') {
      const topCategory = (fm.category || record.category || '').split('/')[0];
      globalIndex.errors.push({
        slug,
        title: fm.title || slug,
        tool: fm.tool || '',
        category: topCategory,
        signatures: Array.isArray(fm.signatures) ? fm.signatures : [],
        alsoSeenAs: Array.isArray(fm.alsoSeenAs) ? fm.alsoSeenAs : [],
      });

      for (const phrase of [
        fm.title || '',
        fm.tool || '',
        ...(Array.isArray(fm.signatures) ? fm.signatures : []),
        ...(Array.isArray(fm.alsoSeenAs) ? fm.alsoSeenAs : []),
      ]) {
        for (const t of tokenizeText(phrase)) {
          addTokenToIndex(packIdx, t, slug, FIELD_BOOST.INTENT_PHRASES);
        }
      }

      if (!packIdx.facets[slug]) {
        packIdx.facets[slug] = {
          type: 'error',
          title: fm.title || slug,
          tool: fm.tool || '',
          category: topCategory,
          difficulty: fm.difficulty,
          platforms: fm.platforms || [],
        };
      }
      continue;
    }

    // Commands & Workflows
    const nameTokens = tokenizeText(fm.title || fm.name || slug);
    for (const t of nameTokens) {
      addTokenToIndex(globalIndex, t, slug, FIELD_BOOST.NAME);
      addTokenToIndex(packIdx, t, slug, FIELD_BOOST.NAME);
    }

    const aliases = fm.aliases || (fm.alias ? [fm.alias] : []);
    for (const alias of aliases) {
      const aliasTokens = tokenizeText(alias);
      for (const t of aliasTokens) {
        addTokenToIndex(globalIndex, t, slug, FIELD_BOOST.ALIASES);
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.ALIASES);
      }
    }

    const intentPhrases = fm.intentPhrases || [];
    for (const phrase of intentPhrases) {
      const phraseLower = phrase.toLowerCase().trim();
      const pTokens = tokenizeText(phrase);
      for (const t of pTokens) {
        addTokenToIndex(globalIndex, t, slug, FIELD_BOOST.INTENT_PHRASES, true, phraseLower);
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.INTENT_PHRASES, true, phraseLower);
      }
    }

    const tags = fm.tags || [];
    for (const tag of tags) {
      for (const t of tokenizeText(tag)) {
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.TAGS);
      }
    }

    const category = fm.category || record.category || '';
    for (const t of tokenizeText(category)) {
      addTokenToIndex(packIdx, t, slug, FIELD_BOOST.CATEGORY);
    }

    const flags = fm.flags || [];
    for (const flagObj of flags) {
      const flagStr = typeof flagObj === 'string' ? flagObj : flagObj.flag;
      for (const t of tokenizeText(flagStr)) {
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.FLAGS);
      }
    }

    const related = fm.relatedCommands || [];
    for (const rel of related) {
      for (const t of tokenizeText(rel)) {
        addTokenToIndex(packIdx, t, slug, FIELD_BOOST.RELATED_COMMANDS);
      }
    }

    const summary = fm.summary || '';
    for (const t of tokenizeText(summary)) {
      addTokenToIndex(packIdx, t, slug, FIELD_BOOST.SUMMARY);
    }

    const body = record.body || '';
    for (const t of tokenizeText(body)) {
      addTokenToIndex(packIdx, t, slug, FIELD_BOOST.DESCRIPTION);
    }

    for (const idxOfChoice of [globalIndex, packIdx]) {
      if (!idxOfChoice.facets[slug]) {
        idxOfChoice.facets[slug] = {
          type: record.type,
          category: (fm.category || record.category || '').split('/')[0],
          difficulty: fm.difficulty,
          supportedOS: fm.supportedOS || [],
          tags: fm.tags || [],
          ...(builderCommandSlugs.has(slug) ? { hasBuilder: true } : {}),
        };
      }
    }
  }

  function sortIndexObject(indexObj) {
    const sortedTokens = {};
    for (const k of Object.keys(indexObj.tokens || {}).sort()) {
      sortedTokens[k] = [...indexObj.tokens[k]].sort((a, b) => a.slug.localeCompare(b.slug));
    }

    const sortedTrigrams = {};
    for (const k of Object.keys(indexObj.trigrams || {}).sort()) {
      sortedTrigrams[k] = [...indexObj.trigrams[k]].sort();
    }

    const sortedFacets = {};
    for (const k of Object.keys(indexObj.facets || {}).sort()) {
      sortedFacets[k] = indexObj.facets[k];
    }

    const result = { tokens: sortedTokens, trigrams: sortedTrigrams, facets: sortedFacets };
    if (indexObj.synonyms && Object.keys(indexObj.synonyms).length > 0) {
      const sortedSyn = {};
      for (const k of Object.keys(indexObj.synonyms).sort()) {
        sortedSyn[k] = indexObj.synonyms[k];
      }
      result.synonyms = sortedSyn;
    }
    if (Array.isArray(indexObj.errors) && indexObj.errors.length > 0) {
      result.errors = [...indexObj.errors].sort((a, b) => a.slug.localeCompare(b.slug));
    }
    return result;
  }

  // Write global index & enforce 300KB compressed budget (ADR-011)
  const globalPath = path.join(searchDir, 'global.search-index.json');
  const sortedGlobalIndex = sortIndexObject(globalIndex);
  const globalJson = JSON.stringify(sortedGlobalIndex);
  await fs.writeFile(globalPath, globalJson, 'utf-8');

  const rawBytes = Buffer.byteLength(globalJson, 'utf-8');
  const gzipBytes = zlib.gzipSync(Buffer.from(globalJson, 'utf-8')).length;
  if (gzipBytes > GLOBAL_SEARCH_INDEX_BUDGET_BYTES) {
    const err = new Error(
      `Global search index exceeds ${GLOBAL_SEARCH_INDEX_BUDGET_BYTES / 1024}KB compressed budget (gzip: ${gzipBytes} bytes, raw: ${rawBytes} bytes).`
    );
    err.isValidationError = true;
    err.failures = [{ file: globalPath, rule: 'global-index-budget', message: err.message }];
    throw err;
  }

  // Write per-pack indexes
  const sortedPackEntries = Array.from(perPackIndexes.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  for (const [packId, packIdx] of sortedPackEntries) {
    const packIdxPath = path.join(searchDir, `${packId}.search-index.json`);
    await fs.writeFile(packIdxPath, JSON.stringify(sortIndexObject(packIdx)), 'utf-8');
  }

  const errorIndexJson = JSON.stringify(sortedGlobalIndex.errors || []);
  const errorRawBytes = Buffer.byteLength(errorIndexJson, 'utf-8');
  const errorGzipBytes = zlib.gzipSync(Buffer.from(errorIndexJson, 'utf-8')).length;

  context.searchIndexes = perPackIndexes;
  context.globalSearchIndex = globalIndex;
  context.globalSearchStats = {
    rawBytes,
    gzipBytes,
    errorRawBytes,
    errorGzipBytes,
    budgetBytes: GLOBAL_SEARCH_INDEX_BUDGET_BYTES,
  };
  process.stdout.write(
    ` → search indexes generated (${perPackIndexes.size} pack(s), global ${(gzipBytes / 1024).toFixed(1)}KB gzip / ${(rawBytes / 1024).toFixed(1)}KB raw, errors ${(errorGzipBytes / 1024).toFixed(2)}KB gzip / ${(errorRawBytes / 1024).toFixed(2)}KB raw)`
  );
}

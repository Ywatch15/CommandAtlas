/**
 * fallbackTasks.js — Deterministic token-overlap & popular task suggestions
 * for zero-result search states (no AI/ML at runtime).
 */

import { normalizeSearchQuery, tokenizeRaw } from './normalizer.js';

export const POPULAR_TASK_SLUGS = Object.freeze([
  'how-find-large-files',
  'how-check-which-process-uses-a-port',
  'how-undo-last-git-commit',
  'how-see-disk-space',
  'how-search-text-in-files',
  'how-view-running-containers',
]);

/**
 * Computes the closest tasks by token overlap plus curated popular tasks.
 *
 * @param {string} rawQuery
 * @param {object} indexData - { facets, synonyms }
 * @param {{ closestLimit?: number, popularLimit?: number }} [options]
 * @returns {{
 *   closestTasks: Array<{ slug: string, question: string, category: string, commands: string[], overlap: number }>,
 *   popularTasks: Array<{ slug: string, question: string, category: string, commands: string[] }>
 * }}
 */
export function getEmptyResultSuggestions(
  rawQuery,
  indexData,
  { closestLimit = 5, popularLimit = 6 } = {}
) {
  const facets = indexData?.facets || {};
  const tasks = [];

  for (const [slug, meta] of Object.entries(facets)) {
    if (!Object.hasOwn(facets, slug) || !meta || meta.type !== 'task') continue;
    tasks.push({
      slug,
      question: meta.question || slug,
      alsoAsked: Array.isArray(meta.alsoAsked) ? meta.alsoAsked : [],
      commands: Array.isArray(meta.commands) ? meta.commands : [],
      category: meta.category || '',
    });
  }

  if (tasks.length === 0) {
    return { closestTasks: [], popularTasks: [] };
  }

  const norm = normalizeSearchQuery(rawQuery || '', indexData?.synonyms || {});
  const queryTokens = Array.from(new Set([...norm.tokens, ...norm.expandedTokens]));

  const scored = tasks.map((task) => {
    const taskTokens = new Set(
      tokenizeRaw(
        [task.question, ...task.alsoAsked, task.category, ...task.commands, task.slug].join(' ')
      )
    );

    let overlap = 0;
    for (const qt of queryTokens) {
      if (taskTokens.has(qt)) {
        overlap += 2;
      } else if (qt.length >= 3) {
        for (const tt of taskTokens) {
          if (tt.startsWith(qt) || qt.startsWith(tt)) {
            overlap += 1;
            break;
          }
        }
      }
    }

    return { ...task, overlap };
  });

  scored.sort((a, b) => {
    if (b.overlap !== a.overlap) return b.overlap - a.overlap;
    return a.slug.localeCompare(b.slug);
  });

  const closestTasks = scored.slice(0, closestLimit);

  const bySlug = new Map(tasks.map((t) => [t.slug, t]));
  const popularList = [];
  const used = new Set();

  for (const slug of POPULAR_TASK_SLUGS) {
    const found = bySlug.get(slug);
    if (found && !used.has(slug)) {
      popularList.push(found);
      used.add(slug);
    }
  }
  for (const t of tasks) {
    if (popularList.length >= popularLimit) break;
    if (!used.has(t.slug)) {
      popularList.push(t);
      used.add(t.slug);
    }
  }

  return {
    closestTasks,
    popularTasks: popularList.slice(0, popularLimit),
  };
}

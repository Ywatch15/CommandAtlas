'use client';

import { db } from './index.js';
import { triggerSync } from './sync.js';
import {
  encodeRoadmapProgressSlug,
  migrateLegacyRoadmapProgress,
  roadmapItemKey,
} from '@commandatlas/shared/roadmaps.js';

export const ROADMAP_PROGRESS_EVENT = 'commandatlas:roadmap-updated';
const LEGACY_ROADMAP_KEY = 'commandatlas_roadmap_completed_v1';
const MIGRATION_FLAG = 'roadmap_legacy_migrated_v1';
const META_PREFIX = 'roadmap_done:';

function emitUpdated(slug) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ROADMAP_PROGRESS_EVENT, { detail: { slug } }));
  }
}

export async function readRoadmapDoneMap(slug) {
  if (typeof window === 'undefined' || !slug) return {};
  try {
    const row = await db.meta.get(`${META_PREFIX}${slug}`);
    return row && typeof row.value === 'object' ? row.value : {};
  } catch {
    return {};
  }
}

export async function writeRoadmapDoneMap(slug, doneMap, { sync = true } = {}) {
  if (typeof window === 'undefined' || !slug) return;
  const cleaned = {};
  for (const [k, v] of Object.entries(doneMap || {})) {
    if (v) cleaned[k] = 1;
  }
  await db.meta.put({ key: `${META_PREFIX}${slug}`, value: cleaned }).catch(() => {});
  await db.meta
    .put({ key: 'roadmap_last_activity', value: { slug, at: Date.now() } })
    .catch(() => {});
  await db.progressLocal
    .put({
      key: encodeRoadmapProgressSlug(slug),
      pathSlug: encodeRoadmapProgressSlug(slug),
      stepIndex: Object.keys(cleaned).length,
      completedAt: new Date().toISOString(),
      pendingSync: true,
    })
    .catch(() => {});
  emitUpdated(slug);
  if (sync) triggerSync();
}

export async function setRoadmapItemsDone(slug, nodeId, items, done) {
  const current = await readRoadmapDoneMap(slug);
  const next = { ...current };
  for (const item of items || []) {
    const k = roadmapItemKey(nodeId, item);
    if (done) next[k] = 1;
    else delete next[k];
  }
  await writeRoadmapDoneMap(slug, next);
  return next;
}

export async function getLastRoadmapActivity() {
  if (typeof window === 'undefined') return null;
  try {
    const row = await db.meta.get('roadmap_last_activity');
    return row?.value || null;
  } catch {
    return null;
  }
}

export async function runLegacyRoadmapMigrationOnce(roadmapsBySlug = {}) {
  if (typeof window === 'undefined') return false;
  try {
    const already = await db.meta.get(MIGRATION_FLAG);
    if (already?.value) return false;
    const raw = window.localStorage.getItem(LEGACY_ROADMAP_KEY);
    if (raw) {
      const legacyIds = JSON.parse(raw);
      const migrated = migrateLegacyRoadmapProgress(legacyIds, roadmapsBySlug);
      for (const [slug, map] of Object.entries(migrated)) {
        const existing = await readRoadmapDoneMap(slug);
        await writeRoadmapDoneMap(slug, { ...existing, ...map }, { sync: false });
      }
    }
    await db.meta.put({ key: MIGRATION_FLAG, value: true });
    return true;
  } catch {
    return false;
  }
}

export async function exportAllRoadmapProgress(slugs = []) {
  const roadmaps = {};
  for (const slug of slugs) {
    const done = await readRoadmapDoneMap(slug);
    if (Object.keys(done).length > 0) roadmaps[slug] = { done, at: Date.now() };
  }
  return { app: 'CommandAtlas', v: 1, exportedAt: new Date().toISOString(), roadmaps };
}

export async function importRoadmapProgress(payload) {
  const incoming = payload?.roadmaps || payload || {};
  let count = 0;
  for (const [slug, entry] of Object.entries(incoming)) {
    const doneIn = entry?.done || entry || {};
    if (typeof doneIn !== 'object') continue;
    const existing = await readRoadmapDoneMap(slug);
    const merged = { ...existing };
    for (const [k, v] of Object.entries(doneIn)) {
      if (v && !merged[k]) {
        merged[k] = 1;
        count += 1;
      }
    }
    await writeRoadmapDoneMap(slug, merged, { sync: false });
  }
  triggerSync();
  return count;
}

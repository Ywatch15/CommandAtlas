'use client';
import { db } from '@/lib/db/index.js';
import { apiFetch } from '@/lib/api-client.js';

const ZERO_RESULT_META_KEY = 'zero_result_queries';

export async function logZeroResultQuery(rawQuery) {
  if (!rawQuery || typeof rawQuery !== 'string') return;
  const sanitized = rawQuery.toLowerCase().trim().slice(0, 100);
  if (!sanitized || sanitized.length < 2) return;

  // Record locally in IndexedDB for offline analytics inspection
  try {
    const row = await db.meta.get(ZERO_RESULT_META_KEY);
    const list = Array.isArray(row?.value) ? [...row.value] : [];
    const idx = list.findIndex((item) => item.queryText === sanitized);
    const nowIso = new Date().toISOString();
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        count: (list[idx].count || 1) + 1,
        lastQueriedAt: nowIso,
      };
    } else {
      list.unshift({ queryText: sanitized, count: 1, lastQueriedAt: nowIso });
    }
    list.sort((a, b) => (b.count || 0) - (a.count || 0));
    await db.meta.put({ key: ZERO_RESULT_META_KEY, value: list.slice(0, 100) });
  } catch {
    // IndexedDB optional
  }

  // Forward to analytics endpoint when online (matches apps/server + Next API route)
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      await apiFetch('/api/analytics/zero-result', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'token_atlas_csrf_val',
        },
        body: JSON.stringify({ query: sanitized }),
      });
    } catch {
      // Ignore network/offline errors
    }
  }
}

export async function getLocalZeroResultQueries() {
  try {
    const row = await db.meta.get(ZERO_RESULT_META_KEY);
    return Array.isArray(row?.value) ? row.value : [];
  } catch {
    return [];
  }
}

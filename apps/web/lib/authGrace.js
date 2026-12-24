'use client';

import { db } from './db/index.js';
import { OFFLINE_GRACE_MS } from '@commandatlas/shared/auth.js';

const GRACE_META_KEY = 'offline_grace_session';

/**
 * Pure check for whether an offline grace snapshot is structurally valid and unexpired.
 * Never deletes local user data.
 * @param {object | null | undefined} snapshot
 * @param {number} [now]
 * @returns {'valid' | 'expired' | 'missing'}
 */
export function evaluateOfflineGrace(snapshot, now = Date.now()) {
  if (!snapshot || typeof snapshot !== 'object') return 'missing';
  if (!snapshot.userId || typeof snapshot.expiresAt !== 'number' || !snapshot.sig) {
    return 'missing';
  }
  return snapshot.expiresAt > now ? 'valid' : 'expired';
}

export async function saveOfflineGraceSnapshot(snapshot) {
  if (!snapshot || typeof window === 'undefined') return;
  try {
    const expiresAt =
      typeof snapshot.expiresAt === 'number' ? snapshot.expiresAt : Date.now() + OFFLINE_GRACE_MS;
    await db.meta.put({
      key: GRACE_META_KEY,
      value: {
        userId: snapshot.userId,
        email: snapshot.email || '',
        name: snapshot.name || '',
        expiresAt,
        sig: snapshot.sig,
      },
    });
  } catch {
    // IndexedDB unavailable (private mode / quota) — fail silently
  }
}

export async function getOfflineGraceSnapshot() {
  if (typeof window === 'undefined') return null;
  try {
    const row = await db.meta.get(GRACE_META_KEY);
    return row ? row.value : null;
  } catch {
    return null;
  }
}

export async function clearOfflineGraceSnapshot() {
  if (typeof window === 'undefined') return;
  try {
    await db.meta.delete(GRACE_META_KEY);
  } catch {
    // Ignore IndexedDB errors on clear
  }
}

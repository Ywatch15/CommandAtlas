'use client';
import { db } from './db/index.js';

export const DISPLAY_PREFS_STORAGE_KEY = 'ca_display_prefs';
export const DISPLAY_PREFS_META_KEY = 'display_prefs';
export const DISPLAY_PREFS_EVENT = 'commandatlas:display-prefs';

export const DEFAULT_DISPLAY_PREFS = {
  textSize: 'md', // 'sm' | 'md' | 'lg' | 'xl'
  density: 'comfortable', // 'comfortable' | 'compact'
  reducedMotion: false,
  highContrast: false,
};

const VALID_SIZES = new Set(['sm', 'md', 'lg', 'xl']);
const VALID_DENSITIES = new Set(['comfortable', 'compact']);

export function normalizeDisplayPrefs(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    textSize: VALID_SIZES.has(obj.textSize) ? obj.textSize : DEFAULT_DISPLAY_PREFS.textSize,
    density: VALID_DENSITIES.has(obj.density) ? obj.density : DEFAULT_DISPLAY_PREFS.density,
    reducedMotion: Boolean(obj.reducedMotion),
    highContrast: Boolean(obj.highContrast),
  };
}

export function applyDisplayPrefsToDocument(prefs) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeDisplayPrefs(prefs);
  const root = document.documentElement;
  root.dataset.textSize = normalized.textSize;
  root.dataset.density = normalized.density;
  if (normalized.reducedMotion) {
    root.dataset.reducedMotion = 'reduce';
  } else {
    delete root.dataset.reducedMotion;
  }
  if (normalized.highContrast) {
    root.dataset.contrast = 'high';
  } else {
    delete root.dataset.contrast;
  }
}

export function readDisplayPrefsSync() {
  if (typeof window === 'undefined') return DEFAULT_DISPLAY_PREFS;
  try {
    const raw = window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_DISPLAY_PREFS;
    return normalizeDisplayPrefs(JSON.parse(raw));
  } catch {
    return DEFAULT_DISPLAY_PREFS;
  }
}

export async function loadDisplayPrefs() {
  const syncPrefs = readDisplayPrefsSync();
  try {
    const row = await db.meta.get(DISPLAY_PREFS_META_KEY);
    if (row && row.value) {
      const normalized = normalizeDisplayPrefs(row.value);
      applyDisplayPrefsToDocument(normalized);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // ignore storage quota errors
        }
      }
      return normalized;
    }
  } catch {
    // IndexedDB unavailable
  }
  applyDisplayPrefsToDocument(syncPrefs);
  return syncPrefs;
}

export async function saveDisplayPrefs(nextPrefs) {
  const normalized = normalizeDisplayPrefs(nextPrefs);
  applyDisplayPrefsToDocument(normalized);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(DISPLAY_PREFS_EVENT, { detail: normalized }));
    } catch {
      // ignore
    }
  }

  try {
    await db.meta.put({ key: DISPLAY_PREFS_META_KEY, value: normalized });
  } catch {
    // IndexedDB optional
  }

  return normalized;
}

'use client';
import { db } from './db/index.js';

export const DISPLAY_PREFS_STORAGE_KEY = 'ca_display_prefs';
export const DISPLAY_PREFS_META_KEY = 'display_prefs';
export const DISPLAY_PREFS_EVENT = 'commandatlas:display-prefs';

export const DEFAULT_DISPLAY_PREFS = {
  textSize: 'md', // 'sm' | 'md' | 'lg' | 'xl'
  density: 'comfortable', // 'comfortable' | 'compact'
  effects: 'full', // 'full' | 'reduced' | 'off'
  visualizerRenderer: 'auto', // 'auto' | '3d' | '2d'
  reducedMotion: false,
  highContrast: false,
  reviewNewLimit: 20, // new flashcards per day (default 20)
};

const VALID_SIZES = new Set(['sm', 'md', 'lg', 'xl']);
const VALID_DENSITIES = new Set(['comfortable', 'compact']);
const VALID_EFFECTS = new Set(['full', 'reduced', 'off']);
const VALID_VISUALIZER_RENDERERS = new Set(['auto', '3d', '2d']);

export function shouldUse3DRenderer({
  pref = 'auto',
  hasWebGL2 = true,
  reducedMotion = false,
  effectiveEffects = 'full',
  deviceMemory = 8,
  viewportWidth = 1024,
} = {}) {
  if (pref === '2d') return false;
  if (!hasWebGL2) return false;
  if (pref === '3d') return true;
  if (reducedMotion) return false;
  if (effectiveEffects === 'off') return false;
  if (typeof deviceMemory === 'number' && deviceMemory <= 2) return false;
  if (typeof viewportWidth === 'number' && viewportWidth < 320) return false;
  return true;
}

export function normalizeDisplayPrefs(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    textSize: VALID_SIZES.has(obj.textSize) ? obj.textSize : DEFAULT_DISPLAY_PREFS.textSize,
    density: VALID_DENSITIES.has(obj.density) ? obj.density : DEFAULT_DISPLAY_PREFS.density,
    effects: VALID_EFFECTS.has(obj.effects) ? obj.effects : DEFAULT_DISPLAY_PREFS.effects,
    visualizerRenderer: VALID_VISUALIZER_RENDERERS.has(obj.visualizerRenderer)
      ? obj.visualizerRenderer
      : DEFAULT_DISPLAY_PREFS.visualizerRenderer,
    reducedMotion: Boolean(obj.reducedMotion),
    highContrast: Boolean(obj.highContrast),
    reviewNewLimit:
      Number.isFinite(Number(obj.reviewNewLimit)) && Number(obj.reviewNewLimit) >= 1
        ? Math.min(200, Math.round(Number(obj.reviewNewLimit)))
        : DEFAULT_DISPLAY_PREFS.reviewNewLimit,
  };
}

export function resolveEffectiveEffects(prefs) {
  const normalized = normalizeDisplayPrefs(prefs);
  if (normalized.effects === 'off') return 'off';

  if (typeof document !== 'undefined' && document.hidden) return 'off';
  if (typeof navigator !== 'undefined') {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) {
      return 'off';
    }
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
      return 'off';
    }
    if (navigator.connection && navigator.connection.saveData) {
      return 'off';
    }
  }

  if (normalized.effects === 'reduced' || normalized.reducedMotion) return 'reduced';
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'reduced';
  }
  return 'full';
}

export function applyDisplayPrefsToDocument(prefs) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeDisplayPrefs(prefs);
  const root = document.documentElement;
  root.dataset.textSize = normalized.textSize;
  root.dataset.density = normalized.density;
  root.dataset.effects = normalized.effects;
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

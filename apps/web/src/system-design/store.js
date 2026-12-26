import { useCallback, useEffect, useRef, useState } from 'react';

export const STORAGE_KEY = 'commandatlas_sd_v1';

export const DEFAULT_PERF = { particles: true, splines: true, fx: true, labels: true };

export const DEFAULTS = {
  theme: 'dark',
  perf: DEFAULT_PERF,
  bg: 'dots',
  bp: 'edge-cache-sharded-pg',
  builder: false,
  stage: 1,
  checks: {}, // { [bp]: { [stage]: [idx,...] } }
  quiz: {}, // { [bp]: { [qIdx]: chosenIdx } }
  traffic: {}, // { [bp]: sliderValue 0..100 }
  graphs: {}, // { [bp]: { nodes, edges, pos } } custom edits
  mastered: {}, // { [bp]: { [qIdx]: true } }
};

function read() {
  try {
    if (typeof window === 'undefined') return DEFAULTS;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULTS, ...parsed, perf: { ...DEFAULT_PERF, ...(parsed.perf || {}) } };
  } catch {
    return DEFAULTS;
  }
}

/** Persistent state: returns [state, patch(partialOrFn), reset()] and mirrors to localStorage.
 * Initializes with DEFAULTS for SSR/hydration safety, then hydrates from localStorage on mount.
 */
export function usePersistentStore() {
  const [state, setState] = useState(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    setState(read());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage full or blocked: keep working in-memory */
      }
    }, 120);
    return () => clearTimeout(timer.current);
  }, [state, hydrated]);
  const patch = useCallback(
    (p) => setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) })),
    []
  );
  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setState(DEFAULTS);
  }, []);
  return [state, patch, reset];
}

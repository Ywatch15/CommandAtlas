// SSR-safe localStorage helpers. Every read/write is guarded and wrapped in try/catch
// (private mode, quota errors and server rendering must never throw).

export const SDP_KEYS = {
  lastDesign: 'sdp.lastDesign',
  theme: 'sdp.theme',
  canvas: 'sdp.canvas',
  perf: 'sdp.perf',
  qps: 'sdp.qps',
  quiz: (id) => `sdp.quiz.${id}`,
  build: (id) => `sdp.build.${id}`,
  graph: (id) => `sdp.graph.${id}`,
};

function hasStorage() {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

export function readString(key, fallback = null) {
  if (!hasStorage()) return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function writeString(key, value) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* ignore quota / privacy errors */
  }
}

export function readJSON(key, fallback = null) {
  const raw = readString(key, null);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    writeString(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function removeKey(key) {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

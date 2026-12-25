export function measureSearch(name, fn) {
  if (typeof performance === 'undefined') return fn();
  const start = performance.now();
  const value = fn();
  const durationMs = Math.round(performance.now() - start);
  if (durationMs > 50 && process.env.NODE_ENV !== 'production') {
    console.warn(`[CommandAtlas perf] ${name}: ${durationMs}ms`);
  }
  return value;
}

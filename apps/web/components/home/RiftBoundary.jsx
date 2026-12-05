'use client';
import { useEffect, useRef } from 'react';

const STRIP_COUNT = 24;
const STRIP_INDICES = Array.from({ length: STRIP_COUNT }, (_, i) => i);

/**
 * #2 Rift Transition boundary between Home sections (desktop 1024px+ & Full effects).
 * - Uses 24 lightweight CSS strip overlays (aria-hidden, pointer-events: none) + incoming clip-path.
 * - Prefers native CSS `animation-timeline: view()` where supported; falls back to
 *   IntersectionObserver + rAF updating `--rift-p` using cached geometry (zero per-frame layout reads).
 */
export default function RiftBoundary({ active, children, testId }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!active || !el || typeof window === 'undefined') return undefined;

    // If native scroll-driven animations are supported, CSS handles everything with 0 JS frames.
    if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: view()')) {
      return undefined;
    }

    let inView = false;
    let rafId = null;
    let top = 0;

    const measure = () => {
      const r = el.getBoundingClientRect();
      top = r.top + window.scrollY;
    };

    const update = () => {
      rafId = null;
      if (!inView) return;
      const vh = window.innerHeight || 800;
      const start = top - vh;
      const end = top - vh * 0.35;
      const raw = (window.scrollY - start) / Math.max(1, end - start);
      const p = Math.min(1, Math.max(0, raw));
      el.style.setProperty('--rift-p', p.toFixed(4));
    };

    const onScroll = () => {
      if (inView && rafId === null) {
        rafId = requestAnimationFrame(update);
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView) onScroll();
            },
            { rootMargin: '120px 0px' }
          )
        : null;
    if (io) io.observe(el);

    measure();
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      window.removeEventListener('scroll', onScroll);
      el.style.removeProperty('--rift-p');
    };
  }, [active]);

  if (!active) {
    return (
      <div data-testid={testId} className="ca-reveal">
        {children}
      </div>
    );
  }

  return (
    <div ref={wrapRef} data-testid={testId} className="ca-rift-wrap">
      <div aria-hidden="true" className="ca-rift-strips">
        {STRIP_INDICES.map((i) => {
          const stagger = ((i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 6)).toFixed(0);
          return (
            <span
              key={i}
              className="ca-rift-strip"
              style={{
                '--rift-stagger': `${stagger}px`,
                '--rift-delay': `${((i % 6) * 0.04).toFixed(2)}`,
              }}
            />
          );
        })}
      </div>
      <div className="ca-rift-incoming">{children}</div>
    </div>
  );
}

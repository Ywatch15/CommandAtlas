'use client';

import { useEffect, useRef } from 'react';

/**
 * Slim reading progress bar for long-form pages (/command/[slug], /explain).
 * Uses rAF + transform: scaleX(...) with cached scroll dimensions to avoid layout thrash.
 */
export default function ReadingProgressBar({ containerSelector = '.app-shell-main' }) {
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const candidate = containerSelector ? document.querySelector(containerSelector) : null;
    const useContainer = candidate && candidate.scrollHeight > candidate.clientHeight + 4;
    const scrollEl = useContainer ? candidate : document.documentElement;
    const isDoc = !useContainer;

    let maxScroll = 1;
    let rafId = 0;

    const measure = () => {
      if (isDoc) {
        maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      } else {
        maxScroll = Math.max(1, scrollEl.scrollHeight - scrollEl.clientHeight);
      }
    };

    const update = () => {
      rafId = 0;
      const top = isDoc ? window.scrollY : scrollEl.scrollTop;
      const ratio = Math.min(1, Math.max(0, top / maxScroll));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const handleResize = () => {
      measure();
      scheduleUpdate();
    };

    measure();
    update();

    const target = isDoc ? window : scrollEl;
    target.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(scrollEl);
    }

    return () => {
      target.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      if (ro) ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [containerSelector]);

  return (
    <div className="ca-reading-progress-track" aria-hidden="true">
      <div ref={barRef} className="ca-reading-progress-bar" />
    </div>
  );
}

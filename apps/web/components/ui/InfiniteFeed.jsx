'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SkeletonCard } from '@/components/ui/Skeleton';

const CHUNK_SIZE = 30;
const MAX_DOM_ITEMS = 300;

function useIsMobileFeed() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => {
      const narrow = window.innerWidth < 1024;
      const coarse =
        typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
      setIsMobile(narrow || coarse);
    };
    check();
    window.addEventListener('resize', check, { passive: true });
    return () => window.removeEventListener('resize', check);
  }, []);

  return isMobile;
}

/**
 * Infinite scroll wrapper for mobile / narrow viewports (<1024px or pointer: coarse).
 * Desktop keeps full list / existing pagination untouched.
 */
export default function InfiniteFeed({
  items = [],
  renderItem,
  getKey,
  storageKey,
  className = '',
  chunkSize = CHUNK_SIZE,
  maxDomItems = MAX_DOM_ITEMS,
}) {
  const isMobile = useIsMobileFeed();
  const [visibleCount, setVisibleCount] = useState(chunkSize);
  const [isAppending, setIsAppending] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const sentinelRef = useRef(null);
  const appendTimerRef = useRef(null);

  // Restore saved count + scroll position on mount when returning via back navigation
  useEffect(() => {
    if (!isMobile || !storageKey) return;
    try {
      const raw = sessionStorage.getItem(`ca-feed:${storageKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.count === 'number' && parsed.count > chunkSize) {
          setVisibleCount(Math.min(parsed.count, items.length || parsed.count));
        }
        if (typeof parsed.scrollTop === 'number' && parsed.scrollTop > 0) {
          requestAnimationFrame(() => {
            const scroller = document.querySelector('.app-shell-main');
            if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) {
              scroller.scrollTop = parsed.scrollTop;
            } else {
              window.scrollTo(0, parsed.scrollTop);
            }
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [isMobile, storageKey, chunkSize, items.length]);

  // Persist visible count + scroll position
  useEffect(() => {
    if (!isMobile || !storageKey) return;
    const scroller = document.querySelector('.app-shell-main');
    const useScroller = scroller && scroller.scrollHeight > scroller.clientHeight + 4;
    const save = () => {
      try {
        sessionStorage.setItem(
          `ca-feed:${storageKey}`,
          JSON.stringify({
            count: visibleCount,
            scrollTop: useScroller ? scroller.scrollTop : window.scrollY,
          })
        );
      } catch {
        // Ignore storage errors
      }
    };
    const target = useScroller ? scroller : window;
    target.addEventListener('scroll', save, { passive: true });
    return () => {
      save();
      target.removeEventListener('scroll', save);
    };
  }, [isMobile, storageKey, visibleCount]);

  // Reset count when items array shrinks (e.g. new search query)
  useEffect(() => {
    setVisibleCount((prev) => {
      if (items.length === 0) return chunkSize;
      return Math.max(chunkSize, Math.min(prev, items.length));
    });
  }, [items.length, chunkSize]);

  const effectiveLimit = isMobile ? Math.min(visibleCount, maxDomItems) : items.length;
  const hasMore = isMobile && visibleCount < items.length && effectiveLimit < items.length;

  const loadMore = useCallback(() => {
    if (!hasMore || isAppending) return;
    setIsAppending(true);
    if (appendTimerRef.current) clearTimeout(appendTimerRef.current);
    appendTimerRef.current = setTimeout(() => {
      setVisibleCount((prev) => {
        const next = Math.min(items.length, prev + chunkSize);
        const added = next - prev;
        if (added > 0) {
          setAnnouncement(`${added} more loaded`);
        }
        return next;
      });
      setIsAppending(false);
    }, 60);
  }, [hasMore, isAppending, items.length, chunkSize]);

  useEffect(() => {
    if (!isMobile || !hasMore) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const scroller = document.querySelector('.app-shell-main');
    const root = scroller && scroller.scrollHeight > scroller.clientHeight + 4 ? scroller : null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadMore();
        }
      },
      { root, rootMargin: '400px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isMobile, hasMore, loadMore]);

  useEffect(() => {
    return () => {
      if (appendTimerRef.current) clearTimeout(appendTimerRef.current);
    };
  }, []);

  const displayedItems = useMemo(() => {
    if (!isMobile) return items;
    // Window at maxDomItems by keeping the latest slice if user scrolled past cap
    const end = Math.min(items.length, visibleCount);
    const start = end > maxDomItems ? end - maxDomItems : 0;
    return items.slice(start, end);
  }, [isMobile, items, visibleCount, maxDomItems]);

  if (!isMobile) {
    return (
      <div className={className}>
        {items.map((item, idx) => (
          <div key={getKey ? getKey(item, idx) : idx}>{renderItem(item, idx)}</div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className={className} role="feed" aria-busy={isAppending ? 'true' : 'false'}>
        {displayedItems.map((item, idx) => (
          <div key={getKey ? getKey(item, idx) : idx} role="article">
            {renderItem(item, idx)}
          </div>
        ))}
      </div>

      {isAppending ? (
        <div className="mt-3 space-y-2" aria-hidden="true">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : null}

      <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />

      {hasMore ? (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            className="ca-btn ca-btn-secondary ca-btn-sm"
            onClick={loadMore}
            disabled={isAppending}
          >
            {isAppending ? 'Loading…' : `Load more (${items.length - visibleCount} remaining)`}
          </button>
        </div>
      ) : null}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}

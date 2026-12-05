'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchManifest, getInstalledPacks } from '@/lib/db/packs';
import { showToast } from '@/components/ui/Toast';

const THRESHOLD_PX = 56;
const MAX_PULL_PX = 92;

function isMobileOrTouch() {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 1024 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  );
}

function shouldIgnoreTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  if (
    target.closest(
      '.ca-dialog-content, [role="dialog"], input, textarea, select, [contenteditable="true"], [data-horizontal-scroll]'
    )
  ) {
    return true;
  }
  // Check if inside a horizontally scrollable element
  let el = target;
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 4) {
      const style = window.getComputedStyle(el);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Touch / narrow-viewport pull-to-refresh for AppShell's main scroll container.
 * Performs offline-safe manifest check + sync + IndexedDB re-read event ('commandatlas:refresh').
 */
export default function PullToRefresh({ scrollContainerRef }) {
  const [pullPx, setPullPx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const stateRef = useRef({
    active: false,
    startY: 0,
    startX: 0,
    pull: 0,
    lockedHorizontal: false,
  });

  useEffect(() => {
    const container = scrollContainerRef?.current;
    if (!container) return;

    const runRefresh = async () => {
      setRefreshing(true);
      let updatesCount = 0;

      try {
        if (typeof navigator === 'undefined' || navigator.onLine !== false) {
          const [manifest, installed] = await Promise.all([
            fetchManifest().catch(() => null),
            getInstalledPacks().catch(() => []),
          ]);
          if (manifest && Array.isArray(manifest.packs) && Array.isArray(installed)) {
            const installedMap = new Map(installed.map((p) => [p.packId, p.version]));
            for (const pack of manifest.packs) {
              const cur = installedMap.get(pack.packId);
              if (cur && cur !== pack.version) {
                updatesCount += 1;
              }
            }
          }
        }
      } catch {
        // Offline-safe: ignore network errors
      }

      // Trigger sync if a sync listener is registered and notify active views to re-read IDB
      window.dispatchEvent(new CustomEvent('commandatlas:refresh'));

      showToast({
        title: updatesCount > 0 ? `${updatesCount} updates available` : 'Up to date',
        variant: updatesCount > 0 ? 'default' : 'success',
        duration: 2400,
      });

      setRefreshing(false);
      setPullPx(0);
    };

    const onTouchStart = (e) => {
      if (refreshing || !isMobileOrTouch()) return;
      if (e.touches.length !== 1) return;
      if (container.scrollTop > 0 || window.scrollY > 0) return;
      if (shouldIgnoreTarget(e.target)) return;

      stateRef.current = {
        active: true,
        startY: e.touches[0].clientY,
        startX: e.touches[0].clientX,
        pull: 0,
        lockedHorizontal: false,
      };
    };

    const onTouchMove = (e) => {
      const st = stateRef.current;
      if (!st.active || st.lockedHorizontal || refreshing) return;
      if (container.scrollTop > 0 || window.scrollY > 0) {
        st.active = false;
        setPullPx(0);
        return;
      }
      const dy = e.touches[0].clientY - st.startY;
      const dx = e.touches[0].clientX - st.startX;

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10 && st.pull === 0) {
        st.lockedHorizontal = true;
        st.active = false;
        return;
      }

      if (dy > 0) {
        const damped = Math.min(MAX_PULL_PX, Math.round(dy * 0.55));
        st.pull = damped;
        setPullPx(damped);
      } else {
        st.pull = 0;
        setPullPx(0);
      }
    };

    const onTouchEnd = () => {
      const st = stateRef.current;
      if (!st.active) return;
      st.active = false;
      if (st.pull >= THRESHOLD_PX && !refreshing) {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(10);
          } catch {
            // Ignore vibrate restrictions
          }
        }
        setPullPx(THRESHOLD_PX);
        runRefresh();
      } else {
        setPullPx(0);
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [scrollContainerRef, refreshing]);

  if (pullPx <= 0 && !refreshing) return null;

  const progress = Math.min(1, pullPx / THRESHOLD_PX);

  return (
    <div
      className={`ca-ptr-indicator${refreshing ? ' is-refreshing' : ''}`}
      style={{
        transform: `translate3d(-50%, ${Math.max(8, pullPx - 36)}px, 0)`,
        opacity: Math.min(1, progress * 1.15),
      }}
      aria-live="polite"
    >
      <span
        className="ca-ptr-spinner"
        style={!refreshing ? { transform: `rotate(${Math.round(progress * 270)}deg)` } : undefined}
        aria-hidden="true"
      />
      <span className="ca-ptr-label">
        {refreshing ? 'Refreshing…' : progress >= 1 ? 'Release to refresh' : 'Pull to refresh'}
      </span>
    </div>
  );
}

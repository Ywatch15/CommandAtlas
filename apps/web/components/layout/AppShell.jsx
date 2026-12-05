'use client';
import { Suspense, useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import TopNav from './TopNav.jsx';
import RouteProgressBar from './RouteProgressBar.jsx';
import PullToRefresh from './PullToRefresh.jsx';
import OnboardingDialog from '@/components/common/OnboardingDialog.jsx';
import { ToastViewport } from '@/components/ui/Toast.jsx';
import { initWarpedGrid } from '@/lib/effects/warpedGrid.js';
import {
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  readDisplayPrefsSync,
  resolveEffectiveEffects,
} from '@/lib/displayPrefs.js';
import { recordRecentVisit } from '@/lib/recentHistory.js';

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [effectiveEffects, setEffectiveEffects] = useState(null);
  const [desktopGridEligible, setDesktopGridEligible] = useState(false);
  const bgRef = useRef(null);
  const gridCanvasRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    let active = true;
    let latestPrefs = readDisplayPrefsSync();
    const recompute = () => {
      if (active) setEffectiveEffects(resolveEffectiveEffects(latestPrefs));
    };
    recompute();

    loadDisplayPrefs().then((loaded) => {
      latestPrefs = loaded;
      recompute();
    });

    const onPrefsUpdate = (e) => {
      if (e.detail) {
        latestPrefs = e.detail;
        recompute();
      }
    };

    const checkGridEligible = () => {
      if (typeof window === 'undefined') return;
      const ok =
        window.innerWidth >= 1024 &&
        window.matchMedia('(hover: hover)').matches &&
        !window.matchMedia('(pointer: coarse)').matches;
      setDesktopGridEligible(ok);
    };
    checkGridEligible();

    window.addEventListener(DISPLAY_PREFS_EVENT, onPrefsUpdate);
    window.addEventListener('resize', checkGridEligible, { passive: true });
    document.addEventListener('visibilitychange', recompute);
    return () => {
      active = false;
      window.removeEventListener(DISPLAY_PREFS_EVENT, onPrefsUpdate);
      window.removeEventListener('resize', checkGridEligible);
      document.removeEventListener('visibilitychange', recompute);
    };
  }, []);

  useEffect(() => {
    if (effectiveEffects !== 'full' || !desktopGridEligible || !gridCanvasRef.current) {
      return undefined;
    }
    const instance = initWarpedGrid(gridCanvasRef.current, { container: bgRef.current });
    return () => instance.destroy();
  }, [effectiveEffects, desktopGridEligible]);

  useEffect(() => {
    if (pathname) {
      recordRecentVisit(pathname);
    }
  }, [pathname]);

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-base)',
      }}
    >
      {/* Global background grid: static CSS fallback + Canvas-2D warped grid on desktop */}
      <div
        ref={bgRef}
        aria-hidden="true"
        className="ca-dot-grid-static pointer-events-none fixed inset-0 z-0 opacity-60"
      >
        {effectiveEffects === 'full' && desktopGridEligible && (
          <canvas
            ref={gridCanvasRef}
            aria-hidden="true"
            data-testid="ca-warped-grid-canvas"
            className="pointer-events-none w-full h-full"
          />
        )}
      </div>
      <Suspense fallback={null}>
        <RouteProgressBar />
      </Suspense>
      <div className="relative z-[1] flex flex-col flex-1 min-h-0">
        <TopNav />
        <div className="app-shell-body">
          <main ref={mainRef} className="app-shell-main">
            <PullToRefresh scrollContainerRef={mainRef} />
            <div key={pathname} className="ca-route-fade">
              {children}
            </div>
          </main>
        </div>
      </div>
      <OnboardingDialog />
      <ToastViewport />
      <style jsx>{`
        .app-shell-body {
          display: flex;
          flex: 1;
          min-height: 0;
        }
        .app-shell-main {
          flex: 1;
          padding: var(--space-page);
          padding-bottom: max(var(--space-page), env(safe-area-inset-bottom));
          overflow-y: auto;
          overscroll-behavior-y: contain;
          min-width: 0;
        }
        @media (max-width: 768px) {
          .app-shell-body {
            flex-direction: column;
          }
          .app-shell-main {
            padding: var(--space-page-mobile);
            padding-bottom: max(var(--space-page-mobile), env(safe-area-inset-bottom));
          }
        }
      `}</style>
    </div>
  );
}

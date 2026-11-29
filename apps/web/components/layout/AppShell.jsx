'use client';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import TopNav from './TopNav.jsx';
import Sidebar from './Sidebar.jsx';
import OnboardingDialog from '@/components/common/OnboardingDialog.jsx';
import { ToastViewport } from '@/components/ui/Toast.jsx';
import { loadDisplayPrefs } from '@/lib/displayPrefs.js';
import { recordRecentVisit } from '@/lib/recentHistory.js';

export default function AppShell({ children, sidebarItems = null }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    loadDisplayPrefs();
  }, []);

  useEffect(() => {
    if (pathname) {
      recordRecentVisit(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    const syncResponsiveSidebar = () => {
      try {
        const saved = localStorage.getItem('sidebar_collapsed');
        if (saved !== null) {
          setCollapsed(JSON.parse(saved));
          return;
        }
      } catch {
        // ignore storage errors
      }
      // Collapse to icon rail automatically in 1024-1279px band when no user choice exists
      const w = window.innerWidth;
      setCollapsed(w >= 1024 && w <= 1279);
    };

    syncResponsiveSidebar();
    window.addEventListener('resize', syncResponsiveSidebar);
    return () => window.removeEventListener('resize', syncResponsiveSidebar);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-base)',
      }}
    >
      <TopNav
        hasSidebar={Boolean(sidebarItems)}
        isSidebarOpen={isMobileSidebarOpen}
        onToggleSidebar={() => setIsMobileSidebarOpen((v) => !v)}
      />
      <div className="app-shell-body">
        {sidebarItems && (
          <Sidebar
            items={sidebarItems}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapsed}
            mobileOpen={isMobileSidebarOpen}
            onMobileOpenChange={setIsMobileSidebarOpen}
            hideMobileTrigger={true}
          />
        )}
        <main className="app-shell-main">
          <div key={pathname} className="ca-route-fade">
            {children}
          </div>
        </main>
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

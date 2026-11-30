'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import TopNav from './TopNav.jsx';
import OnboardingDialog from '@/components/common/OnboardingDialog.jsx';
import { ToastViewport } from '@/components/ui/Toast.jsx';
import { loadDisplayPrefs } from '@/lib/displayPrefs.js';
import { recordRecentVisit } from '@/lib/recentHistory.js';

export default function AppShell({ children }) {
  const pathname = usePathname();

  useEffect(() => {
    loadDisplayPrefs();
  }, []);

  useEffect(() => {
    if (pathname) {
      recordRecentVisit(pathname);
    }
  }, [pathname]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-base)',
      }}
    >
      <TopNav />
      <div className="app-shell-body">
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

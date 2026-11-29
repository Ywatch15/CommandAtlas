'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import CommandPalette from '@/components/search/CommandPalette.jsx';
import ShortcutsDialog from '@/components/common/ShortcutsDialog.jsx';
import SyncStatusIndicator from '@/components/layout/SyncStatusIndicator.jsx';
import InstallAppButton from '@/components/common/InstallAppButton.jsx';
import DisplayMenu from '@/components/layout/DisplayMenu.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import { useGlobalKeybindings } from '@/lib/hooks/useGlobalKeybindings.js';
import { navigateWithTransition } from '@/lib/recentHistory.js';

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hiddenOnMobile, setHiddenOnMobile] = useState(false);
  const lastScrollYRef = useRef(0);

  // Close mobile menu & reveal bar on route change
  useEffect(() => {
    setIsMenuOpen(false);
    setHiddenOnMobile(false);
  }, [pathname]);

  // Hide on scroll-down, reveal on scroll-up on mobile (< 768px)
  useEffect(() => {
    let rafId = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (window.innerWidth >= 768 || isMenuOpen) {
          setHiddenOnMobile(false);
          lastScrollYRef.current = window.scrollY;
          return;
        }
        const currentY = window.scrollY;
        const delta = currentY - lastScrollYRef.current;
        if (currentY <= 32) {
          setHiddenOnMobile(false);
        } else if (delta > 8 && currentY > 64) {
          setHiddenOnMobile(true);
        } else if (delta < -6) {
          setHiddenOnMobile(false);
        }
        lastScrollYRef.current = currentY;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const onOpenPaletteEvent = () => {
      setIsShortcutsOpen(false);
      setIsSearchOpen(true);
    };
    window.addEventListener('commandatlas:open-palette', onOpenPaletteEvent);
    return () => window.removeEventListener('commandatlas:open-palette', onOpenPaletteEvent);
  }, []);

  useGlobalKeybindings({
    onTogglePalette: () => {
      setIsShortcutsOpen(false);
      setIsSearchOpen((prev) => !prev);
    },
    onOpenPalette: () => {
      const searchInput = document.querySelector('[data-search-input="true"]');
      if (searchInput && typeof searchInput.focus === 'function') {
        searchInput.focus();
        return;
      }
      setIsShortcutsOpen(false);
      setIsSearchOpen(true);
    },
    onOpenShortcuts: () => {
      setIsSearchOpen(false);
      setIsShortcutsOpen((prev) => !prev);
    },
    onNavigateChord: (href) => {
      setIsSearchOpen(false);
      setIsShortcutsOpen(false);
      setIsMenuOpen(false);
      navigateWithTransition(router, href);
    },
    onCloseActive: () => {
      setIsSearchOpen(false);
      setIsShortcutsOpen(false);
      setIsMenuOpen(false);
      window.dispatchEvent(new CustomEvent('commandatlas:close-overlays'));
    },
  });

  const navLinks = [
    { label: 'Categories', href: '/categories' },
    { label: 'Compare', href: '/compare' },
    { label: 'Explain', href: '/explain' },
    { label: 'Interview', href: '/interview-prep' },
    { label: 'Practice', href: '/practice' },
    { label: 'Learning', href: '/learning' },
    { label: 'Bookmarks', href: '/bookmarks' },
    { label: 'Notes', href: '/notes' },
    { label: 'Profile', href: '/profile' },
    { label: 'Settings', href: '/settings' },
  ];

  return (
    <>
      <nav
        className={`topnav h-14 flex items-center justify-between px-4 lg:px-8 ${hiddenOnMobile ? 'topnav-hidden-mobile' : ''}`}
      >
        <div className="nav-left flex items-center gap-5 flex-1 min-w-0">
          <Link href="/" className="logo-link shrink-0 whitespace-nowrap">
            Command<span style={{ color: 'var(--accent)' }}>Atlas</span>
          </Link>

          {/* Desktop/Tablet Search Trigger Pill */}
          <button
            className="search-pill-desktop ca-press hidden sm:flex items-center justify-between"
            onClick={() => setIsSearchOpen(true)}
          >
            <span className="search-placeholder">Search commands...</span>
            <Kbd aria-hidden="true">⌘K</Kbd>
          </button>
        </div>

        <div className="nav-right flex items-center gap-4 shrink-0">
          {/* Desktop Navigation */}
          <div className="desktop-nav-content hidden lg:flex items-center gap-4">
            <InstallAppButton variant="pill" />
            <SyncStatusIndicator />
            <DisplayMenu />
            <div className="desktop-links flex items-center gap-3.5">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  pathname?.startsWith(link.href + '/') ||
                  (link.href === '/categories' && pathname?.startsWith('/category/'));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`nav-link ${isActive ? 'active' : 'inactive'}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Mobile Search Button */}
          <button
            className="mobile-search-btn flex sm:hidden items-center"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search commands"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <span className="mobile-search-text">Search</span>
          </button>

          {/* Mobile/Tablet Hamburger Toggle Button */}
          <button
            className="hamburger-btn flex lg:hidden items-center justify-center"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile/Tablet Responsive Drawer & Backdrop */}
      {isMenuOpen && (
        <>
          <div className="menu-backdrop" onClick={() => setIsMenuOpen(false)} aria-hidden="true" />
          <div className="menu-drawer" role="dialog" aria-label="Mobile Navigation">
            <div className="drawer-sync-row">
              <span className="drawer-subtitle">Status</span>
              <SyncStatusIndicator />
            </div>
            <div className="drawer-links">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  pathname?.startsWith(link.href + '/') ||
                  (link.href === '/categories' && pathname?.startsWith('/category/'));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`drawer-link ${isActive ? 'active' : ''}`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
            <div className="drawer-install-wrap flex flex-col gap-2">
              <DisplayMenu triggerVariant="drawer" />
              <InstallAppButton variant="drawer" />
            </div>
          </div>
        </>
      )}

      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />
      <ShortcutsDialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen} />

      <style jsx>{`
        .topnav {
          height: 56px;
          background-color: rgba(8, 8, 9, 0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-page);
          position: sticky;
          top: 0;
          z-index: 100;
          transition: transform var(--duration-normal) var(--ease-out);
        }

        .topnav-hidden-mobile {
          transform: translateY(-100%);
        }

        .nav-left {
          display: flex;
          align-items: center;
          gap: 20px;
          flex: 1;
          min-width: 0;
        }

        .logo-link {
          font-family: var(--font-ui);
          font-size: 18px;
          font-weight: 600;
          color: var(--text-primary);
          text-decoration: none;
          letter-spacing: -0.02em;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .search-pill-desktop {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 240px;
          max-width: 240px;
          flex-shrink: 1;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 6px 12px;
          cursor: pointer;
          text-align: left;
        }

        .search-placeholder {
          font-size: 13px;
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .nav-right {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-shrink: 0;
        }

        .desktop-nav-content {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .desktop-links {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .nav-link {
          font-size: 13px;
          font-weight: 500;
          padding: 6px 10px;
          border-radius: 4px;
          text-decoration: none;
          white-space: nowrap;
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }

        :global(.nav-link) {
          color: var(--text-muted) !important;
          text-decoration: none !important;
        }

        :global(.nav-link:hover) {
          background-color: var(--bg-hover) !important;
          color: var(--text-primary) !important;
          text-decoration: none !important;
        }

        :global(.nav-link.active) {
          color: var(--text-primary) !important;
          background-color: var(--bg-hover) !important;
          text-decoration: none !important;
          font-weight: 500;
        }

        :global(.logo-link) {
          color: var(--text-primary) !important;
          text-decoration: none !important;
        }

        :global(.logo-link:hover) {
          text-decoration: none !important;
        }

        .mobile-search-btn {
          display: none;
          align-items: center;
          gap: 6px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 6px 10px;
          color: var(--text-muted);
          font-size: 13px;
          cursor: pointer;
        }

        .hamburger-btn {
          display: none;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          color: var(--text-primary);
          cursor: pointer;
        }

        .menu-backdrop {
          position: fixed;
          inset: 56px 0 0 0;
          background-color: rgba(0, 0, 0, 0.6);
          z-index: 99;
        }

        .menu-drawer {
          position: fixed;
          top: 56px;
          right: 0;
          width: 280px;
          max-width: 85vw;
          height: calc(100vh - 56px);
          background-color: var(--bg-sidebar);
          border-left: 1px solid var(--border-subtle);
          box-shadow: -4px 0 16px rgba(0, 0, 0, 0.4);
          z-index: 100;
          display: flex;
          flex-direction: column;
          padding: 16px 0;
          overflow-y: auto;
        }

        .drawer-sync-row {
          padding: 0 16px 12px 16px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }

        .drawer-subtitle {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
        }

        .drawer-links {
          display: flex;
          flex-direction: column;
        }

        .drawer-install-wrap {
          padding: 12px 16px 4px 16px;
        }

        :global(.drawer-link) {
          padding: 12px 20px;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-muted) !important;
          text-decoration: none !important;
          display: flex;
          align-items: center;
          min-height: 44px;
          border-left: 3px solid transparent;
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }

        :global(.drawer-link.active) {
          color: var(--text-primary) !important;
          background-color: var(--bg-hover) !important;
          border-left-color: var(--accent) !important;
          text-decoration: none !important;
        }

        :global(.drawer-link:hover) {
          background-color: var(--bg-hover) !important;
          color: var(--text-primary) !important;
          text-decoration: none !important;
        }

        /* Responsive Breakpoints */
        @media (max-width: 1023px) {
          .topnav {
            padding: 0 16px;
          }
          .desktop-nav-content {
            display: none;
          }
          .hamburger-btn {
            display: flex;
          }
          .search-pill-desktop {
            max-width: 180px;
          }
        }

        @media (max-width: 639px) {
          .search-pill-desktop {
            display: none;
          }
          .mobile-search-btn {
            display: flex;
          }
        }
      `}</style>
    </>
  );
}

'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import CommandPalette from '@/components/search/CommandPalette.jsx';
import ShortcutsDialog from '@/components/common/ShortcutsDialog.jsx';
import SyncStatusIndicator from '@/components/layout/SyncStatusIndicator.jsx';
import InstallAppButton from '@/components/common/InstallAppButton.jsx';
import DisplayMenu from '@/components/layout/DisplayMenu.jsx';
import DesktopMegaMenu from '@/components/layout/DesktopMegaMenu.jsx';
import AccountMenu from '@/components/layout/AccountMenu.jsx';
import { MOBILE_DRAWER_GROUPS } from '@/components/layout/navConfig.js';
import Kbd from '@/components/ui/Kbd.jsx';
import { useGlobalKeybindings } from '@/lib/hooks/useGlobalKeybindings.js';
import { navigateWithTransition } from '@/lib/recentHistory.js';

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openDrawerGroups, setOpenDrawerGroups] = useState(() => ({
    browse: true,
    learn: true,
    tools: false,
    account: false,
  }));
  const [openDrawerSubmenu, setOpenDrawerSubmenu] = useState('');

  const toggleDrawerGroup = (groupId) => {
    setOpenDrawerGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };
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

  return (
    <>
      <nav
        aria-label="Global header"
        className={`topnav h-14 flex items-center justify-between px-4 lg:px-6 ${hiddenOnMobile ? 'topnav-hidden-mobile' : ''}`}
      >
        {/* Left: Logo | Search Pill | Desktop Mega-Menu */}
        <div className="nav-left flex items-center gap-4 flex-1 min-w-0">
          <Link href="/" className="logo-link shrink-0 whitespace-nowrap">
            Command<span style={{ color: 'var(--accent)' }}>Atlas</span>
          </Link>

          <button
            type="button"
            className="search-pill-desktop ca-press hidden sm:flex items-center justify-between"
            onClick={() => setIsSearchOpen(true)}
            title="Open command search palette"
          >
            <span className="search-placeholder">Search commands...</span>
            <Kbd aria-hidden="true">⌘K</Kbd>
          </button>

          <DesktopMegaMenu onOpenSearch={() => setIsSearchOpen(true)} />
        </div>

        {/* Right Cluster (Desktop >= 1024px) & Mobile Controls (< 1024px) */}
        <div className="nav-right flex items-center gap-2.5 shrink-0">
          <div className="hidden lg:flex items-center gap-2">
            <SyncStatusIndicator />
            <InstallAppButton variant="pill" />
            <DisplayMenu />
            <AccountMenu />
          </div>

          <div className="flex lg:hidden items-center">
            <SyncStatusIndicator compact />
          </div>

          <button
            type="button"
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
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <span className="mobile-search-text">Search</span>
          </button>

          <button
            type="button"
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
                aria-hidden="true"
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
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile/Tablet Responsive Drawer (< 1024px) */}
      {isMenuOpen && (
        <>
          <div className="menu-backdrop" onClick={() => setIsMenuOpen(false)} aria-hidden="true" />
          <div className="menu-drawer" role="dialog" aria-label="Mobile Navigation">
            <div className="drawer-sync-row">
              <span className="drawer-subtitle">Status</span>
              <SyncStatusIndicator />
            </div>
            <div className="drawer-links">
              {MOBILE_DRAWER_GROUPS.map((group) => {
                const isGroupOpen = Boolean(openDrawerGroups[group.id]);
                return (
                  <div key={group.id} className="drawer-group">
                    <button
                      type="button"
                      className="drawer-group-toggle"
                      aria-expanded={isGroupOpen}
                      onClick={() => toggleDrawerGroup(group.id)}
                    >
                      <span>{group.label}</span>
                      <span className="drawer-group-chevron" aria-hidden="true">
                        {isGroupOpen ? '▾' : '▸'}
                      </span>
                    </button>
                    {isGroupOpen && (
                      <div className="drawer-group-items">
                        {group.items.map((link) => {
                          if (Array.isArray(link.children) && link.children.length > 0) {
                            const isSubOpen = openDrawerSubmenu === link.label;
                            const isParentActive = Array.isArray(link.matchPrefixes)
                              ? link.matchPrefixes.some(
                                  (p) => pathname === p || pathname?.startsWith(`${p}/`)
                                )
                              : false;
                            return (
                              <div key={link.label} className="flex flex-col">
                                <button
                                  type="button"
                                  className={`drawer-link w-full text-left flex items-center justify-between bg-transparent border-0 cursor-pointer ${
                                    isParentActive ? 'active' : ''
                                  }`}
                                  aria-expanded={isSubOpen}
                                  onClick={() =>
                                    setOpenDrawerSubmenu((prev) =>
                                      prev === link.label ? '' : link.label
                                    )
                                  }
                                >
                                  <span>{link.label}</span>
                                  <span className="drawer-group-chevron" aria-hidden="true">
                                    {isSubOpen ? '▾' : '▸'}
                                  </span>
                                </button>
                                {isSubOpen && (
                                  <div className="pl-4 flex flex-col">
                                    {link.children.map((child) => {
                                      const childActive =
                                        pathname === child.href ||
                                        pathname?.startsWith(`${child.href}/`);
                                      return (
                                        <Link
                                          key={child.href}
                                          href={child.href}
                                          className={`drawer-link ${childActive ? 'active' : ''}`}
                                          onClick={() => setIsMenuOpen(false)}
                                        >
                                          <span>{child.label}</span>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          }
                          const isActive =
                            pathname === link.href ||
                            pathname?.startsWith(`${link.href}/`) ||
                            (link.href === '/categories' && pathname?.startsWith('/category/'));
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              className={`drawer-link ${isActive ? 'active' : ''}`}
                              onClick={() => setIsMenuOpen(false)}
                            >
                              <span>{link.label}</span>
                              {link.badge && <span className="drawer-badge">{link.badge}</span>}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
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
          background-color: rgba(8, 8, 9, 0.88);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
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
          min-width: 0;
        }

        :global(.logo-link) {
          font-size: 18px;
          font-weight: 600;
          color: var(--text-primary) !important;
          letter-spacing: -0.02em;
          text-decoration: none !important;
        }

        .search-pill-desktop {
          appearance: none;
          -webkit-appearance: none;
          align-items: center;
          justify-content: space-between;
          width: 180px;
          height: 36px;
          padding: 0 12px;
          border-radius: 6px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          color: var(--text-muted);
          font-family: var(--font-ui);
          font-size: 13px;
          cursor: pointer;
          transition:
            border-color 0.15s ease,
            color 0.15s ease;
          flex-shrink: 0;
        }

        @media (min-width: 1280px) {
          .search-pill-desktop {
            width: 220px;
          }
        }

        .search-pill-desktop:hover {
          border-color: var(--border-section);
          color: var(--text-primary);
        }

        .search-placeholder {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mobile-search-btn {
          appearance: none;
          -webkit-appearance: none;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          min-height: 36px;
          border-radius: 4px;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          color: var(--text-muted);
          font-size: 13px;
          cursor: pointer;
        }

        .hamburger-btn {
          appearance: none;
          -webkit-appearance: none;
          width: 38px;
          height: 38px;
          border-radius: 4px;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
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

        .drawer-group {
          border-bottom: 1px solid var(--border-subtle);
        }

        .drawer-group-toggle {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 11px 16px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          cursor: pointer;
        }

        .drawer-group-toggle:hover {
          color: var(--text-primary);
        }

        .drawer-group-items {
          display: flex;
          flex-direction: column;
          padding-bottom: 4px;
        }

        .drawer-badge {
          margin-left: auto;
          font-family: var(--font-mono);
          font-size: 11px;
          color: var(--accent-primary);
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
      `}</style>
    </>
  );
}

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
import { useGlobalKeybindings } from '@/lib/hooks/useGlobalKeybindings.js';
import { navigateWithTransition } from '@/lib/recentHistory.js';
import './SiteHeader.css';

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
  const [hiddenOnMobile, setHiddenOnMobile] = useState(false);
  const lastScrollYRef = useRef(0);

  const toggleDrawerGroup = (groupId) => {
    setOpenDrawerGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  useEffect(() => {
    setIsMenuOpen(false);
    setHiddenOnMobile(false);
  }, [pathname]);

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

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header className={`cah-root ${hiddenOnMobile ? 'cah-hidden-mobile' : ''}`}>
        <div className="cah-inner">
          <Link href="/" className="cah-brand" onClick={closeMenu}>
            <img
              src="/icons/logo-mark.svg"
              alt="CommandAtlas logo"
              width={34}
              height={34}
              className="cah-logo-img"
            />
            <span className="cah-wordmark">
              Command<span className="cah-accent">Atlas</span>
            </span>
          </Link>

          <button
            type="button"
            className="cah-search-trigger"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search commands, tasks, errors"
          >
            <span className="cah-search-text">Search commands, tasks, errors…</span>
            <kbd className="cah-kbd">⌘K</kbd>
          </button>

          <div className="cah-nav">
            <DesktopMegaMenu onOpenSearch={() => setIsSearchOpen(true)} />
          </div>

          <div className="cah-actions">
            <span className="cah-stat-pill">120 Errors</span>
            <span className="cah-stat-pill">40 Visuals</span>

            <div className="cah-desktop-controls">
              <SyncStatusIndicator />
              <InstallAppButton variant="pill" />
              <DisplayMenu />
              <AccountMenu />
            </div>

            <div className="cah-mobile-sync">
              <SyncStatusIndicator compact />
            </div>

            <button
              type="button"
              className="cah-btn-icon"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search"
            >
              ⌕
            </button>

            <button
              type="button"
              className="cah-menu-toggle"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {isMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <>
            <div className="cah-mobile-backdrop" onClick={closeMenu} aria-hidden="true" />
            <div className="cah-mobile-drawer" role="dialog" aria-label="Mobile Navigation">
              <button
                type="button"
                className="cah-mobile-search"
                onClick={() => {
                  closeMenu();
                  setIsSearchOpen(true);
                }}
              >
                <span>Search commands, tasks, errors…</span>
                <kbd className="cah-kbd">⌘K</kbd>
              </button>

              <nav className="cah-mobile-nav" aria-label="Mobile navigation">
                {MOBILE_DRAWER_GROUPS.map((group) => {
                  const isGroupOpen = Boolean(openDrawerGroups[group.id]);
                  return (
                    <div key={group.id} className="cah-mobile-group">
                      <button
                        type="button"
                        className="cah-mobile-group-toggle"
                        aria-expanded={isGroupOpen}
                        onClick={() => toggleDrawerGroup(group.id)}
                      >
                        <span>{group.label}</span>
                        <span aria-hidden="true">{isGroupOpen ? '▾' : '▸'}</span>
                      </button>
                      {isGroupOpen && (
                        <div className="cah-mobile-group-items">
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
                                    className={`cah-mobile-link w-full text-left bg-transparent cursor-pointer ${
                                      isParentActive ? 'is-active' : ''
                                    }`}
                                    aria-expanded={isSubOpen}
                                    onClick={() =>
                                      setOpenDrawerSubmenu((prev) =>
                                        prev === link.label ? '' : link.label
                                      )
                                    }
                                  >
                                    <span>{link.label}</span>
                                    <span aria-hidden="true">{isSubOpen ? '▾' : '▸'}</span>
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
                                            className={`cah-mobile-link ${childActive ? 'is-active' : ''}`}
                                            onClick={closeMenu}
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
                                className={`cah-mobile-link ${isActive ? 'is-active' : ''}`}
                                onClick={closeMenu}
                              >
                                <span>{link.label}</span>
                                {link.badge && (
                                  <span className="text-[11px] font-mono text-[#a3e635]">
                                    {link.badge}
                                  </span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="cah-mobile-footer">
                <span className="cah-stat-pill is-visible">120 Errors</span>
                <span className="cah-stat-pill is-visible">40 Visuals</span>
                <SyncStatusIndicator />
              </div>

              <div className="flex flex-col gap-2">
                <DisplayMenu triggerVariant="drawer" />
                <InstallAppButton variant="drawer" />
              </div>
            </div>
          </>
        )}
      </header>

      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />
      <ShortcutsDialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen} />
    </>
  );
}

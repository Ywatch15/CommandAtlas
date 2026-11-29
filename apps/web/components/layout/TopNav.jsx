'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import CommandPalette from '@/components/search/CommandPalette.jsx';
import ShortcutsDialog from '@/components/common/ShortcutsDialog.jsx';
import SyncStatusIndicator from '@/components/layout/SyncStatusIndicator.jsx';
import InstallAppButton from '@/components/common/InstallAppButton.jsx';
import DisplayMenu from '@/components/layout/DisplayMenu.jsx';
import RichNavigationMenu from '@/components/navigation/RichNavigationMenu.jsx';
import { MOBILE_DOCK_ITEMS, MOBILE_WHEEL_ITEMS } from '@/components/navigation/navigationConfig.js';
import Button from '@/components/ui/Button.jsx';
import CircularNavigation from '@/components/ui/CircularNavigation.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import NavIcon from '@/components/ui/NavIcon.jsx';
import { useGlobalKeybindings } from '@/lib/hooks/useGlobalKeybindings.js';
import { navigateWithTransition } from '@/lib/recentHistory.js';

export default function TopNav({ hasSidebar = false, isSidebarOpen = false, onToggleSidebar }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hiddenOnMobile, setHiddenOnMobile] = useState(false);
  const lastScrollYRef = useRef(0);

  // Close mobile radial overlay & reveal header on route change
  useEffect(() => {
    setIsMenuOpen(false);
    setHiddenOnMobile(false);
  }, [pathname]);

  // Hide on scroll-down, reveal on scroll-up on phones (< 768px)
  useEffect(() => {
    let rafId = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (window.innerWidth >= 768 || isMenuOpen || isSidebarOpen) {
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
  }, [isMenuOpen, isSidebarOpen]);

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

  const handleToggleSidebarTree = () => {
    setIsMenuOpen(false);
    if (onToggleSidebar) onToggleSidebar();
  };

  const handleToggleWheel = () => {
    window.dispatchEvent(new CustomEvent('commandatlas:close-overlays'));
    setIsMenuOpen((prev) => !prev);
  };

  return (
    <>
      <nav
        aria-label="Global header"
        className={`sticky top-0 z-40 h-14 w-full bg-[#0b0b0c]/88 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 lg:px-8 transition-transform duration-normal ease-ca-out ${
          hiddenOnMobile ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="h-full w-full max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          {/* Desktop Header (lg:flex) */}
          <div className="hidden lg:flex items-center justify-between gap-6 w-full min-w-0">
            <div className="flex items-center gap-6 min-w-0">
              <Link
                href="/"
                className="font-display text-[18px] font-semibold tracking-tight text-white no-underline hover:no-underline focus-visible:no-underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
              >
                Command<span className="text-[var(--accent-primary)]">Atlas</span>
              </Link>

              <RichNavigationMenu />
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <SyncStatusIndicator />
              <DisplayMenu />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Open command search palette"
                className="h-9 w-[220px] justify-between px-3 bg-[var(--bg-recessed)] border-[var(--border-subtle)] hover:border-[var(--border-section)]"
              >
                <span className="inline-flex items-center gap-2 text-[var(--text-muted)] truncate">
                  <NavIcon name="search" size={14} />
                  <span>Search commands...</span>
                </span>
                <Kbd aria-hidden="true">⌘K</Kbd>
              </Button>
              <InstallAppButton variant="pill" />
            </div>
          </div>

          {/* Mobile / Tablet Single-Row Bar (< lg) */}
          <div className="flex lg:hidden items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {hasSidebar && (
                <Button
                  type="button"
                  variant={isSidebarOpen ? 'default' : 'outline'}
                  size="icon"
                  onClick={handleToggleSidebarTree}
                  aria-label="Toggle documentation tree"
                  aria-expanded={isSidebarOpen}
                  className="min-[769px]:hidden h-9 w-9 shrink-0"
                >
                  <NavIcon name="sidebar" size={17} />
                </Button>
              )}

              <Link
                href="/"
                className="font-display text-[17px] font-semibold tracking-tight text-white no-underline hover:no-underline focus-visible:no-underline whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
              >
                Command<span className="text-[var(--accent-primary)]">Atlas</span>
              </Link>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search commands"
                className="h-9 w-9 p-0 sm:w-auto sm:px-3 bg-[var(--bg-recessed)] border-[var(--border-subtle)]"
              >
                <NavIcon name="search" size={16} className="text-[var(--text-muted)]" />
                <span className="hidden sm:inline text-[12.5px] text-[var(--text-muted)]">
                  Search
                </span>
                <Kbd className="hidden sm:inline-flex" aria-hidden="true">
                  ⌘K
                </Kbd>
              </Button>

              <Button
                type="button"
                variant={isMenuOpen ? 'default' : 'outline'}
                size="icon"
                onClick={handleToggleWheel}
                aria-label="Toggle quick navigation wheel"
                aria-expanded={isMenuOpen}
                className="h-9 w-9 rounded-full shrink-0"
              >
                <NavIcon name="compass" size={18} />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Radial Wheel Overlay (< lg) */}
      <CircularNavigation
        open={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={MOBILE_WHEEL_ITEMS}
        secondaryItems={MOBILE_DOCK_ITEMS}
        extraDockContent={<InstallAppButton variant="dock" />}
      />

      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />
      <ShortcutsDialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen} />
    </>
  );
}

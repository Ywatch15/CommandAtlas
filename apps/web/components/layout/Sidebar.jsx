'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CategoryIcon } from '@/components/command/CategoryTile.jsx';
import Tooltip from '@/components/ui/Tooltip.jsx';
import { db } from '@/lib/db/index.js';
import { isClientOffline, subscribeOnlineStatus } from '@/lib/db/hooks.js';

/**
 * Sidebar — Hierarchical documentation tree explorer.
 *
 * Loads category + command data from the public pack JSON files
 * (same source as lib/content.js and IndexedDB sync) so the tree
 * renders on first paint without waiting for IndexedDB population.
 *
 * Props:
 *   items     — legacy flat list ({ label, href, active }[]), used as
 *               fallback while pack data loads.
 *   collapsed — controlled collapse state from AppShell.
 *   onToggleCollapse — callback to flip collapsed state in AppShell.
 */
export default function Sidebar({
  items = [],
  collapsed = false,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
  hideMobileTrigger = false,
}) {
  const pathname = usePathname();
  const [categories, setCategories] = useState([]);
  const [commandsByCategory, setCommandsByCategory] = useState({});
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const activeCommandRef = useRef(null);
  const activeCategoryRef = useRef(null);

  const isMobileOpen = typeof mobileOpen === 'boolean' ? mobileOpen : internalMobileOpen;
  const setIsMobileOpen = useCallback(
    (nextVal) => {
      if (onMobileOpenChange) {
        onMobileOpenChange(typeof nextVal === 'function' ? nextVal(isMobileOpen) : nextVal);
      } else {
        setInternalMobileOpen(nextVal);
      }
    },
    [isMobileOpen, onMobileOpenChange]
  );

  // ── Close mobile drawer on route change or Escape/close-overlays ──
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname, setIsMobileOpen]);

  useEffect(() => {
    const handleClose = () => setIsMobileOpen(false);
    window.addEventListener('commandatlas:close-overlays', handleClose);
    return () => window.removeEventListener('commandatlas:close-overlays', handleClose);
  }, [setIsMobileOpen]);

  // ── Load tree data from public pack files (online) or IndexedDB (offline) ──
  useEffect(() => {
    let active = true;

    async function loadTreeData() {
      try {
        let allCats = [];
        let allCmds = [];

        if (isClientOffline()) {
          const [localCats, localCmds] = await Promise.all([
            db.categories.toArray(),
            db.commands.toArray(),
          ]);
          allCats = localCats;
          allCmds = localCmds;
        } else {
          const manifestRes = await fetch('/manifests/latest.json');
          if (!manifestRes.ok) return;
          const manifest = await manifestRes.json();

          const catSeen = new Set();
          const packPromises = (manifest.packs || []).map(async (entry) => {
            const packRes = await fetch(`/packs/commands/${entry.packId}.json`);
            if (!packRes.ok) return null;
            return packRes.json();
          });
          const packs = await Promise.all(packPromises);

          for (const pack of packs) {
            if (!pack) continue;
            for (const cat of pack.categories || []) {
              if (!catSeen.has(cat.slug)) {
                catSeen.add(cat.slug);
                allCats.push(cat);
              }
            }
            for (const cmd of pack.commands || []) {
              allCmds.push(cmd);
            }
          }
        }

        if (!active) return;

        allCats.sort((a, b) => {
          const nameA = (a.frontmatter?.name || a.name || a.slug).toLowerCase();
          const nameB = (b.frontmatter?.name || b.name || b.slug).toLowerCase();
          return nameA.localeCompare(nameB);
        });

        const grouped = {};
        for (const cmd of allCmds) {
          const catKey = (cmd.frontmatter?.category || cmd.category || 'other').split('/')[0];
          if (!grouped[catKey]) grouped[catKey] = [];
          grouped[catKey].push(cmd);
        }
        for (const key of Object.keys(grouped)) {
          grouped[key].sort((a, b) => {
            const nameA = (a.frontmatter?.name || a.name || a.slug).toLowerCase();
            const nameB = (b.frontmatter?.name || b.name || b.slug).toLowerCase();
            return nameA.localeCompare(nameB);
          });
        }

        setCategories(allCats);
        setCommandsByCategory(grouped);
        setLoaded(true);
      } catch {
        // Fallback to items prop
      }
    }

    loadTreeData();
    const unsub = subscribeOnlineStatus(loadTreeData);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // ── Auto-expand current category from pathname ───────────────────
  useEffect(() => {
    if (!loaded) return;

    let currentCatSlug = '';

    if (pathname?.startsWith('/category/')) {
      currentCatSlug = pathname.replace('/category/', '').split('/')[0];
    } else if (pathname?.startsWith('/command/')) {
      const cmdSlug = pathname.replace('/command/', '');
      for (const [catSlug, cmds] of Object.entries(commandsByCategory)) {
        if (cmds.some((c) => c.slug === cmdSlug)) {
          currentCatSlug = catSlug;
          break;
        }
      }
    }

    if (currentCatSlug) {
      setExpandedCategories((prev) => {
        if (prev.has(currentCatSlug)) return prev;
        const next = new Set(prev);
        next.add(currentCatSlug);
        return next;
      });
    }
  }, [pathname, commandsByCategory, loaded]);

  // ── Scroll active command or category into view ──────────────────
  useEffect(() => {
    const target = activeCommandRef.current || activeCategoryRef.current;
    if (target && typeof target.scrollIntoView === 'function') {
      const reduce =
        document.documentElement.dataset.reducedMotion === 'reduce' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [pathname, expandedCategories, collapsed]);

  // ── Toggle category expand/collapse ──────────────────────────────
  const toggleCategory = useCallback((catSlug, e) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catSlug)) {
        next.delete(catSlug);
      } else {
        next.add(catSlug);
      }
      return next;
    });
  }, []);

  // ── Shared tree renderer (used in both desktop + mobile) ─────────
  const renderTree = () => {
    if (categories.length > 0) {
      return categories.map((cat) => {
        const catSlug = cat.slug;
        const catName = cat.frontmatter?.name || cat.name || catSlug;
        const isCatActive = pathname === `/category/${catSlug}`;
        const isExpanded = expandedCategories.has(catSlug);
        const catCmds = commandsByCategory[catSlug] || [];
        const hasCmds = catCmds.length > 0;
        const sublistId = `sb-sub-${catSlug}`;

        // Determine if current command lives under this category
        const cmdSlugFromPath = pathname?.startsWith('/command/')
          ? pathname.replace('/command/', '')
          : null;
        const containsActiveCmd = cmdSlugFromPath
          ? catCmds.some((c) => c.slug === cmdSlugFromPath)
          : false;

        return (
          <div key={catSlug} className="sb-cat">
            <div
              className={
                'sb-cat-row' +
                (isCatActive ? ' sb-cat-current' : '') +
                (containsActiveCmd ? ' sb-cat-parent-active' : '')
              }
            >
              <Link
                href={`/category/${catSlug}`}
                ref={isCatActive || containsActiveCmd ? activeCategoryRef : undefined}
                className={'sb-cat-link group' + (isCatActive ? ' sb-cat-link-active' : '')}
              >
                <CategoryIcon
                  slug={catSlug}
                  size={14}
                  active={isCatActive || containsActiveCmd}
                  inheritColor
                  className="sb-cat-icon"
                />
                <span className="sb-cat-label">{catName}</span>
              </Link>
              {hasCmds && <span className="sb-cat-count">{catCmds.length}</span>}
              {hasCmds ? (
                <button
                  type="button"
                  className="sb-chevron"
                  onClick={(e) => toggleCategory(catSlug, e)}
                  aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${catName}`}
                  aria-expanded={isExpanded}
                  aria-controls={sublistId}
                >
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className={'sb-chev-svg' + (isExpanded ? ' sb-chev-open' : '')}
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              ) : (
                <span className="sb-chev-space" />
              )}
            </div>

            {hasCmds && (
              <div className="ca-expand" data-open={isExpanded ? 'true' : 'false'}>
                <div className="ca-expand-inner">
                  <div
                    className="sb-cmd-list"
                    id={sublistId}
                    role="group"
                    aria-label={`${catName} commands`}
                  >
                    {catCmds.map((cmd) => {
                      const cmdSlug = cmd.slug;
                      const isCmdActive = pathname === `/command/${cmdSlug}`;
                      const cmdName = cmd.frontmatter?.name || cmd.name || cmdSlug;
                      return (
                        <Link
                          key={cmdSlug}
                          href={`/command/${cmdSlug}`}
                          tabIndex={isExpanded ? undefined : -1}
                          className={'sb-cmd' + (isCmdActive ? ' sb-cmd-active' : '')}
                          ref={isCmdActive ? activeCommandRef : undefined}
                        >
                          {cmdName}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      });
    }

    // Fallback: flat list while pack data loads
    return items.map((item) => {
      const isActive = item.active || pathname === item.href;
      return (
        <Link
          key={item.href}
          href={item.href}
          className={'sb-flat-link' + (isActive ? ' sb-flat-active' : '')}
        >
          {item.label}
        </Link>
      );
    });
  };

  // ── Collapse/expand chevron icon (desktop only) ──────────────────
  const CollapseIcon = ({ pointLeft }) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      {pointLeft ? <polyline points="15 18 9 12 15 6" /> : <polyline points="9 18 15 12 9 6" />}
    </svg>
  );

  return (
    <>
      {/* ── Desktop sidebar ──────────────────────────────────────── */}
      <aside
        aria-label="Documentation sidebar"
        className={'sb hidden min-[769px]:flex' + (collapsed ? ' sb-collapsed' : '')}
      >
        {collapsed ? (
          /* Collapsed icon rail (default at 1024–1279 or manual collapse) */
          <div className="ca-reveal flex flex-col items-center h-full py-2 gap-1.5 overflow-hidden">
            <button
              type="button"
              className="sb-rail-expand ca-press"
              onClick={onToggleCollapse}
              aria-label="Expand documentation sidebar"
              title="Expand sidebar"
            >
              <CollapseIcon pointLeft={false} />
            </button>
            <nav
              aria-label="Category icon navigation"
              className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col items-center gap-1 px-1.5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {(categories.length > 0
                ? categories
                : items.map((it) => ({
                    slug: it.href.replace('/category/', ''),
                    name: it.label,
                  }))
              ).map((cat) => {
                const catSlug = cat.slug;
                const catName = cat.frontmatter?.name || cat.name || catSlug;
                const catCmds = commandsByCategory[catSlug] || [];
                const cmdSlugFromPath = pathname?.startsWith('/command/')
                  ? pathname.replace('/command/', '')
                  : null;
                const isActive =
                  pathname === `/category/${catSlug}` ||
                  (cmdSlugFromPath ? catCmds.some((c) => c.slug === cmdSlugFromPath) : false);
                return (
                  <Tooltip key={catSlug} side="right" content={catName}>
                    <Link
                      href={`/category/${catSlug}`}
                      ref={isActive ? activeCategoryRef : undefined}
                      aria-label={catName}
                      className={`ca-press inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-sm)] border no-underline hover:no-underline transition-colors duration-fast ${
                        isActive
                          ? 'bg-accent-bg border-accent-primary/40 text-accent-primary'
                          : 'bg-transparent border-transparent text-text-muted hover:bg-hover hover:text-text-primary'
                      }`}
                    >
                      <CategoryIcon slug={catSlug} size={17} active={isActive} inheritColor />
                    </Link>
                  </Tooltip>
                );
              })}
            </nav>
          </div>
        ) : (
          <div className="ca-reveal flex flex-col h-full min-h-0">
            {/* Header row */}
            <div className="sb-head">
              <span className="sb-head-label">Documentation Tree</span>
              <button
                type="button"
                className="sb-collapse-btn ca-press"
                onClick={onToggleCollapse}
                aria-label="Collapse documentation sidebar"
                title="Collapse sidebar"
              >
                <CollapseIcon pointLeft={true} />
              </button>
            </div>
            {/* Tree nav */}
            <nav className="sb-nav" aria-label="Documentation navigation">
              {renderTree()}
            </nav>
          </div>
        )}
      </aside>

      {/* ── Mobile bottom-sheet trigger + drawer (≤ 768px) ────────── */}
      {!hideMobileTrigger && (
        <div className="sb-m-trigger-bar block min-[769px]:hidden">
          <button
            type="button"
            className="sb-m-trigger"
            onClick={() => setIsMobileOpen((v) => !v)}
            aria-expanded={isMobileOpen}
            aria-label="Open documentation tree"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span>Documentation Tree</span>
          </button>
        </div>
      )}

      {isMobileOpen && (
        <div className="sb-m-backdrop" onClick={() => setIsMobileOpen(false)} aria-hidden="true" />
      )}

      <div
        className={'sb-m-sheet' + (isMobileOpen ? ' sb-m-sheet-open' : '')}
        aria-hidden={!isMobileOpen}
        role={isMobileOpen ? 'dialog' : undefined}
        aria-modal={isMobileOpen ? 'true' : undefined}
        aria-label={isMobileOpen ? 'Documentation tree' : undefined}
      >
        <div className="sb-m-sheet-handle" />
        <div className="sb-m-sheet-head">
          <span className="sb-head-label">Documentation Tree</span>
          <button
            type="button"
            className="sb-m-close"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close documentation tree"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <nav className="sb-m-nav" aria-label="Mobile documentation navigation">
          {isMobileOpen ? renderTree() : null}
        </nav>
      </div>

      <style jsx>{`
        /* ============================================================
           DESKTOP SIDEBAR
           ============================================================ */
        .sb {
          width: 250px;
          background-color: var(--bg-sidebar);
          border-right: 1px solid var(--border-subtle);
          height: calc(100vh - 56px);
          position: sticky;
          top: 56px;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          z-index: 30;
          overflow: hidden;
        }

        .sb-collapsed {
          width: 56px;
        }

        /* ── Header ──────────────────────────────────────────── */
        .sb-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 10px 8px 14px;
          flex-shrink: 0;
          border-bottom: 1px solid var(--border-subtle);
        }

        .sb-head-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          white-space: nowrap;
        }

        .sb-collapse-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          padding: 0;
          background: none;
          border: none;
          border-radius: 4px;
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
        }
        .sb-collapse-btn:hover {
          color: var(--text-primary);
        }
        .sb-collapse-btn:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: -1px;
        }

        /* ── Collapsed rail ──────────────────────────────────── */
        .sb-rail-expand {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 40px;
          margin-top: 8px;
          padding: 0;
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
        }
        .sb-rail-expand:hover {
          color: var(--text-primary);
        }
        .sb-rail-expand:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: -1px;
        }

        /* ── Nav scroll container ────────────────────────────── */
        .sb-nav {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 4px 0;
        }

        /* ── Category ────────────────────────────────────────── */
        :global(.sb-cat) {
          display: flex;
          flex-direction: column;
          margin-bottom: 4px;
        }

        :global(.sb-cat-row) {
          display: flex;
          align-items: center;
          min-height: 38px;
          padding: 6px 12px;
          gap: 8px;
          border-left: 2px solid transparent;
          border-radius: 0 4px 4px 0;
          transition: background-color 0.12s ease;
        }
        :global(.sb-cat-row:hover) {
          background-color: var(--bg-hover);
        }
        :global(.sb-cat-row.sb-cat-current) {
          border-left-color: var(--accent-primary);
          background-color: var(--bg-hover);
        }
        :global(.sb-cat-row.sb-cat-parent-active) {
          border-left-color: var(--accent-primary);
        }

        /* ── Category count ─────────────────────────────────── */
        :global(.sb-cat-count) {
          font-size: 11px;
          font-weight: 500;
          color: var(--text-muted);
          margin-left: auto;
          flex-shrink: 0;
        }

        /* ── Chevron toggle ──────────────────────────────────── */
        :global(.sb-chevron) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          padding: 0;
          margin: 0;
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
          border-radius: 4px;
        }
        :global(.sb-chevron:hover) {
          color: var(--text-primary);
          background-color: var(--bg-surface);
        }
        :global(.sb-chevron:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: -1px;
        }

        :global(.sb-chev-space) {
          width: 22px;
          flex-shrink: 0;
          margin-left: auto;
        }

        :global(.sb-chev-svg) {
          transition: transform 0.12s ease;
          transform: rotate(0deg);
        }
        :global(.sb-chev-svg.sb-chev-open) {
          transform: rotate(90deg);
        }

        /* ── Category link ───────────────────────────────────── */
        :global(.sb-cat-link) {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
          min-width: 0;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-primary) !important;
          text-decoration: none !important;
        }
        :global(.sb-cat-label) {
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        :global(.sb-cat-icon) {
          color: var(--text-muted);
          transition: color 0.12s ease;
        }
        :global(.sb-cat-row:hover .sb-cat-icon),
        :global(.sb-cat-link:hover .sb-cat-icon),
        :global(.sb-cat-link.sb-cat-link-active .sb-cat-icon),
        :global(.sb-cat-row.sb-cat-parent-active .sb-cat-icon) {
          color: var(--accent-primary);
        }
        :global(.sb-cat-link:hover) {
          color: var(--accent) !important;
          text-decoration: none !important;
        }
        :global(.sb-cat-link.sb-cat-link-active) {
          color: var(--accent) !important;
          font-weight: 600;
        }

        /* ── Command child list ──────────────────────────────── */
        :global(.sb-cmd-list) {
          display: flex;
          flex-direction: column;
          margin-left: 16px;
          padding: 2px 0 4px 0;
          border-left: 1px solid var(--border-subtle);
        }

        :global(.sb-cmd) {
          display: flex;
          align-items: center;
          min-height: 34px;
          font-size: 13px;
          font-family: var(--font-mono, 'SFMono-Regular', Consolas, monospace);
          padding: 4px 8px 4px 14px;
          color: var(--text-muted) !important;
          text-decoration: none !important;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          border-left: 2px solid transparent;
          margin-left: -1px;
        }
        :global(.sb-cmd:hover) {
          color: var(--text-primary) !important;
          background-color: var(--bg-hover) !important;
          text-decoration: none !important;
        }
        :global(.sb-cmd.sb-cmd-active) {
          color: var(--accent-primary) !important;
          border-left-color: var(--accent-primary) !important;
          background-color: var(--accent-bg) !important;
          font-weight: 500;
        }

        /* ── Fallback flat list ──────────────────────────────── */
        :global(.sb-flat-link) {
          display: flex;
          align-items: center;
          padding: 6px 14px;
          text-decoration: none !important;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-muted) !important;
          border-left: 2px solid transparent;
        }
        :global(.sb-flat-link:hover) {
          color: var(--text-primary) !important;
          background-color: var(--bg-hover) !important;
          text-decoration: none !important;
        }
        :global(.sb-flat-link.sb-flat-active) {
          color: var(--accent-primary) !important;
          border-left-color: var(--accent-primary) !important;
          background-color: var(--accent-bg) !important;
        }

        /* ============================================================
           MOBILE BOTTOM-SHEET
           ============================================================ */
        .sb-m-trigger-bar {
          display: none;
        }

        .sb-m-backdrop {
          display: none;
        }

        .sb-m-sheet {
          display: none;
        }

        @media (max-width: 768px) {
          /* Hide desktop sidebar entirely on mobile */
          .sb {
            display: none !important;
          }

          .sb-m-trigger-bar {
            display: block;
            padding: 8px 16px;
            background-color: var(--bg-sidebar);
            border-bottom: 1px solid var(--border-subtle);
            width: 100%;
            flex-shrink: 0;
          }

          .sb-m-trigger {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            min-height: 44px;
            background: none;
            border: 1px solid var(--border-subtle);
            border-radius: 6px;
            padding: 10px 14px;
            font-size: 13.5px;
            font-weight: 500;
            color: var(--text-primary);
            cursor: pointer;
          }
          .sb-m-trigger svg {
            transition: transform 0.15s ease;
          }
          .sb-m-trigger[aria-expanded='true'] svg {
            transform: rotate(90deg);
          }

          .sb-m-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            background-color: rgba(0, 0, 0, 0.65);
            z-index: 48;
          }

          .sb-m-sheet {
            display: flex;
            flex-direction: column;
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            max-height: 80vh;
            background-color: var(--bg-sidebar);
            border-top: 1px solid var(--border-subtle);
            border-radius: 16px 16px 0 0;
            z-index: 49;
            transform: translateY(100%);
            visibility: hidden;
            transition:
              transform 0.25s cubic-bezier(0.16, 1, 0.3, 1),
              visibility 0s linear 0.25s;
            box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.5);
          }

          .sb-m-sheet.sb-m-sheet-open {
            transform: translateY(0);
            visibility: visible;
            transition:
              transform 0.25s cubic-bezier(0.16, 1, 0.3, 1),
              visibility 0s;
          }

          .sb-m-sheet-handle {
            width: 36px;
            height: 4px;
            background-color: var(--border-subtle);
            border-radius: 2px;
            margin: 10px auto 2px;
            flex-shrink: 0;
          }

          .sb-m-sheet-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 16px;
            border-bottom: 1px solid var(--border-subtle);
            flex-shrink: 0;
          }

          .sb-m-close {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            min-width: 44px;
            min-height: 44px;
            padding: 0;
            background: none;
            border: none;
            color: var(--text-muted);
            cursor: pointer;
            border-radius: 6px;
          }
          .sb-m-close:hover {
            color: var(--text-primary);
            background-color: var(--bg-elevated);
          }

          .sb-m-nav {
            flex: 1;
            overflow-y: auto;
            padding: 8px 0 24px;
            -webkit-overflow-scrolling: touch;
          }

          /* Minimum 44px touch targets on mobile for all drawer items */
          :global(.sb-cat-row) {
            padding: 8px 16px 8px 16px;
            min-height: 44px;
          }

          :global(.sb-chevron) {
            min-width: 44px;
            min-height: 44px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          :global(.sb-cmd) {
            padding: 8px 16px 8px 24px;
            min-height: 44px;
            display: flex;
            align-items: center;
          }

          :global(.sb-flat-link) {
            padding: 10px 16px;
            min-height: 44px;
            display: flex;
            align-items: center;
          }
        }
      `}</style>
    </>
  );
}

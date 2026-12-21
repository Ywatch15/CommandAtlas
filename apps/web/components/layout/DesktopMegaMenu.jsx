'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu.jsx';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';
import { useNavCatalog } from '@/components/layout/NavCatalogContext.jsx';
import {
  BROWSE_LINK,
  HOW_TO_ROUTE_EXISTS,
  LEARN_LINKS,
  TOOLS_LINKS,
  isAnyRouteActive,
  isRouteActive,
} from '@/components/layout/navConfig.js';
import { cn } from '@/lib/utils.js';

export default function DesktopMegaMenu({ onOpenSearch }) {
  const pathname = usePathname();
  const [activeValue, setActiveValue] = useState('');
  const [openSubmenu, setOpenSubmenu] = useState('');
  const { categories, totalTopics, totalCommands } = useNavCatalog();

  // Close open mega-menu panel cleanly on route navigation
  useEffect(() => {
    setActiveValue('');
    setOpenSubmenu('');
  }, [pathname]);

  const isBrowseActive = isRouteActive(pathname, BROWSE_LINK);
  const isLearnActive = isAnyRouteActive(pathname, LEARN_LINKS);
  const isToolsActive = isAnyRouteActive(pathname, TOOLS_LINKS);
  const isHowActive = isRouteActive(pathname, { href: '/how' });

  return (
    <NavigationMenu
      value={activeValue}
      onValueChange={setActiveValue}
      aria-label="Primary navigation"
      className="hidden lg:flex"
    >
      <NavigationMenuList>
        {/* 1. Browse Mega-Menu (max 720px) */}
        <NavigationMenuItem value="browse">
          <NavigationMenuTrigger data-active={isBrowseActive ? 'true' : undefined}>
            Browse
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="w-[min(720px,calc(100vw-2rem))] grid grid-cols-[200px_minmax(0,1fr)] bg-surface">
              {/* Featured Offline Catalog Tile */}
              <div className="p-4 bg-elevated/70 border-r border-border-subtle flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                    Command Library
                  </span>
                  <p className="text-[14px] font-heading font-semibold text-text-primary leading-snug m-0">
                    {totalTopics} topics, {totalCommands} commands, works offline
                  </p>
                  <p className="text-[12px] text-text-secondary leading-relaxed m-0">
                    Every topic pack compiles locally into IndexedDB for instant zero-network
                    lookup.
                  </p>
                </div>
                <NavigationMenuLink asChild>
                  <Link
                    href="/categories"
                    className="ca-press ca-btn-primary inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] text-[12.5px] font-semibold no-underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                  >
                    Open all topics
                  </Link>
                </NavigationMenuLink>
              </div>

              {/* 3-Column Topics Grid */}
              <div className="p-3 grid grid-cols-3 gap-1">
                {categories.map((cat) => {
                  const catActive = pathname === `/category/${cat.slug}`;
                  return (
                    <NavigationMenuLink key={cat.slug} asChild active={catActive}>
                      <Link
                        href={`/category/${cat.slug}`}
                        className={cn(
                          'group flex items-start gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary min-w-0',
                          catActive
                            ? 'bg-hover border-accent-primary/40'
                            : 'border-transparent hover:bg-hover hover:border-border-subtle'
                        )}
                      >
                        <span className="mt-0.5 shrink-0">
                          <CategoryIcon slug={cat.slug} size={14} active={catActive} />
                        </span>
                        <span className="min-w-0 flex-1 flex flex-col">
                          <span className="flex items-center justify-between gap-1.5 min-w-0">
                            <span className="text-[12.5px] font-medium text-text-primary truncate leading-tight">
                              {cat.name}
                            </span>
                            <span className="font-mono text-[10.5px] text-text-muted shrink-0">
                              {cat.commandCount}
                            </span>
                          </span>
                          <span className="text-[11px] text-text-muted truncate leading-tight mt-0.5">
                            {cat.description || `${cat.commandCount} commands`}
                          </span>
                        </span>
                      </Link>
                    </NavigationMenuLink>
                  );
                })}
              </div>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* 2. Learn Dropdown (380px) */}
        <NavigationMenuItem value="learn">
          <NavigationMenuTrigger data-active={isLearnActive ? 'true' : undefined}>
            Learn
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="w-[min(390px,calc(100vw-2rem))] p-2.5 bg-surface flex flex-col gap-1">
              {LEARN_LINKS.map((item) => {
                const active = isRouteActive(pathname, item);
                if (Array.isArray(item.children) && item.children.length > 0) {
                  const isSubOpen = openSubmenu === item.label;
                  return (
                    <div key={item.label} className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-expanded={isSubOpen}
                        onClick={() =>
                          setOpenSubmenu((prev) => (prev === item.label ? '' : item.label))
                        }
                        className={cn(
                          'w-full text-left flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-3 py-2 border transition-colors duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
                          active
                            ? 'bg-hover border-accent-primary/40'
                            : 'border-transparent hover:bg-hover hover:border-border-subtle'
                        )}
                      >
                        <span className="flex items-center justify-between gap-2 text-[13px] font-medium text-text-primary leading-snug">
                          <span>{item.label}</span>
                          <span className="text-[11px] text-text-muted" aria-hidden="true">
                            {isSubOpen ? '▾' : '▸'}
                          </span>
                        </span>
                        <span className="text-[11.5px] text-text-muted leading-snug truncate">
                          {item.description}
                        </span>
                      </button>
                      {isSubOpen && (
                        <div className="pl-3 ml-2 border-l border-border-subtle flex flex-col gap-0.5">
                          {item.children.map((child) => {
                            const childActive = isRouteActive(pathname, child);
                            return (
                              <NavigationMenuLink key={child.href} asChild active={childActive}>
                                <Link
                                  href={child.href}
                                  className={cn(
                                    'flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
                                    childActive
                                      ? 'bg-hover border-accent-primary/40'
                                      : 'border-transparent hover:bg-hover hover:border-border-subtle'
                                  )}
                                >
                                  <span className="text-[12.5px] font-medium text-text-primary leading-snug">
                                    {child.label}
                                  </span>
                                  {child.description && (
                                    <span className="text-[11px] text-text-muted leading-snug truncate">
                                      {child.description}
                                    </span>
                                  )}
                                </Link>
                              </NavigationMenuLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <NavigationMenuLink key={item.href} asChild active={active}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-3 py-2 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
                        active
                          ? 'bg-hover border-accent-primary/40'
                          : 'border-transparent hover:bg-hover hover:border-border-subtle'
                      )}
                    >
                      <span className="flex items-center gap-2 text-[13px] font-medium text-text-primary leading-snug">
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="inline-flex items-center rounded-full border border-lime-400/40 bg-lime-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-lime-400">
                            {item.badge}
                          </span>
                        )}
                      </span>
                      <span className="text-[11.5px] text-text-muted leading-snug truncate">
                        {item.description}
                      </span>
                    </Link>
                  </NavigationMenuLink>
                );
              })}
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* 3. Tools Dropdown (360px) */}
        <NavigationMenuItem value="tools">
          <NavigationMenuTrigger data-active={isToolsActive ? 'true' : undefined}>
            Tools
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="w-[min(360px,calc(100vw-2rem))] p-2.5 bg-surface flex flex-col gap-1">
              {TOOLS_LINKS.map((item) => {
                const active = item.action ? false : isRouteActive(pathname, item);
                if (item.action === 'open-search') {
                  return (
                    <NavigationMenuLink key={item.label} asChild>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveValue('');
                          if (onOpenSearch) onOpenSearch();
                        }}
                        className="w-full text-left flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-3 py-2 border border-transparent hover:bg-hover hover:border-border-subtle transition-colors duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                      >
                        <span className="text-[13px] font-medium text-text-primary leading-snug">
                          {item.label}
                        </span>
                        <span className="text-[11.5px] text-text-muted leading-snug truncate">
                          {item.description}
                        </span>
                      </button>
                    </NavigationMenuLink>
                  );
                }

                return (
                  <NavigationMenuLink key={item.href} asChild active={active}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-3 py-2 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
                        active
                          ? 'bg-hover border-accent-primary/40'
                          : 'border-transparent hover:bg-hover hover:border-border-subtle'
                      )}
                    >
                      <span className="flex items-center gap-2 text-[13px] font-medium text-text-primary leading-snug">
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="inline-flex items-center rounded-full border border-lime-400/40 bg-lime-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-lime-400">
                            {item.badge}
                          </span>
                        )}
                      </span>
                      <span className="text-[11.5px] text-text-muted leading-snug truncate">
                        {item.description}
                      </span>
                    </Link>
                  </NavigationMenuLink>
                );
              })}
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* 4. How-to (included only if /how index route exists) */}
        {HOW_TO_ROUTE_EXISTS && (
          <NavigationMenuItem>
            <NavigationMenuLink asChild active={isHowActive}>
              <Link
                href="/how"
                data-active={isHowActive ? 'true' : undefined}
                className={navigationMenuTriggerStyle()}
              >
                How-to
              </Link>
            </NavigationMenuLink>
          </NavigationMenuItem>
        )}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

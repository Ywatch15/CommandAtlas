'use client';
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
} from '@/components/ui/NavigationMenu.jsx';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';
import NavIcon from '@/components/ui/NavIcon.jsx';
import { isRouteActive } from '@/components/ui/navigationLayout.js';
import { cn } from '@/lib/utils.js';
import { EXPLORE_CORE_TOOLS, EXPLORE_TOP_TECH, WORKSPACE_LINKS } from './navigationConfig.js';

export default function RichNavigationMenu() {
  const pathname = usePathname();
  const isExplainActive = isRouteActive(pathname, { href: '/explain' });

  return (
    <NavigationMenu aria-label="Main navigation">
      <NavigationMenuList>
        {/* Explore 3-Column Mega-Menu */}
        <NavigationMenuItem>
          <NavigationMenuTrigger>Explore</NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="w-[min(840px,calc(100vw-2rem))] grid grid-cols-3 divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="col-span-2 p-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)] mb-3 px-1">
                  Core Tools
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {EXPLORE_CORE_TOOLS.map((tool) => {
                    const active = isRouteActive(pathname, tool);
                    return (
                      <NavigationMenuLink key={tool.href} asChild active={active}>
                        <Link
                          href={tool.href}
                          className={cn(
                            'group flex items-start gap-3 rounded-[var(--radius-md)] p-3 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                            active
                              ? 'bg-[var(--bg-hover)] border-[var(--accent-primary)]/40'
                              : 'border-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-subtle)]'
                          )}
                        >
                          <span
                            className={cn(
                              'inline-flex items-center justify-center w-8 h-8 rounded-md border shrink-0 transition-colors duration-fast',
                              active
                                ? 'bg-[var(--accent-bg)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/35'
                            )}
                          >
                            <NavIcon name={tool.iconName} size={16} />
                          </span>
                          <span className="min-w-0 flex flex-col gap-0.5">
                            <span className="text-[13.5px] font-medium text-white leading-snug">
                              {tool.label}
                            </span>
                            <span className="text-[12px] text-[var(--text-muted)] leading-snug line-clamp-2">
                              {tool.description}
                            </span>
                          </span>
                        </Link>
                      </NavigationMenuLink>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-1 p-5 flex flex-col">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)] mb-3 px-1">
                  Top Technologies
                </div>
                <div className="flex flex-col gap-1.5">
                  {EXPLORE_TOP_TECH.map((tech) => {
                    const active = isRouteActive(pathname, tech);
                    return (
                      <NavigationMenuLink key={tech.slug} asChild active={active}>
                        <Link
                          href={tech.href}
                          className={cn(
                            'group flex items-center gap-3 rounded-[var(--radius-md)] p-2.5 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                            active
                              ? 'bg-[var(--bg-hover)] border-[var(--accent-primary)]/40'
                              : 'border-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-subtle)]'
                          )}
                        >
                          <span
                            className={cn(
                              'inline-flex items-center justify-center w-8 h-8 rounded-md border shrink-0 transition-colors duration-fast',
                              active
                                ? 'bg-[var(--accent-bg)] border-[var(--accent-primary)]/40'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)]/35'
                            )}
                          >
                            <CategoryIcon slug={tech.slug} size={16} active={active} />
                          </span>
                          <span className="min-w-0 flex flex-col">
                            <span className="text-[13.5px] font-medium text-white leading-snug">
                              {tech.label}
                            </span>
                            <span className="text-[11.5px] text-[var(--text-muted)] leading-snug truncate">
                              {tech.description}
                            </span>
                          </span>
                        </Link>
                      </NavigationMenuLink>
                    );
                  })}
                </div>
              </div>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* Workspace 2-Column Dropdown */}
        <NavigationMenuItem>
          <NavigationMenuTrigger>Workspace</NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="w-[min(520px,calc(100vw-2rem))] p-5 bg-[var(--bg-surface)]">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)] mb-3 px-1">
                Personal Workspace
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {WORKSPACE_LINKS.map((item) => {
                  const active = isRouteActive(pathname, item);
                  return (
                    <NavigationMenuLink key={item.href} asChild active={active}>
                      <Link
                        href={item.href}
                        className={cn(
                          'group flex items-start gap-3 rounded-[var(--radius-md)] p-3 border transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                          active
                            ? 'bg-[var(--bg-hover)] border-[var(--accent-primary)]/40'
                            : 'border-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-subtle)]'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-flex items-center justify-center w-8 h-8 rounded-md border shrink-0 transition-colors duration-fast',
                            active
                              ? 'bg-[var(--accent-bg)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/35'
                          )}
                        >
                          <NavIcon name={item.iconName} size={16} />
                        </span>
                        <span className="min-w-0 flex flex-col gap-0.5">
                          <span className="text-[13.5px] font-medium text-white leading-snug">
                            {item.label}
                          </span>
                          <span className="text-[12px] text-[var(--text-muted)] leading-snug line-clamp-2">
                            {item.description}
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

        {/* Direct Explain Link */}
        <NavigationMenuItem>
          <NavigationMenuLink asChild active={isExplainActive}>
            <Link
              href="/explain"
              className={cn(
                navigationMenuTriggerStyle(),
                isExplainActive && 'bg-[var(--bg-hover)] text-white'
              )}
            >
              Explain
            </Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

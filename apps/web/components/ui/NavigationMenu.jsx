'use client';
import { forwardRef } from 'react';
import * as NavigationMenuPrimitive from '@radix-ui/react-navigation-menu';
import { cva } from 'class-variance-authority';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils.js';

export const navigationMenuTriggerStyle = cva(
  'group inline-flex h-9 w-max items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-transparent px-3 py-1.5 text-[13.5px] font-medium text-[var(--text-muted)] transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline hover:bg-[var(--bg-hover)] hover:text-white focus-visible:bg-[var(--bg-hover)] focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-[var(--bg-hover)] data-[state=open]:text-white'
);

export const NavigationMenu = forwardRef(function NavigationMenu(
  { className, children, ...props },
  ref
) {
  return (
    <NavigationMenuPrimitive.Root
      ref={ref}
      className={cn('relative z-50 flex max-w-max items-center justify-center', className)}
      {...props}
    >
      {children}
      <NavigationMenuViewport />
    </NavigationMenuPrimitive.Root>
  );
});

export const NavigationMenuList = forwardRef(function NavigationMenuList(
  { className, ...props },
  ref
) {
  return (
    <NavigationMenuPrimitive.List
      ref={ref}
      className={cn(
        'group flex flex-1 list-none items-center justify-center gap-1 m-0 p-0',
        className
      )}
      {...props}
    />
  );
});

export const NavigationMenuItem = NavigationMenuPrimitive.Item;

export const NavigationMenuTrigger = forwardRef(function NavigationMenuTrigger(
  { className, children, ...props },
  ref
) {
  return (
    <NavigationMenuPrimitive.Trigger
      ref={ref}
      className={cn(navigationMenuTriggerStyle(), 'group cursor-pointer', className)}
      {...props}
    >
      {children}
      <ChevronDown
        size={14}
        className="relative top-[0.5px] text-[var(--text-muted)] transition-transform duration-150 group-hover:text-[var(--accent-primary)] group-data-[state=open]:rotate-180 group-data-[state=open]:text-[var(--accent-primary)]"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  );
});

export const NavigationMenuContent = forwardRef(function NavigationMenuContent(
  { className, ...props },
  ref
) {
  return (
    <NavigationMenuPrimitive.Content
      ref={ref}
      className={cn('ca-navmenu-content left-0 top-0 w-full md:w-auto outline-none', className)}
      {...props}
    />
  );
});

export const NavigationMenuLink = NavigationMenuPrimitive.Link;

export const NavigationMenuViewport = forwardRef(function NavigationMenuViewport(
  { className, ...props },
  ref
) {
  return (
    <div className="fixed inset-x-4 top-[56px] pt-2 z-50 flex justify-center pointer-events-none">
      <NavigationMenuPrimitive.Viewport
        ref={ref}
        className={cn(
          'ca-navmenu-viewport pointer-events-auto relative h-[var(--radix-navigation-menu-viewport-height)] w-full md:w-[var(--radix-navigation-menu-viewport-width)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-section)] bg-[var(--bg-surface)] text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)] outline-none',
          className
        )}
        {...props}
      />
    </div>
  );
});

export const NavigationMenuIndicator = forwardRef(function NavigationMenuIndicator(
  { className, ...props },
  ref
) {
  return (
    <NavigationMenuPrimitive.Indicator
      ref={ref}
      className={cn(
        'top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden',
        className
      )}
      {...props}
    >
      <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-[var(--border-section)]" />
    </NavigationMenuPrimitive.Indicator>
  );
});

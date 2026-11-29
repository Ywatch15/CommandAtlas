'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils.js';
import NavIcon from './NavIcon.jsx';
import { getRadialItemOffset, isRouteActive } from './navigationLayout.js';

/**
 * Mobile-only radial wheel overlay rendered at z-50 via portal so the header's
 * backdrop-filter never clips it and Cmd+K palette (z-[1000+]) stays above it.
 */
export default function CircularNavigation({
  open = false,
  onClose,
  items = [],
  secondaryItems = [],
  extraDockContent = null,
  label = 'Quick navigation wheel',
}) {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);
  const closeBtnRef = useRef(null);
  const previousPathRef = useRef(pathname);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Auto-close overlay on client route navigation
  useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      if (open && onClose) onClose();
    }
  }, [pathname, open, onClose]);

  // Body scroll lock and focus management
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !document.querySelector('.ca-dialog-content')) {
        if (onClose) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!isMounted || !open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="ca-radial-backdrop fixed inset-0 z-50 bg-[#0b0b0c]/88 backdrop-blur-md flex flex-col items-center justify-center gap-6 px-4 py-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      {/* Responsive Obsidian Radial Wheel */}
      <div
        className="ca-radial-dial relative w-[min(340px,92vw)] aspect-square rounded-full bg-[var(--bg-surface)]/95 border border-[var(--border-section)] shadow-[0_24px_64px_rgba(0,0,0,0.8)] flex items-center justify-center shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle inner hairline guide ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none w-[min(244px,66vw)] aspect-square rounded-full border border-dashed border-[var(--border-section)]/80"
        />

        {/* Center Close Action (Solid Lime) */}
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close navigation wheel"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-[var(--accent-primary)] text-[var(--accent-foreground)] border border-[var(--accent-primary)] flex items-center justify-center shadow-[0_0_24px_rgba(198,244,50,0.28)] cursor-pointer hover:brightness-105 active:scale-95 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]"
        >
          <X size={22} strokeWidth={2.25} aria-hidden="true" />
        </button>

        {/* Radial Node Ring */}
        <nav aria-label="Core tools" className="contents">
          {items.map((item, idx) => {
            const { transform } = getRadialItemOffset(idx, items.length);
            const active = isRouteActive(pathname, item);
            const Icon = item.icon;
            const iconCls = cn(
              'shrink-0 transition-colors duration-150',
              active
                ? 'text-[var(--accent-foreground)]'
                : 'text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]'
            );
            return (
              <div
                key={item.href}
                className="absolute left-1/2 top-1/2 -ml-8 -mt-8 w-16 h-16"
                style={{ transform }}
              >
                <Link
                  href={item.href}
                  onClick={() => {
                    if (onClose) onClose();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group w-16 h-16 rounded-full border flex flex-col items-center justify-center gap-1 px-1 text-center transition-all duration-150 active:scale-95 no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                    active
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-foreground)] shadow-[0_0_20px_rgba(198,244,50,0.3)] font-semibold'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-white hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                  )}
                >
                  {Icon ? (
                    <Icon
                      size={18}
                      strokeWidth={active ? 2.25 : 1.9}
                      className={iconCls}
                      aria-hidden="true"
                    />
                  ) : item.iconName ? (
                    <NavIcon
                      name={item.iconName}
                      size={18}
                      strokeWidth={active ? 2.25 : 1.9}
                      className={iconCls}
                    />
                  ) : null}
                  <span className="text-[10px] leading-none tracking-tight truncate max-w-[54px]">
                    {item.shortLabel || item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Horizontal Secondary Pill Dock */}
      {(secondaryItems.length > 0 || extraDockContent) && (
        <div
          className="ca-radial-dock w-full max-w-[380px] flex flex-wrap items-center justify-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {secondaryItems.map((item) => {
            const active = isRouteActive(pathname, item);
            const Icon = item.icon;
            const iconCls = cn(
              'shrink-0 transition-colors duration-150',
              active
                ? 'text-[var(--accent-foreground)]'
                : 'text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]'
            );
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (onClose) onClose();
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full border text-[12.5px] font-medium transition-colors duration-150 active:scale-95 no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                  active
                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-white hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                )}
              >
                {Icon ? (
                  <Icon size={14} className={iconCls} aria-hidden="true" />
                ) : item.iconName ? (
                  <NavIcon name={item.iconName} size={14} className={iconCls} />
                ) : null}
                <span>{item.label}</span>
              </Link>
            );
          })}
          {extraDockContent}
        </div>
      )}
    </div>,
    document.body
  );
}

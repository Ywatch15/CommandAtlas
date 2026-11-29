'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';

/**
 * Shared topic/category filter strip used across Interview, Practice, Learning, and Category pages.
 * - Below 1024px (lg): label stacked above ONE horizontally scrollable single row (snap + right fade), < 110px tall, 44px touch pills.
 * - From 1024px up: inline label + wrapping pill rows.
 */
export default function TopicFilterBar({ label = 'Filter Topic:', items = [], className = '' }) {
  const trackRef = useRef(null);
  const activePillRef = useRef(null);
  const activeKey = items.find((item) => item.active)?.key || '';

  useEffect(() => {
    const el = activePillRef.current;
    const track = trackRef.current;
    if (!el || !track || typeof window === 'undefined') return;
    if (window.innerWidth >= 1024) return;
    const targetLeft = el.offsetLeft - track.offsetLeft - 16;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
  }, [activeKey]);

  return (
    <div
      className={`-mx-4 md:mx-0 bg-recessed border-y md:border border-border-subtle md:rounded-lg px-4 py-2.5 lg:py-3 mb-5 lg:mb-6 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-3 min-w-0 overflow-hidden ${className}`}
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-text-muted leading-none shrink-0">
        {label}
      </span>

      <div className="relative -mx-4 lg:mx-0 min-w-0 flex-1">
        <div
          ref={trackRef}
          className="flex flex-nowrap lg:flex-wrap items-center gap-2 px-4 pr-10 lg:px-0 lg:pr-0 overflow-x-auto lg:overflow-visible snap-x snap-mandatory lg:snap-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => {
            const pillCls = [
              'group snap-start shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md border px-3.5 min-h-[44px] lg:min-h-[36px] text-[13px] font-medium capitalize transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary no-underline hover:no-underline focus-visible:no-underline',
              item.active
                ? 'bg-accent-bg text-accent-primary border-accent-primary'
                : 'bg-elevated text-text-secondary border-border-subtle hover:bg-hover hover:border-border-section hover:text-text-primary',
            ].join(' ');
            const icon = item.iconSlug ? (
              <CategoryIcon slug={item.iconSlug} size={13} active={Boolean(item.active)} />
            ) : null;

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  ref={item.active ? activePillRef : null}
                  href={item.href}
                  className={pillCls}
                  aria-current={item.active ? 'page' : undefined}
                >
                  {icon}
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={item.key}
                ref={item.active ? activePillRef : null}
                type="button"
                onClick={item.onClick}
                aria-pressed={Boolean(item.active)}
                className={`${pillCls} cursor-pointer`}
              >
                {icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right scroll-hint fade below 1024px */}
        <div
          aria-hidden="true"
          className="pointer-events-none lg:hidden absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[var(--bg-recessed)] to-transparent"
        />
      </div>
    </div>
  );
}

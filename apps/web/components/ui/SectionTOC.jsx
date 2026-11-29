'use client';
import { useState, useEffect } from 'react';

/**
 * Sticky right-rail SectionTOC with IntersectionObserver scroll-spy.
 */
export default function SectionTOC({
  items = [],
  title = 'On This Page',
  onSelect = null,
  className = '',
}) {
  const [activeId, setActiveId] = useState(items[0]?.id || '');

  useEffect(() => {
    if (!items.length || typeof IntersectionObserver === 'undefined') return undefined;

    const elements = items.map((item) => document.getElementById(item.id)).filter(Boolean);

    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: [0, 1] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (!items || items.length === 0) return null;

  return (
    <nav aria-label={title} className={className}>
      <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-text-muted mb-2.5">
        {title}
      </h3>
      <ul className="flex flex-col border-l border-border-subtle list-none m-0 p-0">
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(item.id);
                  if (el) {
                    const reduce =
                      typeof window !== 'undefined' &&
                      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
                    setActiveId(item.id);
                  }
                  if (onSelect) onSelect(item);
                }}
                className={`block -ml-px border-l-2 py-1.5 pl-3 text-[12.5px] leading-snug no-underline hover:no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-r ${
                  isActive
                    ? 'border-accent-primary text-accent-primary font-medium'
                    : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-section'
                }`}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

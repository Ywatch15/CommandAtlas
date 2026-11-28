'use client';
import { useState, useEffect, useRef, useCallback, useId } from 'react';

/**
 * Accessible Tabs primitive with GPU-composited sliding accent underline
 * and roving Left/Right/Home/End keyboard navigation.
 */
export default function Tabs({
  items = [],
  value = null,
  defaultValue = null,
  onValueChange = null,
  ariaLabel = 'Tabs',
  className = '',
}) {
  const firstId = items[0]?.id ?? '';
  const [internalValue, setInternalValue] = useState(defaultValue ?? firstId);
  const activeId = value !== null ? value : internalValue;
  const baseId = useId();

  const listRef = useRef(null);
  const tabRefs = useRef(new Map());
  const [indicator, setIndicator] = useState({ x: 0, width: 0, ready: false });

  const selectTab = useCallback(
    (nextId) => {
      if (value === null) setInternalValue(nextId);
      if (onValueChange) onValueChange(nextId);
    },
    [value, onValueChange]
  );

  const measureIndicator = useCallback(() => {
    const listEl = listRef.current;
    const activeEl = tabRefs.current.get(activeId);
    if (!listEl || !activeEl) return;
    setIndicator({
      x: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeId]);

  useEffect(() => {
    measureIndicator();
    if (typeof ResizeObserver === 'undefined' || !listRef.current) return undefined;
    const ro = new ResizeObserver(measureIndicator);
    ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [measureIndicator, items]);

  const handleKeyDown = (e, currentIdx) => {
    if (!items.length) return;
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % items.length;
    else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + items.length) % items.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = items.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const target = items[nextIdx];
      selectTab(target.id);
      tabRefs.current.get(target.id)?.focus();
    }
  };

  const activeItem = items.find((item) => item.id === activeId) || items[0] || null;

  return (
    <div className={`w-full min-w-0 ${className}`.trim()}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className="relative flex items-center gap-1 border-b border-border-subtle overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, idx) => {
          const isSelected = item.id === activeId;
          const tabDomId = `${baseId}-tab-${item.id}`;
          const panelDomId = `${baseId}-panel-${item.id}`;
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) tabRefs.current.set(item.id, el);
                else tabRefs.current.delete(item.id);
              }}
              id={tabDomId}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={panelDomId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`ca-press shrink-0 whitespace-nowrap min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-[13.5px] font-medium cursor-pointer border-0 bg-transparent transition-colors duration-fast ease-ca-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-t ${
                isSelected ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {item.label}
                {item.badge !== undefined && item.badge !== null && (
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-recessed border border-border-subtle text-text-muted">
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {/* Sliding underline (transform only: translateX + scaleX against 1px unit track) */}
        {indicator.ready && indicator.width > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-px bg-gradient-accent origin-left transition-transform duration-normal ease-ca-out"
            style={{
              transform: `translateX(${indicator.x}px) scaleX(${indicator.width})`,
            }}
          />
        )}
      </div>

      {activeItem && activeItem.content !== undefined && (
        <div
          key={activeItem.id}
          id={`${baseId}-panel-${activeItem.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          tabIndex={0}
          className="ca-reveal pt-4 focus-visible:outline-none"
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}

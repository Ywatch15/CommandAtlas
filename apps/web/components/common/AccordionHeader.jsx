'use client';

/**
 * Shared responsive accordion header used by QACard (Interview & Practice).
 * - Desktop (>= 640px): single row with chevron + title left, badges/actions right.
 * - Mobile (< 640px): two lines — chevron + bold mono title on line 1 (never collapses),
 *   meta badges/actions aligned under title with 8px gap on line 2.
 */
export default function AccordionHeader({
  title,
  isOpen = false,
  onToggle = null,
  collapsible = true,
  prefix = null,
  rightContent = null,
  className = '',
}) {
  const isInteractive = collapsible && typeof onToggle === 'function';

  return (
    <div
      className={`w-full min-h-[44px] bg-elevated flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 select-none transition-colors duration-150 ${
        isInteractive ? 'hover:bg-hover' : ''
      } ${className}`}
    >
      {isInteractive ? (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0 px-4 pt-3.5 pb-1 sm:py-3.5 sm:pl-[18px] sm:pr-0 bg-transparent border-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
            className="shrink-0 text-text-muted mt-1 sm:mt-0 transition-transform duration-150"
            style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
          {prefix}
          <span className="font-mono font-bold text-[15px] leading-snug text-text-primary flex-1 min-w-0 [overflow-wrap:anywhere]">
            {title}
          </span>
        </button>
      ) : (
        <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0 px-4 pt-3.5 pb-1 sm:py-3.5 sm:pl-[18px] sm:pr-0">
          {prefix}
          <span className="font-mono font-bold text-[15px] leading-snug text-text-primary flex-1 min-w-0 [overflow-wrap:anywhere]">
            {title}
          </span>
        </div>
      )}

      {/* Line 2 on mobile (aligned under title past 14px chevron + 10px gap), right side on >= 640px */}
      {rightContent && (
        <div
          className={`flex flex-wrap items-center gap-2 shrink-0 sm:shrink-0 px-4 pb-3.5 sm:py-3.5 sm:pl-0 sm:pr-[18px] ${
            isInteractive ? 'pl-10 sm:pl-0' : ''
          }`}
        >
          {rightContent}
        </div>
      )}
    </div>
  );
}

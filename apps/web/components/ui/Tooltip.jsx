'use client';
import { useState, useId } from 'react';

const SIDE_CLASSES = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

/**
 * Accessible lightweight Tooltip (hover + keyboard focus, Esc dismissible).
 */
export default function Tooltip({ content, side = 'top', children, className = '' }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (!content) return children;

  const sideCls = SIDE_CLASSES[side] || SIDE_CLASSES.top;

  return (
    <span
      className={`relative inline-flex items-center ${className}`.trim()}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
      aria-describedby={open ? tooltipId : undefined}
    >
      {children}
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-[var(--radius-sm)] bg-recessed border border-border-section px-2.5 py-1 text-[12px] font-medium text-text-primary shadow-lg transition-all duration-fast ease-ca-out ${sideCls} ${
          open ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        {content}
      </span>
    </span>
  );
}

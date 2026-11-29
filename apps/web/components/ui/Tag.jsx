'use client';

const VARIANT_CLASSES = {
  default: 'bg-recessed text-text-secondary border-border-subtle',
  accent: 'bg-accent-bg text-accent-primary border-accent-primary/35',
  violet: 'bg-accent-soft text-accent-primary border-accent-primary/35',
  success: 'bg-success/10 text-success border-success/35',
  warn: 'bg-[var(--callout-warn-bg)] text-warning border-[var(--callout-warn-border)]',
  danger: 'bg-[var(--callout-danger-bg)] text-danger border-[var(--callout-danger-border)]',
};

/**
 * Semantic / filterable Tag primitive with optional dismiss action.
 */
export default function Tag({
  children,
  variant = 'default',
  mono = false,
  onRemove = null,
  className = '',
  ...props
}) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.default;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-0.5 text-[12px] font-medium leading-snug ${
        mono ? 'font-mono' : 'font-sans'
      } ${variantCls} ${className}`.trim()}
      {...props}
    >
      <span className="truncate max-w-[200px]">{children}</span>
      {typeof onRemove === 'function' && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${typeof children === 'string' ? children : 'tag'}`}
          className="ca-press inline-flex items-center justify-center w-4 h-4 rounded-sm text-current/80 hover:text-text-primary hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </span>
  );
}

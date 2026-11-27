'use client';

/**
 * Semantic Callout primitive supporting warn, danger, and info variants.
 * Color is always paired with an inline SVG icon and label/title (WCAG AA).
 */
const VARIANT_CONFIG = {
  warn: {
    bg: 'bg-[var(--callout-warn-bg)]',
    border: 'border-[var(--callout-warn-border)]',
    accentBar: 'border-l-[3px] border-l-warning',
    iconColor: 'text-warning',
    defaultTitle: 'Caution',
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  danger: {
    bg: 'bg-[var(--callout-danger-bg)]',
    border: 'border-[var(--callout-danger-border)]',
    accentBar: 'border-l-[3px] border-l-danger',
    iconColor: 'text-danger',
    defaultTitle: 'Security & Risk Warning',
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
  info: {
    bg: 'bg-[var(--callout-info-bg)]',
    border: 'border-[var(--callout-info-border)]',
    accentBar: 'border-l-[3px] border-l-accent-primary',
    iconColor: 'text-accent-primary',
    defaultTitle: 'Best Practices',
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  },
};

export default function Callout({ variant = 'info', title, children, className = '' }) {
  const key = variant === 'warning' ? 'warn' : variant;
  const cfg = VARIANT_CONFIG[key] || VARIANT_CONFIG.info;

  return (
    <div
      className={`rounded-lg border px-4 py-3.5 ${cfg.bg} ${cfg.border} ${cfg.accentBar} ${className}`}
      role="note"
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`shrink-0 ${cfg.iconColor}`}>{cfg.icon}</span>
        <span className={`text-[13px] font-medium ${cfg.iconColor}`}>
          {title || cfg.defaultTitle}
        </span>
      </div>
      <div className="text-[14px] leading-relaxed text-text-primary">{children}</div>
    </div>
  );
}

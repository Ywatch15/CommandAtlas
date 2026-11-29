'use client';

/**
 * Shared Badge primitive for OS, shell, difficulty, and count pills.
 */
const VARIANT_CLASSES = {
  default: 'bg-elevated text-text-secondary border-border-subtle',
  accent: 'bg-accent-bg text-accent-primary border-accent-primary/30',
  beginner: 'bg-success/10 text-success border-success/30',
  intermediate:
    'bg-[var(--tag-diff-bg)] text-[var(--tag-diff-med)] border-[var(--callout-warn-border)]',
  advanced: 'bg-danger/10 text-danger border-danger/30',
  os: 'bg-elevated text-text-muted border-border-subtle uppercase tracking-wider',
  shell: 'bg-recessed text-text-muted border-border-subtle font-mono',
};

export default function Badge({ children, variant = 'default', className = '' }) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.default;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11.5px] font-medium border leading-tight ${variantCls} ${className}`}
    >
      {children}
    </span>
  );
}

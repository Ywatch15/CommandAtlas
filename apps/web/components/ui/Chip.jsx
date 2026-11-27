'use client';
import Link from 'next/link';

/**
 * Shared interactive/static Chip primitive (links, related commands, filters).
 * Meets 44px touch target height when interactive on mobile.
 */
export default function Chip({
  children,
  href = null,
  onClick = null,
  active = false,
  mono = false,
  className = '',
  ...props
}) {
  const baseCls = [
    'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px] font-medium transition-colors duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
    mono ? 'font-mono' : 'font-sans',
    active
      ? 'bg-accent-bg text-accent-primary border-accent-primary/60'
      : 'bg-elevated text-text-secondary border-border-subtle hover:bg-hover hover:border-border-section hover:text-text-primary',
    href || onClick ? 'cursor-pointer min-h-[36px] sm:min-h-[32px] ca-touch-target' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (href) {
    return (
      <Link href={href} className={`no-underline hover:no-underline ${baseCls}`} {...props}>
        {children}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseCls} {...props}>
        {children}
      </button>
    );
  }

  return (
    <span className={baseCls} {...props}>
      {children}
    </span>
  );
}

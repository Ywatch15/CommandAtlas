'use client';
import Link from 'next/link';

/**
 * Shared Card primitive: 1px border + inset top highlight (--surface-hi)
 * with optional accent-gradient border reveal on hover (150ms).
 */
export default function Card({
  as = 'div',
  href = null,
  interactive = false,
  className = '',
  children,
  onMouseMove,
  ...props
}) {
  const classes = ['ca-card', interactive || href ? 'ca-card-interactive' : '', className]
    .filter(Boolean)
    .join(' ');

  const handleMouseMove = (e) => {
    if (interactive || href) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--spotlight-x', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`);
    }
    if (onMouseMove) onMouseMove(e);
  };

  if (href) {
    return (
      <Link
        href={href}
        className={`no-underline hover:no-underline focus-visible:no-underline ${classes}`}
        onMouseMove={handleMouseMove}
        {...props}
      >
        {children}
      </Link>
    );
  }

  const Tag = as;
  return (
    <Tag className={classes} onMouseMove={handleMouseMove} {...props}>
      {children}
    </Tag>
  );
}

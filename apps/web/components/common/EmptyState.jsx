import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';

/**
 * Standardized Empty & Error State Component using shared Card primitive.
 */
export default function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  href,
  secondaryActionLabel,
  secondaryHref,
  onSecondaryAction,
  variant = 'default',
  code = null,
  headingLevel = 2,
}) {
  const isError = variant === 'error';
  const HeadingTag = headingLevel === 1 ? 'h1' : headingLevel === 3 ? 'h3' : 'h2';
  const btnPrimaryCls =
    'inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-accent-primary no-underline hover:no-underline cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary';
  const btnSecondaryCls =
    'inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-text-secondary hover:text-text-primary no-underline hover:no-underline cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary';

  return (
    <Card
      className={`p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-2.5 my-4 ${
        isError ? 'border-[var(--callout-danger-border)]' : ''
      }`}
    >
      {code && (
        <span className="font-mono text-[12px] font-semibold px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-accent-primary">
          {code}
        </span>
      )}
      {isError && !code && (
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--callout-danger-bg)] border border-[var(--callout-danger-border)] text-danger text-[14px] font-semibold"
        >
          !
        </span>
      )}
      {title && (
        <HeadingTag className="text-[15px] font-medium text-text-primary m-0">{title}</HeadingTag>
      )}
      {message && (
        <p className="text-[13.5px] text-text-secondary leading-relaxed max-w-[460px] break-words m-0">
          {message}
        </p>
      )}
      {((actionLabel && (href || onAction)) ||
        (secondaryActionLabel && (secondaryHref || onSecondaryAction))) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel &&
            (href ? (
              <Link href={href} className={btnPrimaryCls}>
                {actionLabel} &rarr;
              </Link>
            ) : onAction ? (
              <button type="button" onClick={onAction} className={btnPrimaryCls}>
                {actionLabel}
              </button>
            ) : null)}
          {secondaryActionLabel &&
            (secondaryHref ? (
              <Link href={secondaryHref} className={btnSecondaryCls}>
                {secondaryActionLabel}
              </Link>
            ) : onSecondaryAction ? (
              <button type="button" onClick={onSecondaryAction} className={btnSecondaryCls}>
                {secondaryActionLabel}
              </button>
            ) : null)}
        </div>
      )}
    </Card>
  );
}

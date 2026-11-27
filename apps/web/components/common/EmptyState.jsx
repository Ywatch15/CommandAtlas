import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';

/**
 * Standardized Empty State Component using shared Card primitive.
 */
export default function EmptyState({ title, message, actionLabel, onAction, href }) {
  return (
    <Card className="p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-2.5 my-4">
      {title && <h3 className="text-[15px] font-medium text-text-primary">{title}</h3>}
      {message && (
        <p className="text-[13.5px] text-text-secondary leading-relaxed max-w-[460px] break-words">
          {message}
        </p>
      )}
      {actionLabel && (href || onAction) && (
        <div className="mt-2">
          {href ? (
            <Link
              href={href}
              className="inline-flex items-center min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-accent-primary no-underline hover:no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              {actionLabel} &rarr;
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-text-primary hover:text-accent-primary cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

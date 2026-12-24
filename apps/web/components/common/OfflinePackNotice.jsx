'use client';

/**
 * Styled offline card for topics/packs that are not yet installed in IndexedDB.
 */
export default function OfflinePackNotice({
  topicName = 'this topic',
  progress = null,
  installing = false,
  onInstall = null,
  disabled = false,
  className = '',
}) {
  const clampedProgress =
    typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-[var(--radius-md)] border border-[var(--callout-warn-border)] bg-[var(--callout-warn-bg)] p-4 flex flex-col gap-3 ${className}`.trim()}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-warning m-0">
            Offline pack
          </p>
          <p className="text-[14px] font-medium text-text-primary mt-0.5 mb-0">
            Install {topicName} to read offline
          </p>
          <p className="text-[12.5px] text-text-secondary mt-0.5 mb-0">
            Save this pack locally so commands and examples stay available without a connection.
          </p>
        </div>
        {typeof onInstall === 'function' && (
          <button
            type="button"
            disabled={disabled || installing}
            onClick={onInstall}
            className="shrink-0 inline-flex items-center justify-center rounded-[var(--radius-md)] bg-accent-primary text-[var(--accent-foreground)] font-semibold text-[13px] px-3.5 py-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            {installing ? 'Installing...' : 'Install pack'}
          </button>
        )}
      </div>

      {installing && clampedProgress !== null && (
        <div className="flex flex-col gap-1">
          <div className="h-1.5 w-full rounded-full bg-recessed overflow-hidden">
            <div
              className="ca-progress-fill h-full w-full bg-accent-primary"
              style={{ transform: `scaleX(${clampedProgress / 100})` }}
            />
          </div>
          <span className="font-mono text-[11px] text-text-muted">
            {Math.round(clampedProgress)}% downloaded
          </span>
        </div>
      )}
    </div>
  );
}

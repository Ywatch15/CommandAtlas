'use client';

/**
 * Animated progress bar using GPU-composited transform: scaleX(...) (never width).
 */
export default function PathProgressBar({ completedCount, totalCount }) {
  const pct = totalCount > 0 ? Math.max(0, Math.min(1, completedCount / totalCount)) : 0;
  const percent = Math.round(pct * 100);

  return (
    <div className="mb-6">
      <div className="flex justify-between text-[13px] text-text-muted mb-1.5">
        <span>
          Progress: {completedCount} of {totalCount} steps completed
        </span>
        <span className="font-mono text-text-secondary">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Learning path progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 bg-elevated border border-border-subtle rounded-full overflow-hidden"
      >
        <div
          className="ca-progress-fill h-full w-full bg-accent-primary"
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
    </div>
  );
}

'use client';

/**
 * Shared SortFilterBar component for /interview-prep and /practice.
 * Styled with Tailwind CSS utilities mapped to stepped-dark tokens.
 */
const CHEVRON_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%239BA7B4' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`;

export default function SortFilterBar({
  sortBy,
  onSortChange,
  selectedDifficulties = new Set(),
  onToggleDifficulty,
  onExpandAll = null,
  onCollapseAll = null,
  className = '',
}) {
  const difficulties = ['beginner', 'intermediate', 'advanced'];

  return (
    <div
      className={`sort-filter-bar flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 bg-elevated border border-border-subtle rounded-lg mb-6 shadow-[inset_0_1px_0_var(--surface-hi)] ${className}`}
    >
      <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label
            htmlFor="sort-select"
            className="text-[13px] font-medium text-text-muted whitespace-nowrap"
          >
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[36px] bg-recessed text-text-primary border border-border-subtle hover:border-border-section focus-visible:border-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/40 rounded-md pl-3 pr-8 py-1.5 text-[13px] font-medium cursor-pointer appearance-none transition-colors duration-150"
            style={{
              backgroundImage: CHEVRON_BG,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 10px center',
            }}
            aria-label="Sort options"
          >
            <option value="topic">Topic (Grouped)</option>
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="diff-asc">Difficulty (Beginner → Advanced)</option>
            <option value="diff-desc">Difficulty (Advanced → Beginner)</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          <span className="text-[13px] font-medium text-text-muted whitespace-nowrap">
            Difficulty:
          </span>
          <div className="inline-flex w-full sm:w-auto rounded-md border border-border-subtle overflow-hidden">
            {difficulties.map((diff) => {
              const isActive = selectedDifficulties.has(diff);
              return (
                <button
                  key={diff}
                  type="button"
                  className={`diff-chip flex-1 sm:flex-initial px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-[12.5px] font-medium border-0 border-r border-border-subtle last:border-r-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary ${
                    isActive
                      ? 'active bg-hover text-accent-primary'
                      : 'bg-surface text-text-muted hover:bg-hover hover:text-text-primary'
                  }`}
                  onClick={() => onToggleDifficulty(diff)}
                  aria-pressed={isActive}
                >
                  {diff.charAt(0).toUpperCase() + diff.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {onExpandAll && onCollapseAll && (
        <div className="flex items-center justify-end gap-2 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-border-subtle sm:border-t-0 sm:ml-auto">
          <button
            type="button"
            className="px-3 py-1.5 min-h-[44px] sm:min-h-[36px] bg-recessed border border-border-subtle rounded-md text-text-primary hover:bg-hover hover:border-border-section hover:text-accent-primary text-[12.5px] font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/40"
            onClick={onExpandAll}
          >
            Expand All
          </button>
          <button
            type="button"
            className="px-3 py-1.5 min-h-[44px] sm:min-h-[36px] bg-recessed border border-border-subtle rounded-md text-text-primary hover:bg-hover hover:border-border-section hover:text-accent-primary text-[12.5px] font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/40"
            onClick={onCollapseAll}
          >
            Collapse All
          </button>
        </div>
      )}
    </div>
  );
}

'use client';

/**
 * Shared SortFilterBar component for /interview-prep and /practice.
 * UI_DESIGN_SYSTEM.md §10, §12:
 * - Aligned dropdown matching Compare's selects
 * - FacetSidebar chip pattern for difficulty filters
 * - Expand/Collapse as accent text links
 * - Minimum 44px touch targets on mobile
 * - Below 640px stacks vertically
 */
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
    <div className={`sort-filter-bar ${className}`}>
      <div className="filter-sort-controls">
        <div className="sort-control">
          <label htmlFor="sort-select" className="sort-label">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="sort-select"
            aria-label="Sort options"
          >
            <option value="topic">Topic (Grouped)</option>
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="diff-asc">Difficulty (Beginner → Advanced)</option>
            <option value="diff-desc">Difficulty (Advanced → Beginner)</option>
          </select>
        </div>

        <div className="diff-filter-group">
          <span className="sort-label">Difficulty:</span>
          <div className="difficulty-chips">
            {difficulties.map((diff) => {
              const isActive = selectedDifficulties.has(diff);
              return (
                <button
                  key={diff}
                  type="button"
                  className={`diff-chip ${isActive ? 'active' : ''}`}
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
        <div className="global-expand-controls">
          <button type="button" className="action-link-btn" onClick={onExpandAll}>
            Expand All
          </button>
          <button type="button" className="action-link-btn" onClick={onCollapseAll}>
            Collapse All
          </button>
        </div>
      )}

      <style jsx>{`
        .sort-filter-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 16px 24px;
          padding: 14px 18px;
          background: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          margin-bottom: 24px;
        }

        .filter-sort-controls {
          display: flex;
          align-items: center;
          gap: 16px 24px;
          flex-wrap: wrap;
        }

        .sort-control {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .sort-label {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-muted);
          white-space: nowrap;
        }

        /* Aligned dropdown matching Compare's selects */
        .sort-select {
          background-color: var(--bg-surface);
          color: var(--text-primary);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 6px 32px 6px 12px;
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 500;
          min-height: 36px;
          cursor: pointer;
          outline: none;
          appearance: none;
          -webkit-appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%239BA7B4' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 10px center;
          transition: border-color 0.15s ease;
        }

        .sort-select:hover {
          border-color: var(--border-section);
        }

        .sort-select:focus-visible {
          border-color: var(--accent-primary);
          outline: 2px solid var(--accent-primary);
          outline-offset: -1px;
        }

        .diff-filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* Segmented Difficulty Control */
        .difficulty-chips {
          display: inline-flex;
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          overflow: hidden;
        }

        .diff-chip {
          appearance: none;
          -webkit-appearance: none;
          padding: 6px 12px;
          background: var(--bg-surface);
          color: var(--text-muted);
          border: 0;
          border-right: 1px solid var(--border-subtle);
          font-family: var(--font-sans);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }

        .diff-chip:last-child {
          border-right: 0;
        }

        .diff-chip:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }

        .diff-chip.active,
        .diff-chip[aria-pressed='true'] {
          background: var(--bg-hover);
          color: var(--accent-primary);
        }

        .diff-chip:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: -2px;
        }

        /* Expand / Collapse stepped-dark pill buttons */
        .global-expand-controls {
          display: flex;
          align-items: center;
          margin-left: auto;
        }

        .action-link-btn {
          appearance: none;
          -webkit-appearance: none;
          padding: 6px 12px;
          background: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          color: var(--text-primary);
          margin-left: 8px;
          font-family: var(--font-sans);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition:
            background-color 0.15s ease,
            border-color 0.15s ease,
            color 0.15s ease;
        }

        .action-link-btn:first-child {
          margin-left: 0;
        }

        .action-link-btn:hover {
          background: var(--bg-hover);
          border-color: var(--border-section);
          color: var(--accent-primary);
        }

        .action-link-btn:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 1px;
        }

        /* Below 640px: stack vertically with 44px touch targets */
        @media (max-width: 640px) {
          .sort-filter-bar {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }

          .filter-sort-controls {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
            width: 100%;
          }

          .sort-control {
            justify-content: space-between;
          }

          .sort-select {
            flex: 1;
            min-height: 44px;
          }

          .diff-filter-group {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .difficulty-chips {
            width: 100%;
            display: grid;
            grid-template-columns: repeat(3, 1fr);
          }

          .diff-chip {
            width: 100%;
            min-height: 44px;
          }

          .global-expand-controls {
            margin-left: 0;
            justify-content: flex-end;
            border-top: 1px solid var(--border-subtle);
            padding-top: 10px;
            width: 100%;
          }

          .action-link-btn {
            min-height: 44px;
          }
        }
      `}</style>
    </div>
  );
}

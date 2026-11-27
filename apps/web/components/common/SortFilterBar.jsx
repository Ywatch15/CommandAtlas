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
          <span className="divider">|</span>
          <button type="button" className="action-link-btn" onClick={onCollapseAll}>
            Collapse All
          </button>
        </div>
      )}

      <style jsx>{`
        .sort-filter-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 12px 16px;
          margin-bottom: 24px;
          gap: var(--space-component, 16px);
          flex-wrap: wrap;
        }

        .filter-sort-controls {
          display: flex;
          align-items: center;
          gap: var(--space-component, 16px);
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
          background-color: var(--bg-recessed);
          color: var(--text-primary);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 8px 32px 8px 12px;
          font-size: 13px;
          font-weight: 500;
          min-height: 44px;
          cursor: pointer;
          outline: none;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%239AA1AC' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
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
          align-items: center;
          gap: 4px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 3px;
        }

        .diff-chip {
          appearance: none;
          -webkit-appearance: none;
          background-color: transparent;
          color: var(--text-secondary);
          border: 1px solid transparent;
          border-radius: 4px;
          padding: 6px 12px;
          font-family: var(--font-sans);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          min-height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }

        .diff-chip:hover {
          color: var(--text-primary);
          background-color: var(--bg-hover);
        }

        .diff-chip.active {
          background-color: var(--accent-bg);
          color: var(--accent-primary);
          border-color: var(--accent-primary);
          font-weight: 500;
        }

        .diff-chip:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: -1px;
        }

        /* Expand / Collapse stepped-dark controls */
        .global-expand-controls {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-left: auto;
        }

        .divider {
          color: var(--border-section);
          user-select: none;
          font-size: 12px;
        }

        .action-link-btn {
          appearance: none;
          -webkit-appearance: none;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          padding: 6px 12px;
          min-height: 36px;
          display: inline-flex;
          align-items: center;
          transition: all 0.15s ease;
        }

        .action-link-btn:hover {
          background-color: var(--bg-hover);
          color: var(--accent-primary);
          border-color: var(--border-section);
        }

        .action-link-btn:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 1px;
        }

        /* Below 640px: stack vertically */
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
            gap: 6px;
          }

          .diff-chip {
            width: 100%;
          }

          .global-expand-controls {
            margin-left: 0;
            justify-content: flex-end;
            border-top: 1px solid var(--border-subtle);
            padding-top: 8px;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

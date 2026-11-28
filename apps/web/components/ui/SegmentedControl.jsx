'use client';

/**
 * SegmentedControl primitive supporting single or multi-select modes with
 * 44px touch targets on mobile and shared stepped-dark surfaces.
 */
export default function SegmentedControl({
  options = [],
  value = null,
  selectedValues = null,
  multiple = false,
  onChange,
  ariaLabel = 'Segmented options',
  className = '',
}) {
  const isItemActive = (optValue) => {
    if (multiple && selectedValues instanceof Set) return selectedValues.has(optValue);
    if (multiple && Array.isArray(selectedValues)) return selectedValues.includes(optValue);
    return value === optValue;
  };

  return (
    <div
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={ariaLabel}
      className={`inline-flex rounded-[var(--radius-sm)] border border-border-subtle bg-recessed p-0.5 gap-0.5 ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = isItemActive(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            role={multiple ? undefined : 'radio'}
            aria-checked={multiple ? undefined : active}
            aria-pressed={multiple ? active : undefined}
            disabled={Boolean(opt.disabled)}
            onClick={() => onChange && onChange(opt.value)}
            className={`ca-press flex-1 sm:flex-initial min-h-[40px] sm:min-h-[32px] px-3 py-1 rounded-[4px] text-[12.5px] font-medium whitespace-nowrap cursor-pointer border transition-colors duration-fast ease-ca-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary disabled:opacity-45 disabled:cursor-not-allowed ${
              active
                ? 'bg-elevated text-accent-primary border-border-section shadow-[inset_0_1px_0_var(--surface-hi)]'
                : 'bg-transparent text-text-muted border-transparent hover:text-text-primary hover:bg-hover/60'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

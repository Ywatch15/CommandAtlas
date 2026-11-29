'use client';
import { useId } from 'react';

/**
 * Circular SVG ProgressRing with gradient accent stroke.
 */
export default function ProgressRing({
  value = 0,
  max = 100,
  size = 44,
  strokeWidth = 4,
  label = null,
  className = '',
}) {
  const gradId = useId();
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.max(0, Math.min(value, safeMax));
  const pct = clamped / safeMax;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-primary)" />
              <stop offset="100%" stopColor="var(--accent-primary)" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-150 ease-out"
          />
        </svg>
        <span className="absolute text-[10.5px] font-mono font-medium text-text-primary">
          {Math.round(pct * 100)}%
        </span>
      </div>
      {label !== null && (
        <span className="text-[12.5px] font-medium text-text-secondary whitespace-nowrap">
          {label}
        </span>
      )}
    </div>
  );
}

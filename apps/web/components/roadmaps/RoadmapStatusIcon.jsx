'use client';

export default function RoadmapStatusIcon({
  status,
  isNext = false,
  done = 0,
  total = 0,
  size = 28,
}) {
  if (status === 'done') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
        <circle cx="14" cy="14" r="11" fill="var(--accent-primary)" />
        <path
          d="M9.5 14.5l3 3 6-6.5"
          fill="none"
          stroke="var(--bg-recessed)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (status === 'progress') {
    const r = 10;
    const c = 2 * Math.PI * r;
    const frac = total > 0 ? Math.min(1, done / total) : 0;
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
        <circle
          cx="14"
          cy="14"
          r={r}
          fill="none"
          stroke="var(--border-section)"
          strokeWidth="2.5"
        />
        <circle
          cx="14"
          cy="14"
          r={r}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={`${(c * frac).toFixed(1)} ${c.toFixed(1)}`}
          transform="rotate(-90 14 14)"
        />
      </svg>
    );
  }
  if (isNext) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
        <circle
          cx="14"
          cy="14"
          r="10"
          fill="var(--accent-soft, rgba(163,230,53,0.14))"
          stroke="var(--accent-primary)"
          strokeWidth="2.5"
        />
        <circle cx="14" cy="14" r="3.5" fill="var(--accent-primary)" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
      <circle
        cx="14"
        cy="14"
        r="10"
        fill="none"
        stroke="var(--border-section)"
        strokeWidth="2"
        strokeDasharray="3 3"
      />
    </svg>
  );
}

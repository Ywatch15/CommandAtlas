'use client';
import { useState, useEffect } from 'react';

/**
 * Delays showing skeleton UI until loading exceeds delayMs (default 150ms)
 * so fast IndexedDB hits never flash loading states.
 */
export function useDelayedSkeleton(isLoading, delayMs = 150) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [isLoading, delayMs]);

  return visible;
}

export function Skeleton({ className = '', style = {} }) {
  return <div aria-hidden="true" className={`ca-shimmer ${className}`.trim()} style={style} />;
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div aria-hidden="true" className={`flex flex-col gap-2 ${className}`.trim()}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className="h-3.5"
          style={{ width: idx === lines - 1 ? '68%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div aria-hidden="true" className={`ca-card p-4 flex flex-col gap-3 ${className}`.trim()}>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-4 w-16" />
      </div>
      <SkeletonText lines={2} />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-14" />
      </div>
    </div>
  );
}

export default Skeleton;

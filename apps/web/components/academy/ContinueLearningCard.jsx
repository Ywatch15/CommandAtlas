'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import { getLastAcademyActivity } from '@/lib/academy/store.js';

export function ContinueLearningCard({ streak = 0 }) {
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    getLastAcademyActivity().then(setActivity);
  }, []);

  const href = activity?.courseSlug
    ? `/academy/courses/${activity.courseSlug}/${activity.lessonSlug || ''}`
    : '/academy';

  return (
    <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-wider text-accent-primary font-semibold">
          {activity ? 'Continue learning' : 'Academy'}
          {streak > 0 ? ` · ${streak}d streak` : ''}
        </p>
        <p className="text-sm font-medium text-text-primary">
          {activity ? activity.courseSlug : 'Explore structured tracks, sheets & quizzes'}
        </p>
      </div>
      <Link
        href={href}
        className="ca-btn-primary px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-medium no-underline"
      >
        {activity ? 'Resume →' : 'Open Academy →'}
      </Link>
    </Card>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import { getLastRoadmapActivity, ROADMAP_PROGRESS_EVENT } from '@/lib/db/roadmaps.js';

export default function ContinueRoadmapCard() {
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      getLastRoadmapActivity().then((a) => {
        if (active) setActivity(a);
      });
    };
    load();
    window.addEventListener(ROADMAP_PROGRESS_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(ROADMAP_PROGRESS_EVENT, load);
    };
  }, []);

  const href = activity?.slug ? `/roadmaps/${activity.slug}` : '/roadmaps';

  return (
    <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-[11px] font-mono uppercase tracking-wider text-accent-primary font-semibold m-0">
          {activity ? 'Continue your roadmap' : 'Career roadmaps'}
        </p>
        <p className="text-sm font-medium text-text-primary m-0">
          {activity
            ? `Resume ${activity.slug.replace(/-/g, ' ')}`
            : 'Follow Backend, DevOps, or Linux Administrator paths offline'}
        </p>
      </div>
      <Link
        href={href}
        className="ca-btn-primary px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-medium no-underline"
      >
        {activity ? 'Continue →' : 'Explore roadmaps →'}
      </Link>
    </Card>
  );
}

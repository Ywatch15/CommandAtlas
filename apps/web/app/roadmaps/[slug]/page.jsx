import { notFound } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import RoadmapDetailClient from '@/components/roadmaps/RoadmapDetailClient.jsx';
import { loadAllPublishedRoadmaps, loadRoadmapBySlug } from '@/lib/roadmaps/data.js';

export function generateStaticParams() {
  return loadAllPublishedRoadmaps().map((rm) => ({ slug: rm.slug }));
}

export function generateMetadata({ params }) {
  const rm = loadRoadmapBySlug(params.slug);
  if (!rm) return { title: 'Roadmap | CommandAtlas' };
  return {
    title: `${rm.title} Roadmap | CommandAtlas`,
    description: rm.summary,
  };
}

export default function RoadmapDetailPage({ params }) {
  const roadmap = loadRoadmapBySlug(params.slug);
  if (!roadmap || roadmap.comingSoon) notFound();

  return (
    <AppShell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 pb-12">
        <RoadmapDetailClient roadmap={roadmap} />
      </div>
    </AppShell>
  );
}

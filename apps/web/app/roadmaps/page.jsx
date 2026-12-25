import AppShell from '@/components/layout/AppShell.jsx';
import RoadmapsPickerClient from '@/components/roadmaps/RoadmapsPickerClient.jsx';
import { loadAllPublishedRoadmaps, loadRoadmapsIndex } from '@/lib/roadmaps/data.js';

export const metadata = {
  title: 'Career Roadmaps | CommandAtlas',
  description:
    'Pick a career goal and follow an ordered path through commands, tasks, errors, and workflows offline.',
};

export default function RoadmapsPage() {
  const index = loadRoadmapsIndex();
  const published = loadAllPublishedRoadmaps();

  return (
    <AppShell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 pb-12">
        <RoadmapsPickerClient roadmapsIndex={index} publishedRoadmaps={published} />
      </div>
    </AppShell>
  );
}

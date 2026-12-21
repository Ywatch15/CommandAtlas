import { notFound } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import { getAllVisualScenarios, getVisualScenarioById } from '@/lib/content/visuals.js';
import VisualizePlayer from '@/components/visualize/VisualizePlayer.jsx';

export async function generateStaticParams() {
  return getAllVisualScenarios().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }) {
  const scenario = getVisualScenarioById(params.id);
  if (!scenario) return { title: 'Visualizer Not Found | CommandAtlas' };
  return {
    title: `${scenario.title} | CommandAtlas Visualizers`,
    description: scenario.summary,
  };
}

export default function VisualizeDetailPage({ params }) {
  const scenario = getVisualScenarioById(params.id);
  if (!scenario) notFound();

  return (
    <AppShell>
      <div className="w-full max-w-[960px] mx-auto pb-10">
        <VisualizePlayer scenario={scenario} />
      </div>
    </AppShell>
  );
}

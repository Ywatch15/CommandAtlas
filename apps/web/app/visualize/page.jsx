import AppShell from '@/components/layout/AppShell.jsx';
import { getAllVisualScenarios } from '@/lib/content/visuals.js';
import VisualizeIndexClient from './VisualizeIndexClient.jsx';

export const metadata = {
  title: 'Interactive Visualizers | CommandAtlas',
  description: 'Deterministic 3D and SVG command visualizers.',
};

export default function VisualizePage() {
  const scenarios = getAllVisualScenarios();
  return (
    <AppShell>
      <div className="w-full max-w-[1120px] mx-auto pb-10">
        <VisualizeIndexClient scenarios={scenarios} />
      </div>
    </AppShell>
  );
}

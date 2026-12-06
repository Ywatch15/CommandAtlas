import { ALL_VISUALIZERS } from '@/data/visualizers';
import { VisualizerGallery } from '@/components/visualizers/VisualizerGallery';

export const metadata = {
  title: 'DevOps & CLI Visualizers | Interactive Workflow Library',
  description:
    'Explore 40 interactive decision trees, pipeline strips, network topologies, state safety maps, and bit calculators for Linux, SSH, Git, Docker, Kubernetes, and DevOps.',
};

export default function VisualizersPage() {
  return <VisualizerGallery visualizers={ALL_VISUALIZERS} />;
}

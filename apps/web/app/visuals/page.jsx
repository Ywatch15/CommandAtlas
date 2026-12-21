import TopNav from '@/components/layout/TopNav.jsx';
import VisualsClient from './VisualsClient.jsx';

export const metadata = {
  title: '3D Git Visuals | CommandAtlas',
  description:
    'Interactive 3D Git DAG visualizations for 33 Git commands with step-by-step animations and dark/light mode.',
};

export default function VisualsPage() {
  return (
    <>
      <TopNav />
      <VisualsClient />
    </>
  );
}

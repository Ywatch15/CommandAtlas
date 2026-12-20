import AppShell from '@/components/layout/AppShell.jsx';
import GitCommitGraph from '@/sandboxes/GitCommitGraph.jsx';

export const metadata = {
  title: 'SVG Git Commit Graph | CommandAtlas Sandboxes',
  description: 'Interactive Git DAG simulator for branches, merges, and rebases.',
};

export default function GitGraphPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <GitCommitGraph />
      </div>
    </AppShell>
  );
}

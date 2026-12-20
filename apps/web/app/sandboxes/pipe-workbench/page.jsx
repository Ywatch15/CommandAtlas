import AppShell from '@/components/layout/AppShell.jsx';
import LivePipeWorkbench from '@/sandboxes/LivePipeWorkbench.jsx';

export const metadata = {
  title: 'Live Pipe Workbench | CommandAtlas Sandboxes',
  description: 'Interactive SVG Unix pipeline workbench for grep, awk, and sort transforms.',
};

export default function PipeWorkbenchPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <LivePipeWorkbench />
      </div>
    </AppShell>
  );
}

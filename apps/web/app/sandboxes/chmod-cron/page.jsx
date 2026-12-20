import AppShell from '@/components/layout/AppShell.jsx';
import ChmodCronBuilder from '@/sandboxes/ChmodCronBuilder.jsx';

export const metadata = {
  title: 'chmod / cron Builder | CommandAtlas Sandboxes',
  description: 'Interactive Unix permission matrix and 24-hour cron schedule SVG builder.',
};

export default function ChmodCronPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <ChmodCronBuilder />
      </div>
    </AppShell>
  );
}

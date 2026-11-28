import AppShell from '@/components/layout/AppShell.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { getAllCategories } from '@/lib/content.js';

export const metadata = {
  title: 'Zero-Result Query Insights — CommandAtlas Maintainers',
  robots: { index: false, follow: false },
};

export default async function ZeroResultsAnalyticsPage() {
  const staticAllCategories = await getAllCategories();
  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[800px] mx-auto pb-8">
        <h1 className="font-display text-[26px] font-medium text-text-primary mb-1.5 tracking-tight">
          Zero-Result Search Insights
        </h1>
        <p className="text-[14px] text-text-secondary mb-6">
          Privacy-preserving log of terms users searched for that produced 0 command hits. Used by
          maintainers to prioritize new content additions.
        </p>

        <EmptyState
          title="No zero-result search queries recorded"
          message="No unmatched queries have been logged in the current release window."
          actionLabel="Open Search"
          href="/search"
        />
      </div>
    </AppShell>
  );
}

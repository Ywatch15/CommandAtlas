'use client';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';

export default function WorkflowsIndexClient({ staticWorkflows, staticAllCategories }) {
  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const workflows = staticWorkflows || [];

  // Group by category
  const grouped = {};
  for (const wf of workflows) {
    const cat = wf.frontmatter?.category || 'general';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(wf);
  }

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1040px] mx-auto pb-8">
        <header className="mb-8">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Multi-Step Runbooks
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Command Workflows
          </h1>
          <p className="text-[14px] text-text-secondary max-w-[68ch] m-0">
            Step-by-step guides combining terminal tools into real-world DevOps and system
            workflows.
          </p>
        </header>

        {Object.keys(grouped).length === 0 ? (
          <EmptyState
            title="No Workflows Available"
            message="No workflow guides were found in your local corpus. Install topic packs or browse command categories."
            actionLabel="Browse Categories"
            href="/categories"
          />
        ) : (
          Object.entries(grouped).map(([category, list]) => (
            <section key={category} className="mb-9">
              <h2 className="font-display text-[18px] font-medium text-text-primary capitalize mb-4 pb-2 border-b border-border-subtle">
                {category}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((wf) => (
                  <Card
                    key={wf.slug}
                    as={Link}
                    href={`/workflow/${wf.slug}`}
                    interactive
                    className="p-4 flex flex-col justify-between gap-3 no-underline"
                  >
                    <div>
                      <h3 className="text-[15px] font-semibold text-text-primary mb-1.5">
                        {wf.frontmatter?.title || wf.slug}
                      </h3>
                      {wf.frontmatter?.estimatedTime && (
                        <Badge>Est. {wf.frontmatter.estimatedTime}</Badge>
                      )}
                    </div>
                    <span className="text-[12.5px] font-mono text-accent-primary font-medium">
                      {wf.frontmatter?.steps?.length || 0} steps &rarr;
                    </span>
                  </Card>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}

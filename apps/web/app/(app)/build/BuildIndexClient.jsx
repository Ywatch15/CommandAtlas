'use client';

import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';

export default function BuildIndexClient({ staticBuilders = [] }) {
  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <header className="mb-8">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Interactive · Deterministic · Offline
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Command Builder
          </h1>
          <p className="text-[14px] text-text-secondary max-w-[68ch] m-0">
            Assemble multi-flag CLI commands with automatic shell quoting, dependency resolution,
            and live token explanations.
          </p>
        </header>

        {staticBuilders.length === 0 ? (
          <EmptyState
            title="No Builders Available"
            message="No command builders were found in your local corpus."
            actionLabel="Browse Categories"
            href="/categories"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {staticBuilders.map((b) => {
              const slug = b.command || b.slug;
              return (
                <Card
                  key={slug}
                  as={Link}
                  href={`/build/${slug}`}
                  interactive
                  className="p-4 flex flex-col justify-between gap-3 no-underline hover:no-underline"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <code className="font-mono text-[16px] font-semibold text-accent-primary">
                        {b.base || slug}
                      </code>
                      {b.category && <Badge variant="neutral">{b.category}</Badge>}
                    </div>
                    <p className="text-[12.5px] font-mono text-text-muted m-0">
                      {(b.options || []).length} options · {(b.presets || []).length} presets
                    </p>
                  </div>
                  <span className="text-[12.5px] font-mono text-accent-primary font-medium">
                    Build it &rarr;
                  </span>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

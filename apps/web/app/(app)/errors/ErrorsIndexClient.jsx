'use client';

import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import ErrorDecoderBox from '@/components/errors/ErrorDecoderBox.jsx';

export default function ErrorsIndexClient({ staticErrors }) {
  const errors = staticErrors || [];

  const grouped = {};
  for (const err of errors) {
    const cat = err.frontmatter?.category || err.category || 'general';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(err);
  }

  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-8">
        <header className="mb-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Offline Deterministic Matcher
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Error Decoder
          </h1>
          <p className="text-[14px] text-text-secondary max-w-[68ch] m-0">
            Paste raw terminal output to match known error signatures, or browse documented failure
            guides by topic.
          </p>
        </header>

        <section aria-label="Paste an error" className="mb-8">
          <ErrorDecoderBox />
        </section>

        {Object.keys(grouped).length === 0 ? (
          <EmptyState
            title="No Error Guides Available"
            message="No error guides were found in your local corpus. Install error packs in Settings or browse command categories."
            actionLabel="Open Settings"
            href="/settings"
          />
        ) : (
          Object.entries(grouped)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([category, list]) => (
              <section key={category} className="mb-9">
                <h2 className="font-display text-[18px] font-medium text-text-primary capitalize mb-4 pb-2 border-b border-border-subtle">
                  {category}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.map((err) => {
                    const fm = err.frontmatter || err;
                    return (
                      <Card
                        key={err.slug}
                        as={Link}
                        href={`/errors/${err.slug}`}
                        interactive
                        className="p-4 flex flex-col justify-between gap-3 no-underline hover:no-underline"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {fm.tool && <Badge variant="neutral">{fm.tool}</Badge>}
                            {fm.difficulty && (
                              <Badge variant={fm.difficulty}>{fm.difficulty}</Badge>
                            )}
                          </div>
                          <h3 className="text-[15px] font-mono font-semibold text-text-primary mb-1.5 break-words">
                            {fm.title || err.slug}
                          </h3>
                        </div>
                        <span className="text-[12.5px] font-mono text-accent-primary font-medium">
                          Decode &amp; fix &rarr;
                        </span>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ))
        )}
      </div>
    </AppShell>
  );
}

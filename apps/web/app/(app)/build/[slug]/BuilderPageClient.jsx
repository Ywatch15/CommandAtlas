'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandBuilderPanel from '@/components/builder/CommandBuilderPanel.jsx';
import { db } from '@/lib/db/index.js';

export default function BuilderPageClient({ slug, staticBuilder, commandRecord }) {
  const [builder, setBuilder] = useState(staticBuilder);

  // Persist builder in IndexedDB for offline access
  useEffect(() => {
    if (staticBuilder) {
      db.builders
        .put({
          slug: staticBuilder.command || slug,
          category: staticBuilder.category || 'general',
          ...staticBuilder,
        })
        .catch(() => {});
      return;
    }
    db.builders
      .get(slug)
      .then((local) => {
        if (local) setBuilder(local);
      })
      .catch(() => {});
  }, [slug, staticBuilder]);

  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto pb-10">
        <nav aria-label="Breadcrumb" className="text-[12.5px] font-mono text-text-muted flex gap-2 mb-4">
          <Link href="/" className="hover:text-text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href={`/command/${slug}`} className="hover:text-text-primary">
            {slug}
          </Link>
          <span>/</span>
          <span className="text-text-primary">Build it</span>
        </nav>

        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Interactive Command Builder · Offline
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Build <code className="font-mono text-accent-primary">{builder?.base || slug}</code>
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              Toggle flags, fill arguments, hover tokens for explanations, and copy safely.
            </p>
          </div>
          <Link
            href={`/command/${slug}`}
            className="text-[13px] font-mono text-accent-primary hover:underline"
          >
            &larr; Full {slug} reference
          </Link>
        </header>

        <CommandBuilderPanel builder={builder} commandRecord={commandRecord} />
      </div>
    </AppShell>
  );
}

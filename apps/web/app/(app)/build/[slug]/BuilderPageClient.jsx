'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandBuilderPanel from '@/components/builder/CommandBuilderPanel.jsx';
import BreakFixLabs from '@/components/BreakFixLabs.jsx';
import { db } from '@/lib/db/index.js';

export default function BuilderPageClient({ slug, staticBuilder, commandRecord }) {
  const [builder, setBuilder] = useState(staticBuilder);
  const [activeTab, setActiveTab] = useState('builder'); // 'builder' | 'labs'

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

        <div
          role="tablist"
          aria-label="Builder workspace mode"
          className="inline-flex items-center gap-1 p-1 mb-5 rounded-[var(--radius-md)] bg-[#000000] border border-[#222222]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'builder'}
            onClick={() => setActiveTab('builder')}
            className={`px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'builder'
                ? 'bg-[#a3e635] text-[#050505]'
                : 'bg-transparent text-[#9a9a9a] hover:text-[#f5f5f5]'
            }`}
          >
            Commands Builder
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'labs'}
            onClick={() => setActiveTab('labs')}
            className={`px-4 py-2 rounded-[var(--radius-sm)] text-[13px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'labs'
                ? 'bg-[#a3e635] text-[#050505]'
                : 'bg-transparent text-[#9a9a9a] hover:text-[#f5f5f5]'
            }`}
          >
            Break &amp; Fix Labs
          </button>
        </div>

        {activeTab === 'builder' ? (
          <CommandBuilderPanel builder={builder} commandRecord={commandRecord} />
        ) : (
          <BreakFixLabs />
        )}
      </div>
    </AppShell>
  );
}

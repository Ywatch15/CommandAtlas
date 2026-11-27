'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import { downloadAndInstallPack } from '@/lib/db/packs.js';

const TYPED_SNIPPETS = [
  'grep -rn "ERROR" /var/log/app.log',
  'find . -name "*.js" -mtime -7',
  'git rebase -i HEAD~3',
  'docker ps --format "table {{.Names}}\\t{{.Status}}"',
];

function CategoryIcon({ slug }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  if (slug === 'git') {
    return (
      <svg {...common}>
        <line x1="6" y1="3" x2="6" y2="15" />
        <circle cx="18" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M18 9a9 9 0 0 1-9 9" />
      </svg>
    );
  }
  if (slug === 'docker' || slug === 'kubernetes') {
    return (
      <svg {...common}>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    );
  }
  if (slug === 'networking' || slug === 'ssh' || slug === 'cloud-cli') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    );
  }
  if (slug === 'permissions') {
    return (
      <svg {...common}>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }
  if (slug === 'file-systems') {
    return (
      <svg {...common}>
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (slug === 'processes' || slug === 'kernel' || slug === 'system-calls') {
    return (
      <svg {...common}>
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}

export default function HomePageClient({
  staticAllCategories = [],
  categoryCounts = {},
  mostUsedCommands = [],
}) {
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [typedText, setTypedText] = useState(TYPED_SNIPPETS[0]);

  // Typed-command preview effect inside hero search trigger (respects prefers-reduced-motion)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTypedText(TYPED_SNIPPETS[0]);
      return undefined;
    }

    let snippetIndex = 0;
    let charIndex = TYPED_SNIPPETS[0].length;
    let deleting = true;
    let timerId = null;

    const tick = () => {
      const current = TYPED_SNIPPETS[snippetIndex];
      if (deleting) {
        charIndex -= 1;
        setTypedText(current.slice(0, Math.max(0, charIndex)));
        if (charIndex <= 0) {
          deleting = false;
          snippetIndex = (snippetIndex + 1) % TYPED_SNIPPETS.length;
          timerId = setTimeout(tick, 260);
        } else {
          timerId = setTimeout(tick, 24);
        }
      } else {
        charIndex += 1;
        setTypedText(current.slice(0, charIndex));
        if (charIndex >= current.length) {
          deleting = true;
          timerId = setTimeout(tick, 1800);
        } else {
          timerId = setTimeout(tick, 42);
        }
      }
    };

    timerId = setTimeout(tick, 1600);
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  const handleInstallPack = async (packId) => {
    setStatus('installing');
    setErrorMsg('');
    try {
      await downloadAndInstallPack(packId);
      setStatus('success');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMsg(err.message || 'Unknown error');
    }
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('commandatlas:open-palette'));
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'CommandAtlas',
    url: 'https://commandatlas.dev',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://commandatlas.dev/search?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const totalCommandsCount = Object.values(categoryCounts).reduce((acc, n) => acc + n, 0);

  return (
    <AppShell sidebarItems={sidebarItems}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />

      <div className="relative w-full max-w-[1440px] mx-auto pb-8">
        {/* Single subtle radial glow behind Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-full max-w-[820px] h-[340px]"
          style={{ background: 'var(--glow)' }}
        />

        {/* Hero Section */}
        <section className="relative pt-4 pb-8 md:pt-8 md:pb-10 text-center max-w-[780px] mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated border border-border-subtle shadow-[inset_0_1px_0_var(--surface-hi)] mb-5">
            <span className="w-2 h-2 rounded-full bg-gradient-accent shrink-0" aria-hidden="true" />
            <span className="text-[12px] font-medium text-text-secondary">
              Offline-first CLI Knowledge Base &middot; {totalCommandsCount || 366} Commands
            </span>
          </div>

          <h1 className="font-display text-[30px] sm:text-[42px] lg:text-[48px] font-medium tracking-[-0.025em] leading-[1.12] text-text-primary mb-4">
            Every terminal command,{' '}
            <span className="bg-gradient-accent bg-clip-text text-transparent">
              crisp as a real shell.
            </span>
          </h1>

          <p className="text-[14px] sm:text-[15px] text-text-secondary leading-relaxed max-w-[580px] mx-auto mb-7">
            Curated flags, internals, security notes, and interactive practice — instant search and
            full documentation offline.
          </p>

          {/* Live-looking Search Trigger Box (opens ⌘K palette) */}
          <div className="max-w-[600px] mx-auto mb-6">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label="Open command search palette"
              className="w-full min-h-[50px] flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-recessed border border-border-section hover:border-accent-primary/60 text-left cursor-pointer shadow-[inset_0_1px_0_var(--surface-hi)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              <span className="flex items-center gap-2.5 min-w-0 flex-1 font-mono text-[13px] sm:text-[13.5px]">
                <span className="text-accent-primary font-semibold select-none">$</span>
                <span className="text-text-primary truncate">{typedText}</span>
                <span
                  aria-hidden="true"
                  className="inline-block w-[7px] h-[16px] bg-accent-primary/80 shrink-0"
                />
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <kbd className="ca-kbd">⌘K</kbd>
              </span>
            </button>
          </div>

          {/* Primary Actions + Pack Sync Row */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleInstallPack('linux')}
              disabled={status === 'installing'}
              className={`ca-btn-primary min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-md text-[13px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                status === 'installing' ? 'opacity-60 cursor-not-allowed' : ''
              }`}
            >
              {status === 'installing' ? 'Installing Linux Pack...' : 'Install Linux Offline Pack'}
            </button>
            <Link
              href="/explain"
              className="inline-flex items-center min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-md bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-text-primary no-underline hover:no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              Deconstruct a One-Liner &rarr;
            </Link>
          </div>

          {status === 'success' && (
            <p role="status" className="mt-3 text-[13px] font-medium text-success">
              ✓ Linux Pack installed to IndexedDB for offline access.
            </p>
          )}
          {status === 'error' && (
            <p role="alert" className="mt-3 text-[13px] font-medium text-danger">
              ✗ Installation failed: {errorMsg}
            </p>
          )}
        </section>

        {/* Most Used Strip */}
        {mostUsedCommands.length > 0 && (
          <section aria-label="Most used commands" className="mb-10">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-[12px] font-medium uppercase tracking-wider text-text-muted">
                Most Used Commands
              </h2>
              <Link
                href="/search"
                className="text-[12.5px] font-medium text-accent-primary hover:underline"
              >
                Explore all &rarr;
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {mostUsedCommands.map((cmd) => (
                <Chip key={cmd.slug} href={`/command/${cmd.slug}`} mono>
                  <span className="text-accent-primary">$</span>
                  <span className="text-text-primary">{cmd.name}</span>
                  <span className="text-[11px] font-sans text-text-muted capitalize">
                    {cmd.category}
                  </span>
                </Chip>
              ))}
            </div>
          </section>
        )}

        {/* Bento Grid of Categories */}
        <section aria-label="Command categories">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-[18px] font-medium text-text-primary tracking-tight">
              Browse Categories
            </h2>
            <span className="text-[12.5px] text-text-muted">
              {staticAllCategories.length} curated domains
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {staticAllCategories.map((cat, idx) => {
              const count = categoryCounts[cat.slug] || 0;
              const isFeatured = idx < 2;
              return (
                <Card
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  interactive
                  className={`p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[132px] ${
                    isFeatured ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="inline-flex items-center gap-2 text-accent-primary">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-accent-bg border border-accent-primary/20">
                          <CategoryIcon slug={cat.slug} />
                        </span>
                        <h3 className="text-[15px] font-medium text-text-primary">
                          {cat.frontmatter?.name || cat.name || cat.slug}
                        </h3>
                      </span>
                      <Badge variant="default" className="font-mono shrink-0">
                        {count} {count === 1 ? 'cmd' : 'cmds'}
                      </Badge>
                    </div>
                    <p className="text-[13px] text-text-secondary leading-relaxed line-clamp-2">
                      {cat.frontmatter?.description || cat.description || ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle/70 text-[12px] text-text-muted">
                    <span className="font-mono">/{cat.slug}</span>
                    <span className="text-accent-primary font-medium">Open &rarr;</span>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

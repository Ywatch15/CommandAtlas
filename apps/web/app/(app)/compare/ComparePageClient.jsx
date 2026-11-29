'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import Badge from '@/components/ui/Badge.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';
import { parseBodySections, extractCodeBlock, parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const POPULAR_COMPARISONS = [
  {
    a: 'grep',
    b: 'awk',
    nameA: 'grep',
    nameB: 'awk',
    label: 'Pattern search vs field processing',
  },
  {
    a: 'find',
    b: 'locate',
    nameA: 'find',
    nameB: 'locate',
    label: 'Live tree traversal vs indexed lookup',
  },
  {
    a: 'chmod',
    b: 'chown',
    nameA: 'chmod',
    nameB: 'chown',
    label: 'File permissions vs ownership',
  },
  {
    a: 'ps',
    b: 'top',
    nameA: 'ps',
    nameB: 'top',
    label: 'Process snapshot vs live monitor',
  },
  {
    a: 'curl',
    b: 'wget',
    nameA: 'curl',
    nameB: 'wget',
    label: 'API requests vs recursive downloads',
  },
  {
    a: 'git-merge',
    b: 'git-rebase',
    nameA: 'git merge',
    nameB: 'git rebase',
    label: 'Merge commits vs linear history',
  },
];

const SELECT_CHEVRON_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239BA7B4' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`;

export default function ComparePageClient({ staticAllCommands, staticAllCategories }) {
  const [allCommands, setAllCommands] = useState(staticAllCommands);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [slugA, setSlugA] = useState('');
  const [slugB, setSlugB] = useState('');
  const [presetsOpen, setPresetsOpen] = useState(true);
  const [diffOnly, setDiffOnly] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const resultRef = useRef(null);
  const shouldScrollRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadLocal() {
      const offline = isClientOffline();
      try {
        const [localCmds, localCats] = await Promise.all([
          db.commands.toArray(),
          db.categories.toArray(),
        ]);
        if (!active) return;
        setAllCommands(resolveCatalogItems(staticAllCommands, localCmds, offline));
        setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setAllCommands([]);
          setAllCategories([]);
        }
      }
    }
    loadLocal();
    const unsub = subscribeOnlineStatus(loadLocal);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const aParam = params.get('a');
      const bParam = params.get('b');
      if (aParam) setSlugA(aParam);
      if (bParam) setSlugB(bParam);
      if (aParam && bParam) setPresetsOpen(false);
    }

    return () => {
      active = false;
      unsub();
    };
  }, [staticAllCommands, staticAllCategories]);

  const syncUrlParams = (nextA, nextB) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (nextA) url.searchParams.set('a', nextA);
    else url.searchParams.delete('a');
    if (nextB) url.searchParams.set('b', nextB);
    else url.searchParams.delete('b');
    window.history.replaceState(null, '', url.toString());
  };

  const cmdA = slugA ? allCommands.find((c) => c.slug === slugA) : null;
  const cmdB = slugB ? allCommands.find((c) => c.slug === slugB) : null;
  const hasComparison = Boolean(cmdA && cmdB);

  useEffect(() => {
    if (hasComparison && shouldScrollRef.current && resultRef.current) {
      shouldScrollRef.current = false;
      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultRef.current.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [hasComparison, slugA, slugB]);

  const validSlugs = new Set(allCommands.map((c) => c.slug));
  const availablePresets = POPULAR_COMPARISONS.filter(
    (p) => validSlugs.has(p.a) && validSlugs.has(p.b)
  );

  const handleSelectPreset = (preset) => {
    shouldScrollRef.current = true;
    setSlugA(preset.a);
    setSlugB(preset.b);
    syncUrlParams(preset.a, preset.b);
    setPresetsOpen(false);
  };

  const handleSwap = () => {
    if (!slugA && !slugB) return;
    const nextA = slugB;
    const nextB = slugA;
    setSlugA(nextA);
    setSlugB(nextB);
    syncUrlParams(nextA, nextB);
  };

  const handleShareLink = async () => {
    if (typeof window === 'undefined' || !slugA || !slugB) return;
    const url = new URL(window.location.href);
    url.searchParams.set('a', slugA);
    url.searchParams.set('b', slugB);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
      showToast({
        title: 'Comparison link copied',
        description: `${slugA} vs ${slugB}`,
        variant: 'success',
      });
    } catch {
      // ignore clipboard restriction
    }
  };

  const sidebarItems = allCategories.map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const selectClass =
    'w-full min-w-0 h-11 pl-3.5 pr-9 bg-elevated text-text-primary border border-border-subtle hover:border-border-section focus-visible:border-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded-lg text-[14px] cursor-pointer appearance-none transition-colors duration-150';

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1440px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Side-by-Side Reference
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
              Compare Commands
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              Select two commands to compare syntax, OS support, and trade-offs with highlighted
              differences.
            </p>
          </div>

          {hasComparison && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDiffOnly((d) => !d)}
                aria-pressed={diffOnly}
                className={`ca-press min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] border text-[12.5px] font-medium cursor-pointer ${
                  diffOnly
                    ? 'bg-accent-bg border-accent-primary text-accent-primary'
                    : 'bg-elevated border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary'
                }`}
              >
                {diffOnly ? 'Showing Differences Only' : 'Highlight Diffs'}
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                className={`ca-press min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-[var(--radius-sm)] border text-[12.5px] font-medium cursor-pointer ${
                  copiedLink
                    ? 'bg-accent-bg border-accent-primary text-accent-primary'
                    : 'bg-elevated border-border-subtle text-text-primary hover:bg-hover hover:border-border-section'
                }`}
              >
                {copiedLink ? '✓ Copied Share Link' : 'Share Link'}
              </button>
            </div>
          )}
        </div>

        {/* Balanced Selector Grid + Swap */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-4 w-full mb-8">
          <select
            id="compare-select-a"
            value={slugA}
            onChange={(e) => {
              const nextA = e.target.value;
              setSlugA(nextA);
              syncUrlParams(nextA, slugB);
              if (nextA && slugB) setPresetsOpen(false);
              else if (!nextA && !slugB) setPresetsOpen(true);
            }}
            className={selectClass}
            style={{
              backgroundImage: SELECT_CHEVRON_BG,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 12px center',
            }}
            aria-label="First command"
          >
            <option value="">Select first command...</option>
            {allCommands.map((cmd) => (
              <option key={cmd.slug} value={cmd.slug}>
                {cmd.frontmatter?.name || cmd.slug}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSwap}
            disabled={!slugA && !slugB}
            aria-label="Swap compared commands"
            title="Swap A and B"
            className="ca-press inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[12px] font-medium text-text-secondary hover:text-accent-primary cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed justify-self-center"
          >
            <span aria-hidden="true">⇄</span>
            <span>Swap</span>
          </button>

          <select
            id="compare-select-b"
            value={slugB}
            onChange={(e) => {
              const nextB = e.target.value;
              setSlugB(nextB);
              syncUrlParams(slugA, nextB);
              if (slugA && nextB) setPresetsOpen(false);
              else if (!slugA && !nextB) setPresetsOpen(true);
            }}
            className={selectClass}
            style={{
              backgroundImage: SELECT_CHEVRON_BG,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 12px center',
            }}
            aria-label="Second command"
          >
            <option value="">Select second command...</option>
            {allCommands.map((cmd) => (
              <option key={cmd.slug} value={cmd.slug}>
                {cmd.frontmatter?.name || cmd.slug}
              </option>
            ))}
          </select>
        </div>

        {/* Popular Comparisons */}
        {availablePresets.length > 0 && (
          <section
            className={hasComparison ? 'mb-6' : 'mt-8 pt-6 border-t border-border-subtle'}
            aria-label="Popular comparisons"
          >
            {hasComparison ? (
              <div className="ca-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPresetsOpen((prev) => !prev)}
                  aria-expanded={presetsOpen}
                  className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[13px] font-medium text-text-primary hover:bg-hover transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-accent-primary">⇄</span>
                    <span>Popular comparisons</span>
                    <span className="text-[12px] font-normal text-text-muted">
                      ({availablePresets.length} presets)
                    </span>
                  </span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-text-muted transition-transform duration-150 shrink-0"
                    style={{ transform: presetsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div className="ca-expand" data-open={presetsOpen ? 'true' : 'false'}>
                  <div className="ca-expand-inner">
                    <div className="p-4 pt-3 border-t border-border-subtle">
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
                        {availablePresets.map((preset) => {
                          const itemA = allCommands.find((c) => c.slug === preset.a);
                          const itemB = allCommands.find((c) => c.slug === preset.b);
                          return (
                            <PresetCard
                              key={`${preset.a}-${preset.b}`}
                              preset={preset}
                              categoryA={itemA?.frontmatter?.category || itemA?.category}
                              categoryB={itemB?.frontmatter?.category || itemB?.category}
                              isActive={slugA === preset.a && slugB === preset.b}
                              onSelect={handleSelectPreset}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="font-display text-[17px] font-medium text-text-primary mb-1">
                  Popular comparisons
                </h2>
                <p className="text-[13px] text-text-muted mb-4">
                  Click any pair below to populate both selectors and compare syntax, OS support,
                  and use cases side by side.
                </p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3 ca-stagger">
                  {availablePresets.map((preset) => {
                    const itemA = allCommands.find((c) => c.slug === preset.a);
                    const itemB = allCommands.find((c) => c.slug === preset.b);
                    return (
                      <PresetCard
                        key={`${preset.a}-${preset.b}`}
                        preset={preset}
                        categoryA={itemA?.frontmatter?.category || itemA?.category}
                        categoryB={itemB?.frontmatter?.category || itemB?.category}
                        isActive={false}
                        onSelect={handleSelectPreset}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Comparison Table Result */}
        <div ref={resultRef} className="scroll-mt-20">
          {hasComparison && <CompareTable cmdA={cmdA} cmdB={cmdB} diffOnly={diffOnly} />}
        </div>

        {(slugA && !cmdA) || (slugB && !cmdB) ? (
          <div className="mt-4" role="alert">
            <EmptyState
              variant="error"
              title="Selected command not found"
              message="One or both command slugs in the URL or selector could not be found in your corpus."
              actionLabel="Reset Comparison"
              onAction={() => {
                setSlugA('');
                setSlugB('');
                syncUrlParams('', '');
                setPresetsOpen(true);
              }}
              secondaryActionLabel="Browse Commands"
              secondaryHref="/categories"
            />
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

function PresetCard({ preset, categoryA, categoryB, isActive, onSelect }) {
  return (
    <Card
      as="button"
      type="button"
      interactive
      onClick={() => onSelect(preset)}
      className={`group ca-press w-full min-h-[44px] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
        isActive ? 'border-accent-primary/70 bg-hover' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <Chip mono className="bg-recessed text-accent-primary border-border-subtle py-0.5 px-2">
          <CommandIcon slug={preset.a} category={categoryA} size={13} active={isActive} />
          <span>{preset.nameA || preset.a}</span>
        </Chip>
        <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">vs</span>
        <Chip mono className="bg-recessed text-accent-primary border-border-subtle py-0.5 px-2">
          <CommandIcon slug={preset.b} category={categoryB} size={13} active={isActive} />
          <span>{preset.nameB || preset.b}</span>
        </Chip>
      </div>
      <span className="text-[12.5px] text-text-secondary leading-snug break-words">
        {preset.label}
      </span>
    </Card>
  );
}

function field(cmd, key) {
  const fm = cmd?.frontmatter || {};
  const val = fm[key];
  if (val === undefined || val === null) return '—';
  if (Array.isArray(val)) return val.length > 0 ? val.join(', ') : '—';
  return String(val);
}

function normalizeForDiff(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function CompareTable({ cmdA, cmdB, diffOnly = false }) {
  const sectionsA = parseBodySections(cmdA.body || '');
  const sectionsB = parseBodySections(cmdB.body || '');
  const syntaxA = extractCodeBlock(sectionsA['Syntax'] || '');
  const syntaxB = extractCodeBlock(sectionsB['Syntax'] || '');

  const allRows = [
    { label: 'Category', a: field(cmdA, 'category'), b: field(cmdB, 'category') },
    { label: 'Difficulty', a: field(cmdA, 'difficulty'), b: field(cmdB, 'difficulty') },
    { label: 'Supported OS', a: field(cmdA, 'supportedOS'), b: field(cmdB, 'supportedOS') },
    {
      label: 'Supported Shells',
      a: field(cmdA, 'supportedShells'),
      b: field(cmdB, 'supportedShells'),
    },
    { label: 'Syntax', a: syntaxA || '—', b: syntaxB || '—', mono: true },
    {
      label: 'What is it?',
      a: sectionsA['What is it?'] || '—',
      b: sectionsB['What is it?'] || '—',
      isMarkdown: true,
    },
    {
      label: 'Why does it exist?',
      a: sectionsA['Why does it exist?'] || '—',
      b: sectionsB['Why does it exist?'] || '—',
      isMarkdown: true,
    },
    {
      label: 'When NOT to use',
      a: sectionsA['When should it NOT be used?'] || '—',
      b: sectionsB['When should it NOT be used?'] || '—',
      isMarkdown: true,
    },
  ].map((row) => ({
    ...row,
    isDiff: normalizeForDiff(row.a) !== normalizeForDiff(row.b),
  }));

  const rows = diffOnly ? allRows.filter((r) => r.isDiff) : allRows;

  return (
    <>
      {/* Desktop Side-by-side Table (> 640px) with sticky header row */}
      <div className="hidden sm:block w-full rounded-lg border border-border-subtle bg-elevated">
        <table className="w-full border-collapse m-0 bg-elevated">
          <thead className="sticky top-[56px] z-10 shadow-[0_1px_0_var(--border-section)]">
            <tr>
              <th className="w-[170px] text-[12px] uppercase tracking-wider text-text-muted font-medium px-4 py-3 border-b border-border-section bg-recessed text-left">
                Attribute
              </th>
              <th className="px-4 py-3 border-b border-border-section bg-recessed text-left">
                <Link
                  href={`/command/${cmdA.slug}`}
                  className="inline-flex items-center gap-2 font-mono text-[15px] font-medium text-accent-primary no-underline hover:no-underline"
                >
                  <CommandIcon
                    slug={cmdA.slug}
                    category={cmdA.frontmatter?.category || cmdA.category}
                    size={15}
                    active
                  />
                  <span>$ {cmdA.frontmatter?.name || cmdA.slug}</span>
                </Link>
              </th>
              <th className="px-4 py-3 border-b border-border-section bg-recessed text-left">
                <Link
                  href={`/command/${cmdB.slug}`}
                  className="inline-flex items-center gap-2 font-mono text-[15px] font-medium text-accent-primary no-underline hover:no-underline"
                >
                  <CommandIcon
                    slug={cmdB.slug}
                    category={cmdB.frontmatter?.category || cmdB.category}
                    size={15}
                    active
                  />
                  <span>$ {cmdB.frontmatter?.name || cmdB.slug}</span>
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className={row.isDiff ? 'bg-accent-bg/[0.16]' : ''}>
                <td
                  className={`align-top px-4 py-3 text-[13px] font-medium text-text-muted border-b border-border-subtle whitespace-nowrap ${
                    row.isDiff ? 'border-l-2 border-l-accent-primary' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{row.label}</span>
                    {row.isDiff && (
                      <Badge variant="accent" className="text-[10px] py-0 px-1.5">
                        Diff
                      </Badge>
                    )}
                  </div>
                </td>
                <td
                  className={`align-top px-4 py-3 text-text-primary border-b border-border-subtle leading-relaxed break-words ${
                    row.mono ? 'font-mono text-[13px]' : 'font-ui text-[14px]'
                  } ${row.isDiff ? 'bg-accent-soft' : ''}`}
                >
                  {row.isMarkdown && row.a !== '—' ? (
                    <div
                      className="markdown-body cmp-md"
                      dangerouslySetInnerHTML={{
                        __html: parseAndSanitizeMarkdown(row.a),
                      }}
                    />
                  ) : (
                    row.a
                  )}
                </td>
                <td
                  className={`align-top px-4 py-3 text-text-primary border-b border-border-subtle leading-relaxed break-words ${
                    row.mono ? 'font-mono text-[13px]' : 'font-ui text-[14px]'
                  } ${row.isDiff ? 'bg-accent-soft' : ''}`}
                >
                  {row.isMarkdown && row.b !== '—' ? (
                    <div
                      className="markdown-body cmp-md"
                      dangerouslySetInnerHTML={{
                        __html: parseAndSanitizeMarkdown(row.b),
                      }}
                    />
                  ) : (
                    row.b
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (<= 640px) */}
      <div className="flex sm:hidden flex-col gap-4">
        {rows.map((row) => (
          <Card
            key={row.label}
            className={`p-4 flex flex-col gap-3 ${
              row.isDiff ? 'border-l-2 border-l-accent-primary' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted m-0">
                {row.label}
              </h3>
              {row.isDiff && <Badge variant="accent">Diff</Badge>}
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold text-accent-primary">
                <CommandIcon
                  slug={cmdA.slug}
                  category={cmdA.frontmatter?.category || cmdA.category}
                  size={13}
                  active
                />
                <span>{cmdA.frontmatter?.name || cmdA.slug}</span>
              </span>
              {row.isMarkdown && row.a !== '—' ? (
                <div
                  className="markdown-body cmp-md text-[13.5px]"
                  dangerouslySetInnerHTML={{
                    __html: parseAndSanitizeMarkdown(row.a),
                  }}
                />
              ) : (
                <div
                  className={`text-[13.5px] text-text-primary break-words ${
                    row.mono ? 'font-mono' : ''
                  }`}
                >
                  {row.a}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1 min-w-0 pt-2 border-t border-border-subtle/60">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold text-accent-primary">
                <CommandIcon
                  slug={cmdB.slug}
                  category={cmdB.frontmatter?.category || cmdB.category}
                  size={13}
                  active
                />
                <span>{cmdB.frontmatter?.name || cmdB.slug}</span>
              </span>
              {row.isMarkdown && row.b !== '—' ? (
                <div
                  className="markdown-body cmp-md text-[13.5px]"
                  dangerouslySetInnerHTML={{
                    __html: parseAndSanitizeMarkdown(row.b),
                  }}
                />
              ) : (
                <div
                  className={`text-[13.5px] text-text-primary break-words ${
                    row.mono ? 'font-mono' : ''
                  }`}
                >
                  {row.b}
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

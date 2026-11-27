'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import { db } from '@/lib/db/index.js';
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
  const resultRef = useRef(null);
  const shouldScrollRef = useRef(false);

  useEffect(() => {
    async function loadLocal() {
      try {
        const localCmds = await db.commands.toArray();
        const localCats = await db.categories.toArray();
        if (localCmds.length > 0) setAllCommands(localCmds);
        if (localCats.length > 0) setAllCategories(localCats);
      } catch {
        /* fallback to static */
      }
    }
    loadLocal();
  }, []);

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
    setPresetsOpen(false);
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
        <div className="mb-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Side-by-Side Reference
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Compare Commands
          </h1>
          <p className="text-[14px] text-text-secondary">
            Select two commands to compare syntax, OS support, and real-world trade-offs side by
            side.
          </p>
        </div>

        {/* Balanced Selector Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-4 w-full mb-8">
          <select
            id="compare-select-a"
            value={slugA}
            onChange={(e) => {
              const nextA = e.target.value;
              setSlugA(nextA);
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

          <span className="text-[12px] font-medium uppercase tracking-wider text-text-muted text-center justify-self-center">
            vs
          </span>

          <select
            id="compare-select-b"
            value={slugB}
            onChange={(e) => {
              const nextB = e.target.value;
              setSlugB(nextB);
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

        {/* Popular Comparisons (expanded when empty, single disclosure when comparison is showing) */}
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
                {presetsOpen && (
                  <div className="p-4 pt-3 border-t border-border-subtle">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
                      {availablePresets.map((preset) => (
                        <PresetCard
                          key={`${preset.a}-${preset.b}`}
                          preset={preset}
                          isActive={slugA === preset.a && slugB === preset.b}
                          onSelect={handleSelectPreset}
                        />
                      ))}
                    </div>
                  </div>
                )}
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
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
                  {availablePresets.map((preset) => (
                    <PresetCard
                      key={`${preset.a}-${preset.b}`}
                      preset={preset}
                      isActive={false}
                      onSelect={handleSelectPreset}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Comparison Table Result */}
        <div ref={resultRef} className="scroll-mt-20">
          {hasComparison && <CompareTable cmdA={cmdA} cmdB={cmdB} />}
        </div>

        {(slugA && !cmdA) || (slugB && !cmdB) ? (
          <p role="alert" className="text-danger text-[14px] mt-4">
            One or both selected commands could not be found.
          </p>
        ) : null}
      </div>
    </AppShell>
  );
}

function PresetCard({ preset, isActive, onSelect }) {
  return (
    <Card
      as="button"
      type="button"
      interactive
      onClick={() => onSelect(preset)}
      className={`w-full min-h-[44px] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
        isActive ? 'border-accent-primary/70 bg-hover' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <Chip mono className="bg-recessed text-accent-primary border-border-subtle py-0.5 px-2">
          {preset.nameA || preset.a}
        </Chip>
        <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">vs</span>
        <Chip mono className="bg-recessed text-accent-primary border-border-subtle py-0.5 px-2">
          {preset.nameB || preset.b}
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

function CompareTable({ cmdA, cmdB }) {
  const sectionsA = parseBodySections(cmdA.body || '');
  const sectionsB = parseBodySections(cmdB.body || '');
  const syntaxA = extractCodeBlock(sectionsA['Syntax'] || '');
  const syntaxB = extractCodeBlock(sectionsB['Syntax'] || '');

  const rows = [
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
  ];

  return (
    <>
      {/* Desktop Side-by-side Table (> 640px) */}
      <div className="hidden sm:block w-full overflow-x-auto rounded-lg border border-border-subtle bg-elevated">
        <table className="w-full border-collapse m-0 bg-elevated">
          <thead>
            <tr>
              <th className="w-[150px] text-[12px] uppercase tracking-wider text-text-muted font-medium px-4 py-3 border-b border-border-section bg-recessed" />
              <th className="px-4 py-3 border-b border-border-section bg-recessed text-left">
                <Link
                  href={`/command/${cmdA.slug}`}
                  className="font-mono text-[15px] font-medium text-accent-primary hover:underline"
                >
                  {cmdA.frontmatter?.name || cmdA.slug}
                </Link>
              </th>
              <th className="px-4 py-3 border-b border-border-section bg-recessed text-left">
                <Link
                  href={`/command/${cmdB.slug}`}
                  className="font-mono text-[15px] font-medium text-accent-primary hover:underline"
                >
                  {cmdB.frontmatter?.name || cmdB.slug}
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="align-top px-4 py-3 text-[13px] font-medium text-text-muted border-b border-border-subtle whitespace-nowrap">
                  {row.label}
                </td>
                <td
                  className={`align-top px-4 py-3 text-text-primary border-b border-border-subtle leading-relaxed break-words ${
                    row.mono ? 'font-mono text-[13px]' : 'font-sans text-[14px]'
                  }`}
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
                    row.mono ? 'font-mono text-[13px]' : 'font-sans text-[14px]'
                  }`}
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
          <Card key={row.label} className="p-4 flex flex-col gap-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted border-b border-border-subtle pb-2">
              {row.label}
            </h3>
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-mono font-semibold text-accent-primary">
                {cmdA.frontmatter?.name || cmdA.slug}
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
              <span className="text-[12px] font-mono font-semibold text-accent-primary">
                {cmdB.frontmatter?.name || cmdB.slug}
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

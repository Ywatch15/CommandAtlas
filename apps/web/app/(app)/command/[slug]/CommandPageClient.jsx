'use client';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandHeader from '@/components/command/CommandHeader.jsx';
import BookmarkButton from '@/components/command/BookmarkButton.jsx';
import NoteEditor from '@/components/command/NoteEditor.jsx';
import RelatedCommandsRail from '@/components/command/RelatedCommandsRail.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import CommandBuilderPanel from '@/components/builder/CommandBuilderPanel.jsx';
import SectionTOC from '@/components/ui/SectionTOC.jsx';
import Tabs from '@/components/ui/Tabs.jsx';
import Kbd from '@/components/ui/Kbd.jsx';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/Sheet.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import ReadingProgressBar from '@/components/ui/ReadingProgressBar.jsx';
import { recordCommandView20s } from '@/lib/db/atlas.js';
import {
  Skeleton,
  SkeletonText,
  SkeletonCard,
  useDelayedSkeleton,
} from '@/components/ui/Skeleton.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { safeJsonLd } from '@commandatlas/shared/security.js';
import { parseBodySections, extractCodeBlock, parseAndSanitizeMarkdown } from '@/lib/markdown.js';
import { useIndexedDBCommand } from '@/lib/db/hooks.js';
import { useGlobalKeybindings } from '@/lib/hooks/useGlobalKeybindings.js';

const CALLOUT_SECTIONS = {
  'When should it NOT be used?': 'warn',
  'Security Notes': 'danger',
  'Best Practices': 'info',
};

const EXAMPLE_CODE_SECTIONS = new Set(['Examples', 'Real-World Scenarios']);

function toSectionId(label) {
  return (
    'sec-' +
    String(label || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

/**
 * Splits markdown prose and fenced code blocks so Examples / Scenarios render
 * code inside TerminalBlock while keeping surrounding markdown intact.
 */
function splitMarkdownBlocks(markdown) {
  const normalized = String(markdown || '').replace(/\r\n/g, '\n');
  const parts = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = fenceRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const text = normalized.slice(lastIndex, match.index).trim();
      if (text) parts.push({ type: 'markdown', content: text });
    }
    const code = match[2].trimEnd();
    if (code) {
      parts.push({ type: 'code', language: match[1] || 'bash', content: code });
    }
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const tail = normalized.slice(lastIndex).trim();
    if (tail) parts.push({ type: 'markdown', content: tail });
  }

  return parts;
}

/**
 * Groups parsed markdown/code blocks into paired example entries for Tabs.
 */
function groupExamplePairs(blocks) {
  const pairs = [];
  for (let i = 0; i < blocks.length; i += 1) {
    const blk = blocks[i];
    if (blk.type !== 'code') continue;
    const prevMd = i > 0 && blocks[i - 1].type === 'markdown' ? blocks[i - 1].content : '';
    const nextMd =
      i + 1 < blocks.length && blocks[i + 1].type === 'markdown' ? blocks[i + 1].content : '';
    pairs.push({
      code: blk.content,
      language: blk.language,
      caption: nextMd || prevMd || '',
    });
  }
  return pairs;
}

export default function CommandPageClient({
  slug,
  staticCommand,
  staticAllCategories,
  staticBuilder = null,
  staticVisuals = [],
  prevCommand = null,
  nextCommand = null,
}) {
  const { command, loading } = useIndexedDBCommand(slug, staticCommand, staticAllCategories);
  const showSkeleton = useDelayedSkeleton(loading && !command, 150);
  const [tocSheetOpen, setTocSheetOpen] = useState(false);

  // Record 20+ second command view for Mastery Atlas & Streak
  useEffect(() => {
    if (!slug || !command) return undefined;
    const topic = command.frontmatter?.category || command.category || '';
    const timer = setTimeout(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        recordCommandView20s(slug, topic).catch(() => {});
      }
    }, 20000);
    return () => clearTimeout(timer);
  }, [slug, command]);

  const syntaxPreviewCode = command
    ? extractCodeBlock(parseBodySections(command.body || '')['Syntax'] || '')
    : '';

  const triggerSyntaxCopy = () => {
    if (!syntaxPreviewCode) return;
    window.dispatchEvent(new CustomEvent('commandatlas:copy-primary-syntax'));
    showToast({
      title: 'Copied syntax to clipboard',
      description: 'Press c anytime on a command page',
      variant: 'success',
      duration: 1800,
    });
  };

  useGlobalKeybindings({
    isEnabled: Boolean(syntaxPreviewCode),
    onCopySyntax: triggerSyntaxCopy,
  });

  const { frontmatter = {}, body = '' } = command || {};
  const sections = useMemo(() => parseBodySections(body), [body]);
  const syntaxCode = extractCodeBlock(sections['Syntax'] || '');
  const firstSyntaxLine = useMemo(() => {
    const first = String(syntaxCode || '')
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('#'));
    return first || frontmatter.name || slug;
  }, [syntaxCode, frontmatter.name, slug]);

  const orderedSectionNames = useMemo(() => {
    const preferredOrder = [
      'What is it?',
      'Why does it exist?',
      'Examples',
      'Real-World Scenarios',
      'When should it NOT be used?',
      'How it works internally',
      'Performance Notes',
      'Security Notes',
      'Common Mistakes',
      'Best Practices',
      'Interview Questions',
      'Practice Problems',
      'References',
    ];
    const known = new Set(['Syntax', 'Flags', ...preferredOrder]);
    const extra = Object.keys(sections).filter((k) => !known.has(k));
    return [...preferredOrder, ...extra].filter((name) => Boolean(sections[name]));
  }, [sections]);

  const tocItems = useMemo(() => {
    const items = [];
    if (syntaxCode) items.push({ id: 'sec-syntax', label: 'Syntax' });
    if (staticBuilder) items.push({ id: 'sec-build-it', label: 'Build it' });
    if (sections['Flags']) items.push({ id: 'sec-flags', label: 'Flags' });
    for (const name of orderedSectionNames) {
      items.push({ id: toSectionId(name), label: name });
    }
    items.push({ id: 'sec-notes', label: 'Personal Notes' });
    return items;
  }, [syntaxCode, staticBuilder, sections, orderedSectionNames]);

  const jumpToNotes = () => {
    const section = document.getElementById('sec-notes');
    const textarea = document.getElementById('command-note-textarea');
    if (section) {
      const reduce =
        document.documentElement.dataset.reducedMotion === 'reduce' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    if (textarea) {
      setTimeout(() => textarea.focus(), 180);
    }
  };

  if (!command) {
    if (showSkeleton) {
      return (
        <AppShell>
          <div className="w-full max-w-[960px] mx-auto py-6 flex flex-col gap-5">
            <Skeleton height="36px" width="42%" />
            <SkeletonText lines={3} />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </AppShell>
      );
    }
    if (loading) {
      return (
        <AppShell>
          <div className="w-full max-w-[960px] mx-auto py-6" />
        </AppShell>
      );
    }
    return (
      <AppShell>
        <div className="w-full max-w-[720px] mx-auto py-8">
          <EmptyState
            variant="error"
            code="ENOENT"
            title={`Command "${slug}" not found`}
            message="This command entry is missing from the current corpus or offline pack."
            actionLabel="Search Commands"
            href="/search"
            secondaryActionLabel="Browse Categories"
            secondaryHref="/categories"
          />
        </div>
      </AppShell>
    );
  }

  const techArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: frontmatter.name || slug,
    description: frontmatter.summary || `Developer reference for ${frontmatter.name || slug}`,
    articleSection: frontmatter.category,
    dependencies: Array.isArray(frontmatter.supportedOS)
      ? frontmatter.supportedOS.join(', ')
      : typeof frontmatter.supportedOS === 'string'
        ? frontmatter.supportedOS
        : 'Linux',
  };

  const cmdTitle = frontmatter.name || command.name || slug;

  return (
    <AppShell>
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(techArticleSchema) }}
      />

      <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-8 items-start">
        {/* Main Documentation Column */}
        <article className="min-w-0 w-full">
          <CommandHeader
            slug={slug}
            category={frontmatter.category}
            name={cmdTitle}
            aliases={frontmatter.aliases || frontmatter.alias}
            difficulty={frontmatter.difficulty}
            supportedOS={frontmatter.supportedOS}
            shell={frontmatter.shell}
          />

          {/* Sticky Action Bar (Bookmark, Note, Copy, Explain, Mobile TOC Sheet) */}
          <div className="sticky top-[56px] z-20 -mx-1 px-2 py-2.5 mb-8 rounded-[var(--radius-md)] bg-canvas/88 backdrop-blur-md border border-border-subtle shadow-[inset_0_1px_0_var(--surface-hi)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <BookmarkButton commandSlug={slug} />
              <button
                type="button"
                onClick={jumpToNotes}
                className="ca-press inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[13px] font-medium text-text-secondary hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
                <span>Note</span>
              </button>
              {syntaxCode && (
                <button
                  type="button"
                  onClick={triggerSyntaxCopy}
                  className="ca-press hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[12.5px] font-medium text-text-secondary hover:text-accent-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                  <span>Copy Syntax</span>
                  <Kbd>c</Kbd>
                </button>
              )}
              <Link
                href={`/explain?q=${encodeURIComponent(firstSyntaxLine)}`}
                className="ca-press inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-accent-bg border border-accent-primary/35 text-[12.5px] font-medium text-accent-primary no-underline hover:no-underline hover:border-accent-primary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                <span>Explain</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>

            {/* Mobile "On this page" Sheet Trigger */}
            <div className="lg:hidden">
              <Sheet open={tocSheetOpen} onOpenChange={setTocSheetOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    className="ca-press inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-section text-[13px] font-medium text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <line x1="8" y1="6" x2="21" y2="6" />
                      <line x1="8" y1="12" x2="21" y2="12" />
                      <line x1="8" y1="18" x2="21" y2="18" />
                      <line x1="3" y1="6" x2="3.01" y2="6" />
                      <line x1="3" y1="12" x2="3.01" y2="12" />
                      <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                    <span>On this page</span>
                  </button>
                </SheetTrigger>
                <SheetContent side="bottom" className="overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>{cmdTitle} — Sections</SheetTitle>
                    <SheetDescription>Jump directly to any documentation section.</SheetDescription>
                  </SheetHeader>
                  <SectionTOC
                    items={tocItems}
                    title="On This Page"
                    onSelect={() => setTocSheetOpen(false)}
                  />
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Syntax Section */}
          {syntaxCode && (
            <section id="sec-syntax" className="mb-10 scroll-mt-28">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="font-display text-[20px] font-medium text-text-primary">Syntax</h2>
                <span className="text-[12px] text-text-muted hidden sm:inline">
                  Click any line in multi-line blocks to highlight
                </span>
              </div>
              <TerminalBlock
                code={syntaxCode}
                title={`${cmdTitle} — usage`}
                isPrimary
                highlightLines={[1]}
                className="my-4"
              />
            </section>
          )}

          {/* Build It Interactive Builder Section */}
          {staticBuilder && (
            <section id="sec-build-it" className="mb-10 scroll-mt-28">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-[20px] font-medium text-text-primary m-0">
                  Build it
                </h2>
                <Link
                  href={`/build/${slug}`}
                  className="text-[12.5px] font-mono text-accent-primary hover:underline"
                >
                  Open full builder &rarr;
                </Link>
              </div>
              <CommandBuilderPanel builder={staticBuilder} commandRecord={command} compact />
            </section>
          )}

          {/* Visualize Scenarios Card */}
          {staticVisuals.length > 0 && (
            <section className="mb-10">
              <div className="ca-card p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
                    Interactive Visualize
                  </span>
                  <Link
                    href="/visualize"
                    className="text-[12px] font-mono text-text-muted hover:text-text-primary"
                  >
                    All visualizers &rarr;
                  </Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {staticVisuals.map((v) => (
                    <Link
                      key={v.id}
                      href={`/visualize/${v.id}`}
                      className="ca-press px-3 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-accent-primary text-[13px] font-mono text-accent-primary no-underline"
                    >
                      {v.title} &rarr;
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Flags Section */}
          {sections['Flags'] && (
            <section id="sec-flags" className="mb-10 scroll-mt-28">
              <h2 className="font-display text-[20px] font-medium text-text-primary mb-3">Flags</h2>
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(sections['Flags']) }}
              />
            </section>
          )}

          {/* Remaining Sections with Callouts & Tabbed TerminalBlock Examples */}
          {orderedSectionNames.map((secName) => {
            const secContent = sections[secName];
            if (!secContent) return null;
            const calloutVariant = CALLOUT_SECTIONS[secName];
            const secId = toSectionId(secName);

            if (calloutVariant) {
              return (
                <section key={secName} id={secId} className="mb-10 scroll-mt-28 max-w-[72ch]">
                  <Callout variant={calloutVariant} title={secName}>
                    <div
                      className="markdown-body"
                      dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(secContent) }}
                    />
                  </Callout>
                </section>
              );
            }

            if (EXAMPLE_CODE_SECTIONS.has(secName)) {
              const blocks = splitMarkdownBlocks(secContent);
              const pairs = secName === 'Examples' ? groupExamplePairs(blocks) : [];

              if (secName === 'Examples' && pairs.length >= 2) {
                const tabItems = [
                  ...pairs.map((pair, idx) => ({
                    id: `ex-${idx + 1}`,
                    label: `Example ${idx + 1}`,
                    content: (
                      <div className="flex flex-col gap-3">
                        <TerminalBlock
                          code={pair.code}
                          language={pair.language}
                          title={`${cmdTitle} — example ${idx + 1}`}
                          highlightLines={[1]}
                        />
                        {pair.caption && (
                          <div
                            className="markdown-body max-w-[72ch]"
                            dangerouslySetInnerHTML={{
                              __html: parseAndSanitizeMarkdown(pair.caption),
                            }}
                          />
                        )}
                      </div>
                    ),
                  })),
                  {
                    id: 'ex-all',
                    label: 'All',
                    badge: pairs.length,
                    content: (
                      <div className="flex flex-col gap-5">
                        {blocks.map((blk, idx) =>
                          blk.type === 'code' ? (
                            <TerminalBlock
                              key={idx}
                              code={blk.content}
                              language={blk.language}
                              title={`${cmdTitle} — example`}
                            />
                          ) : (
                            <div
                              key={idx}
                              className="markdown-body max-w-[72ch]"
                              dangerouslySetInnerHTML={{
                                __html: parseAndSanitizeMarkdown(blk.content),
                              }}
                            />
                          )
                        )}
                      </div>
                    ),
                  },
                ];

                return (
                  <section key={secName} id={secId} className="mb-10 scroll-mt-28">
                    <h2 className="font-display text-[20px] font-medium text-text-primary mb-3">
                      {secName}
                    </h2>
                    <Tabs items={tabItems} ariaLabel={`${cmdTitle} examples`} />
                  </section>
                );
              }

              return (
                <section key={secName} id={secId} className="mb-10 scroll-mt-28">
                  <h2 className="font-display text-[20px] font-medium text-text-primary mb-3">
                    {secName}
                  </h2>
                  <div className="flex flex-col gap-4">
                    {blocks.map((blk, idx) =>
                      blk.type === 'code' ? (
                        <TerminalBlock
                          key={idx}
                          code={blk.content}
                          language={blk.language}
                          title={`${cmdTitle} — ${secName.toLowerCase()}`}
                        />
                      ) : (
                        <div
                          key={idx}
                          className="markdown-body max-w-[72ch]"
                          dangerouslySetInnerHTML={{
                            __html: parseAndSanitizeMarkdown(blk.content),
                          }}
                        />
                      )
                    )}
                  </div>
                </section>
              );
            }

            return (
              <section key={secName} id={secId} className="mb-10 scroll-mt-28 max-w-[72ch]">
                <h2 className="font-display text-[20px] font-medium text-text-primary mb-3">
                  {secName}
                </h2>
                <div
                  className="markdown-body"
                  dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(secContent) }}
                />
              </section>
            );
          })}

          <div id="sec-notes" className="scroll-mt-28">
            <NoteEditor commandSlug={slug} />
          </div>

          {/* Prev / Next Command Navigation within Topic */}
          {(prevCommand || nextCommand) && (
            <nav
              aria-label="Adjacent commands in topic"
              className="mt-10 pt-6 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {prevCommand ? (
                <Card
                  href={`/command/${prevCommand.slug}`}
                  className="ca-press p-4 flex flex-col gap-1"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    &larr; Previous in {frontmatter.category}
                  </span>
                  <span className="font-mono text-[15px] font-medium text-accent-primary">
                    {prevCommand.name}
                  </span>
                </Card>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextCommand && (
                <Card
                  href={`/command/${nextCommand.slug}`}
                  className="ca-press p-4 flex flex-col gap-1 sm:items-end sm:text-right"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    Next in {frontmatter.category} &rarr;
                  </span>
                  <span className="font-mono text-[15px] font-medium text-accent-primary">
                    {nextCommand.name}
                  </span>
                </Card>
              )}
            </nav>
          )}
        </article>

        {/* Right Sticky Rail at 1024px+ */}
        <div className="w-full lg:w-[280px] lg:sticky lg:top-[76px] lg:self-start min-w-0">
          <Card className="p-4 flex flex-col gap-5">
            <div className="hidden lg:block pb-4 border-b border-border-subtle">
              <SectionTOC items={tocItems} />
            </div>

            <RelatedCommandsRail
              relatedCommands={frontmatter.relatedCommands}
              alternatives={frontmatter.alternatives}
            />

            <div className="border-t border-border-subtle pt-4 flex flex-col gap-2 text-[12px] text-text-muted">
              <div>
                Category:{' '}
                <Link
                  href={`/category/${(frontmatter.category || '').split('/')[0]}`}
                  className="text-text-primary capitalize underline underline-offset-2 decoration-border-section hover:text-accent-primary hover:decoration-accent-primary"
                >
                  {frontmatter.category}
                </Link>
              </div>
              {Array.isArray(frontmatter.usedInWorkflows) &&
                frontmatter.usedInWorkflows.length > 0 && (
                  <div className="mt-3">
                    <h3 className="text-[11px] font-medium uppercase tracking-wider text-text-muted mb-2">
                      Used in Workflows
                    </h3>
                    <div className="flex flex-col gap-1.5">
                      {frontmatter.usedInWorkflows.map((wf) => {
                        const wfSlug = typeof wf === 'string' ? wf : wf?.slug;
                        const wfTitle = typeof wf === 'string' ? wf : wf?.title || wf?.slug;
                        if (!wfSlug) return null;
                        return (
                          <Link
                            key={wfSlug}
                            href={`/workflow/${wfSlug}`}
                            className="text-[13px] text-accent-primary hover:underline break-words"
                          >
                            {wfTitle}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

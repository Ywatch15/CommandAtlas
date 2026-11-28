'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import Callout from '@/components/ui/Callout.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { safeJsonLd } from '@commandatlas/shared/security.js';
import { useIndexedDBTask } from '@/lib/db/hooks.js';
import { parseBodySections, extractCodeBlock, parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

function parseNumberedSteps(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const items = [];
  let current = null;

  for (const line of lines) {
    const match = line.match(/^\s*(?:\d+\.|[-*])\s+(.+)$/);
    if (match) {
      if (current) items.push(current.trim());
      current = match[1];
    } else if (current !== null) {
      current += `\n${line}`;
    }
  }
  if (current) items.push(current.trim());
  return items;
}

function splitMarkdownCodeBlocks(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];
  const parts = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(markdown)) !== null) {
    const before = markdown.slice(lastIdx, match.index).trim();
    if (before) parts.push({ kind: 'prose', text: before });
    parts.push({ kind: 'code', language: match[1] || 'bash', code: match[2].trimEnd() });
    lastIdx = regex.lastIndex;
  }

  const tail = markdown.slice(lastIdx).trim();
  if (tail) parts.push({ kind: 'prose', text: tail });
  return parts;
}

export default function HowTaskPageClient({
  slug,
  staticTask,
  staticAllCategories = [],
  relatedTasksMeta = {},
}) {
  const { task, allCategories } = useIndexedDBTask(slug, staticTask, staticAllCategories);

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const record = task || staticTask;
  const fm = record?.frontmatter || {};
  const questionTitle = fm.question || record?.question || slug;
  const primaryCommands = fm.commands || record?.commands || [];
  const relatedTasks = fm.relatedTasks || record?.relatedTasks || [];
  const alsoAsked = fm.alsoAsked || record?.alsoAsked || [];
  const osList = Array.isArray(fm.supportedOS) ? fm.supportedOS : [];
  const diffKey = String(fm.difficulty || 'beginner').toLowerCase();

  const sections = useMemo(() => parseBodySections(record?.body || ''), [record?.body]);

  const shortAnswerRaw = sections['Short answer'] || '';
  const shortAnswerCode = useMemo(() => extractCodeBlock(shortAnswerRaw), [shortAnswerRaw]);
  const shortAnswerProse = useMemo(
    () => shortAnswerRaw.replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/, '').trim(),
    [shortAnswerRaw]
  );

  const stepsItems = useMemo(() => parseNumberedSteps(sections['Steps'] || ''), [sections]);
  const variationBlocks = useMemo(
    () => splitMarkdownCodeBlocks(sections['Variations'] || ''),
    [sections]
  );

  if (!record) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div className="w-full max-w-[760px] mx-auto py-8">
          <EmptyState
            variant="error"
            code="ENOENT"
            title={`Task "${slug}" not found`}
            message="This how-to guide could not be found in static content or local offline task packs."
            actionLabel="Search Answers"
            href="/search"
            secondaryActionLabel="Browse Categories"
            secondaryHref="/categories"
          />
        </div>
      </AppShell>
    );
  }

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: questionTitle,
    description: shortAnswerProse || questionTitle,
    step: stepsItems.map((text, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      text: text.replace(/[`*]/g, ''),
    })),
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: questionTitle,
    articleSection: fm.category || 'how-to',
    keywords: [...alsoAsked, ...primaryCommands].join(', '),
  };

  return (
    <AppShell sidebarItems={sidebarItems}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleSchema) }}
      />

      <div className="w-full max-w-[960px] mx-auto pb-10 flex flex-col gap-6">
        {/* Header */}
        <header className="pb-5 border-b border-border-subtle">
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <Badge variant="accent">How-To Answer</Badge>
            {fm.category && (
              <Link
                href={`/category/${String(fm.category).split('/')[0]}`}
                className="no-underline"
              >
                <Badge className="capitalize hover:border-accent-primary/50">{fm.category}</Badge>
              </Link>
            )}
            {fm.difficulty && (
              <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
                {fm.difficulty}
              </Badge>
            )}
            {osList.map((os) => (
              <Badge key={os} variant="os">
                {os}
              </Badge>
            ))}
            {fm.status === 'draft' && <Badge variant="intermediate">Draft</Badge>}
          </div>

          <h1 className="font-display text-[26px] sm:text-[32px] font-medium tracking-tight text-text-primary leading-tight m-0">
            {questionTitle}
          </h1>

          {/* Linked Command Chips */}
          {primaryCommands.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-text-muted">
                Commands Used:
              </span>
              {primaryCommands.map((cmdSlug, idx) => (
                <Chip key={cmdSlug} href={`/command/${cmdSlug}`} active={idx === 0} mono>
                  <span className="text-accent-primary">$</span>
                  <span>{cmdSlug}</span>
                </Chip>
              ))}
            </div>
          )}
        </header>

        {/* Highlighted Short Answer + TerminalBlock */}
        <section aria-label="Short answer">
          <Card className="p-5 border-accent-primary/45 bg-accent-bg/25 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
                Short Answer
              </span>
              {primaryCommands[0] && (
                <Link
                  href={`/command/${primaryCommands[0]}`}
                  className="text-[12px] font-mono text-accent-primary hover:underline"
                >
                  Open {primaryCommands[0]} ref &rarr;
                </Link>
              )}
            </div>

            {shortAnswerProse && (
              <div
                className="markdown-body text-[14.5px] text-text-primary leading-relaxed max-w-[72ch]"
                dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(shortAnswerProse) }}
              />
            )}

            {shortAnswerCode && (
              <TerminalBlock
                title={primaryCommands[0] ? `${primaryCommands[0]} — quick fix` : 'Quick command'}
                code={shortAnswerCode}
              />
            )}
          </Card>
        </section>

        {/* Numbered Steps */}
        {sections['Steps'] && (
          <section aria-label="Step-by-step instructions" className="flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0">Steps</h2>
            {stepsItems.length > 0 ? (
              <ol className="list-none m-0 p-0 flex flex-col gap-3">
                {stepsItems.map((stepMd, idx) => {
                  const code = extractCodeBlock(stepMd);
                  const prose = stepMd.replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/, '').trim();
                  return (
                    <li key={idx}>
                      <Card className="p-4 flex items-start gap-3.5">
                        <span className="w-7 h-7 rounded-full bg-accent-bg border border-accent-primary/45 text-accent-primary font-mono text-[12.5px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0 flex flex-col gap-2">
                          {prose && (
                            <div
                              className="markdown-body text-[14px] text-text-primary leading-relaxed"
                              dangerouslySetInnerHTML={{
                                __html: parseAndSanitizeMarkdown(prose),
                              }}
                            />
                          )}
                          {code && <TerminalBlock code={code} />}
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <Card className="p-5">
                <div
                  className="markdown-body"
                  dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(sections['Steps']) }}
                />
              </Card>
            )}
          </section>
        )}

        {/* How it works */}
        {sections['How it works'] && (
          <section aria-label="How it works" className="flex flex-col gap-2.5">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0">
              How it works
            </h2>
            <Card className="p-5 max-w-[72ch]">
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(sections['How it works']),
                }}
              />
            </Card>
          </section>
        )}

        {/* Variations */}
        {sections['Variations'] && (
          <section aria-label="Variations" className="flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0">
              Variations
            </h2>
            <Card className="p-5 flex flex-col gap-3">
              {variationBlocks.map((block, i) =>
                block.kind === 'code' ? (
                  <TerminalBlock key={i} code={block.code} language={block.language} />
                ) : (
                  <div
                    key={i}
                    className="markdown-body max-w-[72ch]"
                    dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(block.text) }}
                  />
                )
              )}
            </Card>
          </section>
        )}

        {/* Common mistakes */}
        {sections['Common mistakes'] && (
          <section aria-label="Common mistakes" className="flex flex-col gap-2.5">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0">
              Common mistakes
            </h2>
            <Callout variant="warn" title="Watch out">
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(sections['Common mistakes']),
                }}
              />
            </Callout>
          </section>
        )}

        {/* Related Tasks + See also */}
        {(relatedTasks.length > 0 || sections['See also']) && (
          <section aria-label="Related tasks and references" className="flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-text-primary m-0">See also</h2>

            {relatedTasks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedTasks.map((relSlug) => {
                  const meta = relatedTasksMeta[relSlug];
                  return (
                    <Card
                      key={relSlug}
                      as={Link}
                      href={`/how/${relSlug}`}
                      interactive
                      className="p-4 flex flex-col gap-1 no-underline"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
                        Related Task
                      </span>
                      <span className="text-[14px] font-medium text-text-primary">
                        {meta?.question || relSlug}
                      </span>
                    </Card>
                  );
                })}
              </div>
            )}

            {sections['See also'] && (
              <Card className="p-4 max-w-[72ch]">
                <div
                  className="markdown-body"
                  dangerouslySetInnerHTML={{
                    __html: parseAndSanitizeMarkdown(sections['See also']),
                  }}
                />
              </Card>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}

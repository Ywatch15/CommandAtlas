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
import { useIndexedDBError } from '@/lib/db/hooks.js';
import { parseBodySections, parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  advanced: 'advanced',
};

function parseFixSteps(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const items = [];
  let current = null;

  for (const line of lines) {
    const match = line.match(/^\s*\d+\.\s+(.+)$/);
    if (match) {
      if (current) items.push(current);
      current = { raw: match[1] };
    } else if (current) {
      current.raw += `\n${line}`;
    }
  }
  if (current) items.push(current);

  return items.map((item) => {
    const codeMatch = item.raw.match(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/);
    const code = codeMatch ? codeMatch[2].trimEnd() : '';
    const language = codeMatch ? codeMatch[1] || 'bash' : 'bash';
    const withoutCode = item.raw.replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/, '');
    const outLines = [];
    const proseLines = [];
    for (const l of withoutCode.split('\n')) {
      const trimmed = l.trim();
      if (trimmed.startsWith('>')) {
        outLines.push(trimmed.replace(/^>\s?/, ''));
      } else if (trimmed) {
        proseLines.push(trimmed);
      }
    }
    return {
      prose: proseLines.join(' '),
      code,
      language,
      expectedOutput: outLines.join('\n'),
    };
  });
}

function parseCausesList(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];
  return markdown
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.match(/^\s*(?:\d+\.|[-*])\s+(.+)$/)?.[1]?.trim())
    .filter(Boolean);
}

export default function ErrorPageClient({
  slug,
  staticError,
  staticAllCategories = [],
  relatedTasksMeta = {},
  relatedErrorsMeta = {},
}) {
  const { errorRecord, loading } = useIndexedDBError(slug, staticError, staticAllCategories);

  const fm = errorRecord?.frontmatter || {};
  const titleText = fm.title || errorRecord?.title || slug;
  const tool = fm.tool || errorRecord?.tool || '';
  const category = (fm.category || errorRecord?.category || '').split('/')[0];
  const platforms = fm.platforms || errorRecord?.platforms || [];
  const commands = fm.commands || errorRecord?.commands || [];
  const relatedTasks = fm.relatedTasks || errorRecord?.relatedTasks || [];
  const relatedErrors = fm.relatedErrors || errorRecord?.relatedErrors || [];
  const diffKey = String(fm.difficulty || 'beginner').toLowerCase();

  const sections = useMemo(() => parseBodySections(errorRecord?.body || ''), [errorRecord?.body]);
  const causes = useMemo(() => parseCausesList(sections['Likely causes'] || ''), [sections]);
  const fixSteps = useMemo(() => parseFixSteps(sections['How to fix it'] || ''), [sections]);

  if (loading && !errorRecord) {
    return (
      <AppShell>
        <div
          className="w-full max-w-[900px] mx-auto py-8 flex flex-col gap-4"
          data-testid="ca-error-skeleton"
        >
          <div className="h-24 rounded-lg bg-elevated ca-skeleton-pulse" />
          <div className="h-20 rounded-lg bg-elevated ca-skeleton-pulse" />
          <div className="h-44 rounded-lg bg-elevated ca-skeleton-pulse" />
        </div>
      </AppShell>
    );
  }

  if (!errorRecord) {
    return (
      <AppShell>
        <div className="w-full max-w-[760px] mx-auto py-8">
          <EmptyState
            variant="error"
            code="ENOENT"
            title={`Error "${slug}" not found`}
            message="This error guide could not be found in static content or local offline error packs."
            actionLabel="Decode Another Error"
            href="/search"
            secondaryActionLabel="Home"
            secondaryHref="/"
          />
        </div>
      </AppShell>
    );
  }

  const techArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: titleText,
    description: (sections['What it means'] || titleText).slice(0, 220),
    proficiencyLevel: diffKey,
    about: tool || category,
  };

  return (
    <AppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(techArticleSchema) }}
      />

      <article className="w-full max-w-[900px] mx-auto flex flex-col gap-6">
        <nav aria-label="Breadcrumb" className="text-[12.5px] font-mono text-text-muted flex gap-2">
          <Link href="/" className="hover:text-text-primary">
            Home
          </Link>
          <span>/</span>
          {category && (
            <>
              <Link href={`/category/${category}`} className="hover:text-text-primary">
                {category}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-text-secondary truncate">{slug}</span>
        </nav>

        {/* Terminal-framed Error Title */}
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={DIFF_VARIANT[diffKey] || 'beginner'}>{diffKey}</Badge>
            {tool && <Chip>{tool}</Chip>}
            {platforms.map((p) => (
              <Chip key={p}>{p}</Chip>
            ))}
          </div>

          <h1 className="sr-only">{titleText}</h1>
          <TerminalBlock
            code={titleText}
            language="stderr"
            label={`${tool || 'terminal'} error`}
            copyable
          />
        </header>

        {/* What it means */}
        {sections['What it means'] && (
          <section aria-label="What it means">
            <Callout variant="info" title="What it means">
              <div
                className="text-[14px] leading-relaxed text-text-primary"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(sections['What it means']),
                }}
              />
            </Callout>
          </section>
        )}

        {/* Likely causes */}
        {causes.length > 0 && (
          <section aria-label="Likely causes" className="flex flex-col gap-3">
            <h2 className="font-display text-[19px] font-medium text-text-primary m-0">
              Likely causes
            </h2>
            <Card className="p-4">
              <ol className="m-0 pl-5 flex flex-col gap-2 text-[14px] text-text-primary">
                {causes.map((cause, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(cause) }} />
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        )}

        {/* How to fix it */}
        {fixSteps.length > 0 && (
          <section aria-label="How to fix it" className="flex flex-col gap-3">
            <h2 className="font-display text-[19px] font-medium text-text-primary m-0">
              How to fix it
            </h2>
            <div className="flex flex-col gap-3">
              {fixSteps.map((step, idx) => (
                <Card key={idx} className="p-4 flex flex-col gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-[12px] font-semibold px-2 py-0.5 rounded bg-accent-primary/15 text-accent-primary border border-accent-primary/30">
                      {idx + 1}
                    </span>
                    <div
                      className="text-[14px] text-text-primary leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(step.prose) }}
                    />
                  </div>
                  {step.code && (
                    <TerminalBlock code={step.code} language={step.language} copyable />
                  )}
                  {step.expectedOutput && (
                    <p className="m-0 text-[12.5px] font-mono text-text-secondary border-l-2 border-accent-primary/40 pl-3">
                      {step.expectedOutput}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Optional Platform notes */}
        {sections['Platform notes'] && (
          <section aria-label="Platform notes">
            <Callout variant="tip" title="Platform notes">
              <div
                className="text-[13.5px] leading-relaxed text-text-primary"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(sections['Platform notes']),
                }}
              />
            </Callout>
          </section>
        )}

        {/* Optional Prevent it */}
        {sections['Prevent it'] && (
          <section aria-label="Prevent it">
            <Card className="p-4">
              <h2 className="font-display text-[16px] font-medium text-text-primary mt-0 mb-2">
                Prevent it
              </h2>
              <div
                className="text-[13.5px] leading-relaxed text-text-secondary"
                dangerouslySetInnerHTML={{
                  __html: parseAndSanitizeMarkdown(sections['Prevent it']),
                }}
              />
            </Card>
          </section>
        )}

        {/* Related Commands / Tasks / Errors */}
        {(commands.length > 0 || relatedTasks.length > 0 || relatedErrors.length > 0) && (
          <section aria-label="Related references" className="flex flex-col gap-3">
            <h2 className="font-display text-[18px] font-medium text-text-primary m-0">See also</h2>
            <div className="flex flex-wrap gap-2">
              {commands.map((cmdSlug) => (
                <Link
                  key={cmdSlug}
                  href={`/command/${cmdSlug}`}
                  className="font-mono text-[12.5px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-accent-primary/60 text-text-primary no-underline hover:no-underline"
                >
                  {cmdSlug}
                </Link>
              ))}
              {relatedTasks.map((tSlug) => (
                <Link
                  key={tSlug}
                  href={`/how/${tSlug}`}
                  className="text-[12.5px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-accent-primary/60 text-text-secondary hover:text-text-primary no-underline hover:no-underline"
                >
                  {relatedTasksMeta[tSlug]?.question || tSlug}
                </Link>
              ))}
              {relatedErrors.map((eSlug) => (
                <Link
                  key={eSlug}
                  href={`/errors/${eSlug}`}
                  className="font-mono text-[12.5px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:border-accent-primary/60 text-accent-primary no-underline hover:no-underline"
                >
                  {relatedErrorsMeta[eSlug]?.title || eSlug}
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </AppShell>
  );
}

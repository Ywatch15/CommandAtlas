'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandHeader from '@/components/command/CommandHeader.jsx';
import SyntaxBlock from '@/components/command/SyntaxBlock.jsx';
import BookmarkButton from '@/components/command/BookmarkButton.jsx';
import NoteEditor from '@/components/command/NoteEditor.jsx';
import RelatedCommandsRail from '@/components/command/RelatedCommandsRail.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import SectionTOC from '@/components/ui/SectionTOC.jsx';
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

export default function CommandPageClient({ slug, staticCommand, staticAllCategories }) {
  const { command, allCategories } = useIndexedDBCommand(slug, staticCommand, staticAllCategories);
  const [copyToastVisible, setCopyToastVisible] = useState(false);

  const syntaxPreviewCode = command
    ? extractCodeBlock(parseBodySections(command.body || '')['Syntax'] || '')
    : '';

  useGlobalKeybindings({
    isEnabled: Boolean(syntaxPreviewCode),
    onCopySyntax: () => {
      if (!syntaxPreviewCode) return;
      window.dispatchEvent(new CustomEvent('commandatlas:copy-primary-syntax'));
      setCopyToastVisible(true);
      setTimeout(() => setCopyToastVisible(false), 1800);
    },
  });

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
    active: cat.slug === command?.frontmatter?.category,
  }));

  const { frontmatter = {}, body = '' } = command || {};
  const sections = useMemo(() => parseBodySections(body), [body]);
  const syntaxCode = extractCodeBlock(sections['Syntax'] || '');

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
    if (sections['Flags']) items.push({ id: 'sec-flags', label: 'Flags' });
    for (const name of orderedSectionNames) {
      items.push({ id: toSectionId(name), label: name });
    }
    items.push({ id: 'sec-notes', label: 'Personal Notes' });
    return items;
  }, [syntaxCode, sections, orderedSectionNames]);

  if (!command) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div className="w-full max-w-[1440px] mx-auto text-text-muted">Command not found</div>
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

  return (
    <AppShell sidebarItems={sidebarItems}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(techArticleSchema) }}
      />

      <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-8 items-start">
        {/* Main Documentation Column */}
        <article className="min-w-0 w-full">
          <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-4 mb-2">
            <div className="min-w-0 flex-1">
              <CommandHeader
                name={frontmatter.name || command.name || slug}
                aliases={frontmatter.aliases || frontmatter.alias}
                difficulty={frontmatter.difficulty}
                supportedOS={frontmatter.supportedOS}
                shell={frontmatter.shell}
              />
            </div>
            <div className="shrink-0">
              <BookmarkButton commandSlug={slug} />
            </div>
          </div>

          {/* Syntax Section */}
          {syntaxCode && (
            <section id="sec-syntax" className="mb-10 scroll-mt-20">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="font-display text-[18px] font-medium text-text-primary">Syntax</h2>
                {copyToastVisible && (
                  <span
                    role="status"
                    className="text-[12px] text-accent-primary bg-accent-bg border border-accent-primary/40 rounded px-2 py-0.5"
                  >
                    ✓ Copied syntax (c)
                  </span>
                )}
              </div>
              <SyntaxBlock
                code={syntaxCode}
                title={`${frontmatter.name || slug} — usage`}
                isPrimary
              />
            </section>
          )}

          {/* Flags Section */}
          {sections['Flags'] && (
            <section id="sec-flags" className="mb-10 scroll-mt-20">
              <h2 className="font-display text-[18px] font-medium text-text-primary mb-3">Flags</h2>
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(sections['Flags']) }}
              />
            </section>
          )}

          {/* Remaining Sections with Callouts & TerminalBlock examples */}
          {orderedSectionNames.map((secName) => {
            const secContent = sections[secName];
            if (!secContent) return null;
            const calloutVariant = CALLOUT_SECTIONS[secName];
            const secId = toSectionId(secName);

            if (calloutVariant) {
              return (
                <section key={secName} id={secId} className="mb-10 scroll-mt-20">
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
              return (
                <section key={secName} id={secId} className="mb-10 scroll-mt-20">
                  <h2 className="font-display text-[18px] font-medium text-text-primary mb-3">
                    {secName}
                  </h2>
                  <div className="flex flex-col gap-4">
                    {blocks.map((blk, idx) =>
                      blk.type === 'code' ? (
                        <TerminalBlock
                          key={idx}
                          code={blk.content}
                          language={blk.language}
                          title={`${frontmatter.name || slug} — ${secName.toLowerCase()}`}
                        />
                      ) : (
                        <div
                          key={idx}
                          className="markdown-body"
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
              <section key={secName} id={secId} className="mb-10 scroll-mt-20">
                <h2 className="font-display text-[18px] font-medium text-text-primary mb-3">
                  {secName}
                </h2>
                <div
                  className="markdown-body"
                  dangerouslySetInnerHTML={{ __html: parseAndSanitizeMarkdown(secContent) }}
                />
              </section>
            );
          })}

          <div id="sec-notes" className="scroll-mt-20">
            <NoteEditor commandSlug={slug} />
          </div>
        </article>

        {/* Right Sticky Rail at 1024px+ (stacks cleanly below on mobile/tablet) */}
        <div className="w-full lg:w-[280px] lg:sticky lg:top-6 lg:self-start min-w-0">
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
                  className="text-text-primary capitalize hover:text-accent-primary"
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

'use client';
import { useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import WorkflowStepTimeline from '@/components/workflow/WorkflowStepTimeline.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Card from '@/components/ui/Card.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { safeJsonLd } from '@commandatlas/shared/security.js';
import { useIndexedDBWorkflow } from '@/lib/db/hooks.js';
import { parseBodySections, parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

/**
 * Extracts `### Step N: ...` subsections from `## Workflow Execution` so each
 * timeline step receives its matching TerminalBlock code and explanation prose.
 */
function parseWorkflowStepDetails(body) {
  if (!body || typeof body !== 'string') return [];
  const normalized = body.replace(/\r\n/g, '\n');
  const sections = parseBodySections(normalized);
  const execSection = sections['Workflow Execution'] || normalized;

  const headingRegex = /^###\s+(.+)$/gm;
  const matches = [];
  let match;
  while ((match = headingRegex.exec(execSection)) !== null) {
    matches.push({ title: match[1].trim(), start: match.index, endOfLine: headingRegex.lastIndex });
  }

  return matches.map((m, idx) => {
    const end = idx + 1 < matches.length ? matches[idx + 1].start : execSection.length;
    const rawBlock = execSection.slice(m.endOfLine, end).trim();
    const fenceMatch = rawBlock.match(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/);
    const code = fenceMatch ? fenceMatch[2].trimEnd() : '';
    const language = fenceMatch?.[1] || 'bash';
    const prose = fenceMatch ? rawBlock.replace(fenceMatch[0], '').trim() : rawBlock;

    return {
      title: m.title,
      code,
      language,
      detailsMarkdown: prose,
    };
  });
}

export default function WorkflowPageClient({ slug, staticWorkflow, staticAllCategories }) {
  const { workflow, allCategories } = useIndexedDBWorkflow(
    slug,
    staticWorkflow,
    staticAllCategories
  );

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const record = workflow || staticWorkflow || {};
  const frontmatter = record.frontmatter || {};
  const rawSteps = useMemo(() => frontmatter.steps || [], [frontmatter.steps]);

  const parsedSteps = useMemo(() => {
    const details = parseWorkflowStepDetails(record.body);
    return rawSteps.map((step, idx) => ({
      ...step,
      title: details[idx]?.title || `Step ${idx + 1}: ${step.command}`,
      code: step.code || details[idx]?.code || step.command,
      language: details[idx]?.language || 'bash',
      detailsMarkdown: details[idx]?.detailsMarkdown || '',
    }));
  }, [rawSteps, record.body]);

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: frontmatter.title || slug,
    description: frontmatter.description || `Workflow guide for ${slug}`,
    step: parsedSteps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.title || `Step ${idx + 1}: ${s.command}`,
      text: s.note || `Run command ${s.command}`,
    })),
  };

  const overviewSection = useMemo(() => {
    const sections = parseBodySections(record.body || '');
    return sections['Overview'] ? parseAndSanitizeMarkdown(sections['Overview']) : '';
  }, [record.body]);

  const diffKey = String(frontmatter.difficulty || '').toLowerCase();

  if (!workflow && !staticWorkflow) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div className="w-full max-w-[720px] mx-auto py-8">
          <EmptyState
            variant="error"
            title={`Workflow "${slug}" not found`}
            message="This workflow guide could not be loaded from static content or IndexedDB."
            actionLabel="Browse Workflows"
            href="/workflows"
            secondaryActionLabel="Return Home"
            secondaryHref="/"
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell sidebarItems={sidebarItems}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(howToSchema) }}
      />

      <div className="w-full max-w-[1040px] mx-auto flex flex-col gap-6">
        <header className="pb-5 border-b border-border-subtle">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="accent">Workflow Guide</Badge>
            {frontmatter.category && <Badge className="capitalize">{frontmatter.category}</Badge>}
            {frontmatter.difficulty && (
              <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
                {frontmatter.difficulty}
              </Badge>
            )}
            {frontmatter.estimatedTime && (
              <span className="text-[12px] font-mono text-text-muted ml-1">
                Est. {frontmatter.estimatedTime}
              </span>
            )}
          </div>

          <h1 className="font-display text-[28px] sm:text-[32px] font-medium tracking-tight text-text-primary leading-tight">
            {frontmatter.title || slug}
          </h1>
          {frontmatter.description && (
            <p className="text-[15px] text-text-secondary leading-relaxed max-w-[72ch] mt-2">
              {frontmatter.description}
            </p>
          )}
        </header>

        {overviewSection && (
          <Card className="p-5 max-w-[72ch]">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted mb-2">
              Overview
            </h2>
            <div className="markdown-body" dangerouslySetInnerHTML={{ __html: overviewSection }} />
          </Card>
        )}

        <WorkflowStepTimeline steps={parsedSteps} />
      </div>
    </AppShell>
  );
}

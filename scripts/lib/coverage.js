import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { COVERAGE_THRESHOLDS } from './coverageConfig.js';

/**
 * Counts numbered items, bullet items, or ### subheadings inside a Markdown `## <heading>` section.
 */
export function countSectionItems(body = '', heading) {
  const normalized = String(body).replace(/\r\n/g, '\n');
  const sections = normalized.split(/^## /m);
  const target = sections.find(
    (s) => s.startsWith(`${heading}\n`) || s.startsWith(`${heading} \n`)
  );
  if (!target) return 0;
  const sec = target.slice(target.indexOf('\n') + 1);
  const numbered = (sec.match(/^\d+\.\s+/gm) || []).length;
  const bullets = (sec.match(/^[-*]\s+/gm) || []).length;
  const qHeaders = (sec.match(/^###\s+/gm) || []).length;
  return Math.max(numbered, bullets, qHeaders);
}

/**
 * Loads command slugs referenced by learning paths / courses / sheets.
 */
export async function loadLearningPathCommandSlugs(repoRoot) {
  const out = new Set();
  const lpFile = path.join(repoRoot, 'apps', 'web', 'lib', 'learningPathsData.js');
  if (fs.existsSync(lpFile)) {
    try {
      const mod = await import(pathToFileURL(lpFile).href);
      const paths = mod.STATIC_PATHS || {};
      for (const lp of Object.values(paths)) {
        for (const step of lp.steps || []) {
          if (step.commandRef) out.add(step.commandRef);
        }
      }
    } catch {
      // ignore if unavailable in isolated fixture root
    }
  }
  return out;
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/**
 * Computes the per-command, per-topic, and corpus-wide coverage matrix.
 */
export function computeCoverageMatrix({
  records = [],
  visuals = [],
  learningPathSlugs = new Set(),
  thresholds = COVERAGE_THRESHOLDS,
}) {
  const commands = records.filter((r) => r.type === 'command');
  const tasks = records.filter((r) => r.type === 'task');
  const errors = records.filter((r) => r.type === 'error');
  const builders = records.filter((r) => r.type === 'builder');
  const workflows = records.filter((r) => r.type === 'workflow');
  const courses = records.filter((r) => r.type === 'course' || r.type === 'sheet');

  const cmdMap = new Map(commands.map((c) => [c.slug, c]));

  const taskCounts = new Map();
  for (const t of tasks) {
    for (const s of t.frontmatter?.commands || []) {
      taskCounts.set(s, (taskCounts.get(s) || 0) + 1);
    }
  }

  const errorCounts = new Map();
  for (const e of errors) {
    for (const s of e.frontmatter?.commands || []) {
      errorCounts.set(s, (errorCounts.get(s) || 0) + 1);
    }
  }

  const builderSet = new Set(builders.map((b) => b.frontmatter?.command || b.slug).filter(Boolean));

  const visualCounts = new Map();
  for (const v of visuals) {
    for (const s of v.commands || []) {
      visualCounts.set(s, (visualCounts.get(s) || 0) + 1);
    }
  }

  const workflowCounts = new Map();
  for (const w of workflows) {
    const seenInWf = new Set();
    for (const step of w.frontmatter?.steps || []) {
      if (step?.command && !seenInWf.has(step.command)) {
        seenInWf.add(step.command);
        workflowCounts.set(step.command, (workflowCounts.get(step.command) || 0) + 1);
      }
    }
  }

  const courseSheetSlugs = new Set(learningPathSlugs);
  for (const cs of courses) {
    for (const s of cs.frontmatter?.commands || []) {
      courseSheetSlugs.add(s);
    }
  }

  const inboundCounts = new Map();
  const bidirWarningsBySlug = new Map();

  for (const c of commands) {
    const related = Array.isArray(c.frontmatter?.relatedCommands)
      ? c.frontmatter.relatedCommands
      : [];
    for (const target of related) {
      inboundCounts.set(target, (inboundCounts.get(target) || 0) + 1);
      const targetRec = cmdMap.get(target);
      if (targetRec) {
        const backRelated = new Set([
          ...(targetRec.frontmatter?.relatedCommands || []),
          ...(targetRec.frontmatter?.alternatives || []),
        ]);
        if (!backRelated.has(c.slug)) {
          if (!bidirWarningsBySlug.has(c.slug)) bidirWarningsBySlug.set(c.slug, []);
          bidirWarningsBySlug.get(c.slug).push(target);
        }
      }
    }
  }

  const rows = [];
  const topicBuckets = new Map();

  for (const c of [...commands].sort((a, b) => a.slug.localeCompare(b.slug))) {
    const slug = c.slug;
    const topic = c.frontmatter?.category?.split('/')[0] ?? 'unknown';
    const taskCount = taskCounts.get(slug) || 0;
    const errorCount = errorCounts.get(slug) || 0;
    const hasBuilder = builderSet.has(slug);
    const visualCount = visualCounts.get(slug) || 0;
    const workflowCount = workflowCounts.get(slug) || 0;
    const inLearningPath = courseSheetSlugs.has(slug);
    const interviewCount = countSectionItems(c.body, 'Interview Questions');
    const practiceCount = countSectionItems(c.body, 'Practice Problems');
    const relatedCount = Array.isArray(c.frontmatter?.relatedCommands)
      ? c.frontmatter.relatedCommands.length
      : 0;
    const inboundRelatedCount = inboundCounts.get(slug) || 0;
    const bidirectionalWarnings = bidirWarningsBySlug.get(slug) || [];

    const gaps = [];
    if (interviewCount < thresholds.MIN_INTERVIEW_QUESTIONS) gaps.push('interview');
    if (practiceCount < thresholds.MIN_PRACTICE_PROBLEMS) gaps.push('practice');
    if (thresholds.REQUIRE_PATH_OR_WORKFLOW && workflowCount === 0 && !inLearningPath) {
      gaps.push('orphan');
    }
    if (relatedCount < thresholds.MIN_RELATED_COMMANDS) gaps.push('related');
    if (inboundRelatedCount < thresholds.MIN_INBOUND_RELATED) gaps.push('inbound');

    const warnings = [];
    if (taskCount === 0) warnings.push('no-task');
    if (!hasBuilder) warnings.push('no-builder');
    if (visualCount === 0) warnings.push('no-visual');

    const row = {
      slug,
      name: c.frontmatter?.name || slug,
      topic,
      status: c.frontmatter?.status || 'draft',
      hasTask: taskCount > 0,
      taskCount,
      hasError: errorCount > 0,
      errorCount,
      hasBuilder,
      hasVisual: visualCount > 0,
      visualCount,
      inWorkflow: workflowCount > 0,
      workflowCount,
      inLearningPath,
      interviewCount,
      practiceCount,
      relatedCount,
      inboundRelatedCount,
      bidirectionalWarningCount: bidirectionalWarnings.length,
      bidirectionalWarnings,
      gaps,
      warnings,
      passesGates: gaps.length === 0,
    };
    rows.push(row);

    if (!topicBuckets.has(topic)) {
      topicBuckets.set(topic, {
        topic,
        totalCommands: 0,
        withTask: 0,
        withError: 0,
        withBuilder: 0,
        withVisual: 0,
        inWorkflow: 0,
        inLearningPath: 0,
        meetingInterviewMin: 0,
        meetingPracticeMin: 0,
        meetingRelatedMin: 0,
        withInbound: 0,
        gatePassing: 0,
      });
    }
    const tb = topicBuckets.get(topic);
    tb.totalCommands += 1;
    if (row.hasTask) tb.withTask += 1;
    if (row.hasError) tb.withError += 1;
    if (row.hasBuilder) tb.withBuilder += 1;
    if (row.hasVisual) tb.withVisual += 1;
    if (row.inWorkflow) tb.inWorkflow += 1;
    if (row.inLearningPath) tb.inLearningPath += 1;
    if (row.interviewCount >= thresholds.MIN_INTERVIEW_QUESTIONS) tb.meetingInterviewMin += 1;
    if (row.practiceCount >= thresholds.MIN_PRACTICE_PROBLEMS) tb.meetingPracticeMin += 1;
    if (row.relatedCount >= thresholds.MIN_RELATED_COMMANDS) tb.meetingRelatedMin += 1;
    if (row.inboundRelatedCount >= thresholds.MIN_INBOUND_RELATED) tb.withInbound += 1;
    if (row.passesGates) tb.gatePassing += 1;
  }

  const byTopic = Array.from(topicBuckets.values())
    .sort((a, b) => a.topic.localeCompare(b.topic))
    .map((tb) => ({
      ...tb,
      withTaskPct: pct(tb.withTask, tb.totalCommands),
      withErrorPct: pct(tb.withError, tb.totalCommands),
      withBuilderPct: pct(tb.withBuilder, tb.totalCommands),
      withVisualPct: pct(tb.withVisual, tb.totalCommands),
      inWorkflowPct: pct(tb.inWorkflow, tb.totalCommands),
      inLearningPathPct: pct(tb.inLearningPath, tb.totalCommands),
      gatePassingPct: pct(tb.gatePassing, tb.totalCommands),
    }));

  const total = rows.length;
  const summary = {
    totalCommands: total,
    gatePassing: rows.filter((r) => r.passesGates).length,
    gatePassingPct: pct(rows.filter((r) => r.passesGates).length, total),
    withTask: rows.filter((r) => r.hasTask).length,
    withError: rows.filter((r) => r.hasError).length,
    withBuilder: rows.filter((r) => r.hasBuilder).length,
    withVisual: rows.filter((r) => r.hasVisual).length,
    inWorkflow: rows.filter((r) => r.inWorkflow).length,
    inLearningPath: rows.filter((r) => r.inLearningPath).length,
    gaps: {
      lt3Interview: rows.filter((r) => r.interviewCount < thresholds.MIN_INTERVIEW_QUESTIONS)
        .length,
      lt2Practice: rows.filter((r) => r.practiceCount < thresholds.MIN_PRACTICE_PROBLEMS).length,
      orphan: rows.filter((r) => !r.inWorkflow && !r.inLearningPath).length,
      lt2Related: rows.filter((r) => r.relatedCount < thresholds.MIN_RELATED_COMMANDS).length,
      zeroInbound: rows.filter((r) => r.inboundRelatedCount < thresholds.MIN_INBOUND_RELATED)
        .length,
      noTask: rows.filter((r) => !r.hasTask).length,
      noError: rows.filter((r) => !r.hasError).length,
      noBuilder: rows.filter((r) => !r.hasBuilder).length,
      noVisual: rows.filter((r) => !r.hasVisual).length,
      bidirectionalWarnings: rows.filter((r) => r.bidirectionalWarningCount > 0).length,
    },
  };

  return {
    generatedAt: new Date().toISOString(),
    thresholds,
    summary,
    byTopic,
    commands: rows,
  };
}

/**
 * Evaluates strict coverage gates & warning lists from a computed coverage matrix.
 */
export function evaluateCoverageGates(matrix, { thresholds = COVERAGE_THRESHOLDS } = {}) {
  const failures = [];
  const warnings = {
    noTask: [],
    noBuilder: [],
    noVisual: [],
  };

  for (const row of matrix.commands || []) {
    if (row.interviewCount < thresholds.MIN_INTERVIEW_QUESTIONS) {
      failures.push({
        slug: row.slug,
        rule: 'G01-min-interview',
        message: `${row.slug}: ${row.interviewCount} interview question(s) < ${thresholds.MIN_INTERVIEW_QUESTIONS}`,
      });
    }
    if (row.practiceCount < thresholds.MIN_PRACTICE_PROBLEMS) {
      failures.push({
        slug: row.slug,
        rule: 'G02-min-practice',
        message: `${row.slug}: ${row.practiceCount} practice problem(s) < ${thresholds.MIN_PRACTICE_PROBLEMS}`,
      });
    }
    if (thresholds.REQUIRE_PATH_OR_WORKFLOW && !row.inWorkflow && !row.inLearningPath) {
      failures.push({
        slug: row.slug,
        rule: 'G03-orphan-command',
        message: `${row.slug}: not referenced in any learning path, course, sheet, or workflow`,
      });
    }
    if (row.relatedCount < thresholds.MIN_RELATED_COMMANDS) {
      failures.push({
        slug: row.slug,
        rule: 'G04-min-related',
        message: `${row.slug}: ${row.relatedCount} relatedCommands < ${thresholds.MIN_RELATED_COMMANDS}`,
      });
    }
    if (row.inboundRelatedCount < thresholds.MIN_INBOUND_RELATED) {
      failures.push({
        slug: row.slug,
        rule: 'G05-min-inbound',
        message: `${row.slug}: ${row.inboundRelatedCount} inbound relatedCommands < ${thresholds.MIN_INBOUND_RELATED}`,
      });
    }

    if (!row.hasTask) warnings.noTask.push(row.slug);
    if (!row.hasBuilder) warnings.noBuilder.push(row.slug);
    if (!row.hasVisual) warnings.noVisual.push(row.slug);
  }

  return { failures, warnings };
}

/**
 * Formats the coverage matrix as a readable Markdown report (`generated/coverage.md`).
 */
export function formatCoverageMarkdown(matrix) {
  const { summary, byTopic, commands } = matrix;
  const lines = [
    '# CommandAtlas Content Coverage Matrix',
    '',
    `Generated: ${matrix.generatedAt}`,
    '',
    '## Corpus Summary',
    '',
    '| Metric | Count | % |',
    '|---|---:|---:|',
    `| Total commands | ${summary.totalCommands} | 100% |`,
    `| Gate passing | ${summary.gatePassing} | ${summary.gatePassingPct}% |`,
    `| With tasks | ${summary.withTask} | ${pct(summary.withTask, summary.totalCommands)}% |`,
    `| With errors | ${summary.withError} | ${pct(summary.withError, summary.totalCommands)}% |`,
    `| With builders | ${summary.withBuilder} | ${pct(summary.withBuilder, summary.totalCommands)}% |`,
    `| With visuals | ${summary.withVisual} | ${pct(summary.withVisual, summary.totalCommands)}% |`,
    `| In workflows | ${summary.inWorkflow} | ${pct(summary.inWorkflow, summary.totalCommands)}% |`,
    `| In learning paths | ${summary.inLearningPath} | ${pct(summary.inLearningPath, summary.totalCommands)}% |`,
    '',
    '## Per-Topic Totals & Percentages',
    '',
    '| Topic | Total | Tasks | Errors | Builders | Visuals | Workflows | Paths | Gate Pass |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];

  for (const t of byTopic) {
    lines.push(
      `| ${t.topic} | ${t.totalCommands} | ${t.withTask} (${t.withTaskPct}%) | ${t.withError} (${t.withErrorPct}%) | ${t.withBuilder} (${t.withBuilderPct}%) | ${t.withVisual} (${t.withVisualPct}%) | ${t.inWorkflow} (${t.inWorkflowPct}%) | ${t.inLearningPath} (${t.inLearningPathPct}%) | ${t.gatePassing} (${t.gatePassingPct}%) |`
    );
  }

  lines.push(
    '',
    '## Per-Command Matrix',
    '',
    '| Slug | Topic | Tasks | Errors | Builder | Visual | Workflow | Path | Interview | Practice | Related | Inbound | Bidir Warn |',
    '|---|---|---:|---:|:---:|:---:|:---:|:---:|---:|---:|---:|---:|---:|'
  );

  for (const r of commands) {
    lines.push(
      `| ${r.slug} | ${r.topic} | ${r.taskCount} | ${r.errorCount} | ${r.hasBuilder ? 'yes' : 'no'} | ${r.hasVisual ? r.visualCount : 'no'} | ${r.inWorkflow ? r.workflowCount : 'no'} | ${r.inLearningPath ? 'yes' : 'no'} | ${r.interviewCount} | ${r.practiceCount} | ${r.relatedCount} | ${r.inboundRelatedCount} | ${r.bidirectionalWarningCount} |`
    );
  }

  lines.push('');
  return lines.join('\n');
}

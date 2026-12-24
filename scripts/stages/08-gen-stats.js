/**
 * 08-gen-stats.js — Stage 08: Generate coverage and statistics reports.
 *
 * Emits:
 *   - context.stats
 *   - context.coverage
 *   - generated/coverage.json
 *   - generated/coverage.md
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {
  computeCoverageMatrix,
  evaluateCoverageGates,
  formatCoverageMarkdown,
  loadLearningPathCommandSlugs,
} from '../lib/coverage.js';

export default async function genStats(context, options = {}) {
  const { records, visuals = [], generatedDir, contentDir } = context;

  const commands = records.filter((r) => r.type === 'command');
  const tasks = records.filter((r) => r.type === 'task');
  const errors = records.filter((r) => r.type === 'error');
  const builders = records.filter((r) => r.type === 'builder');
  const workflows = records.filter((r) => r.type === 'workflow');
  const categories = records.filter((r) => r.type === 'category');

  const coverageByTopic = new Map();
  for (const cmd of commands) {
    const topic = cmd.frontmatter.category?.split('/')[0] ?? 'unknown';
    if (!coverageByTopic.has(topic)) {
      coverageByTopic.set(topic, { count: 0, slugs: [] });
    }
    const entry = coverageByTopic.get(topic);
    entry.count++;
    entry.slugs.push(cmd.slug);
  }

  const repoRoot = contentDir ? path.resolve(contentDir, '..') : process.cwd();
  const learningPathSlugs =
    options.learningPathSlugs || (await loadLearningPathCommandSlugs(repoRoot));
  const coverage = computeCoverageMatrix({ records, visuals, learningPathSlugs });
  const gateResult = evaluateCoverageGates(coverage);

  context.coverage = coverage;
  context.coverageGateResult = gateResult;

  if (generatedDir) {
    await fs.mkdir(generatedDir, { recursive: true });
    await fs.writeFile(
      path.join(generatedDir, 'coverage.json'),
      JSON.stringify(coverage, null, 2),
      'utf8'
    );
    await fs.writeFile(
      path.join(generatedDir, 'coverage.md'),
      formatCoverageMarkdown(coverage),
      'utf8'
    );
  }

  context.stats = {
    totalCommands: commands.length,
    totalTasks: tasks.length,
    totalErrors: errors.length,
    totalBuilders: builders.length,
    totalWorkflows: workflows.length,
    totalCategories: categories.length,
    coverageByTopic,
  };

  process.stdout.write(
    ` → ${commands.length} commands, ${tasks.length} tasks, ${errors.length} errors, ${builders.length} builders, ${workflows.length} workflows, ${categories.length} categories`
  );
}

#!/usr/bin/env node
/**
 * new-command.js — Scaffolds a new command Markdown file with all 16 required sections
 * and prints the companion-content checklist.
 *
 * Usage:
 *   npm run new:command -- <topic> <slug>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REQUIRED_COMMAND_SECTIONS, VALID_CATEGORY_SLUGS } from '../packages/shared/constants.js';
import { COVERAGE_THRESHOLDS } from './lib/coverageConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function main() {
  const args = process.argv.slice(2);
  const [topic, slug] = args;

  if (!topic || !slug) {
    console.error('Usage: npm run new:command -- <topic> <slug>');
    process.exit(1);
  }
  if (!VALID_CATEGORY_SLUGS.has(topic)) {
    console.error(
      `Invalid topic "${topic}". Must be one of: ${Array.from(VALID_CATEGORY_SLUGS).join(', ')}`
    );
    process.exit(1);
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    console.error(`Invalid slug "${slug}". Use lowercase ASCII letters, digits, and hyphens only.`);
    process.exit(1);
  }

  const targetDir = path.join(REPO_ROOT, 'content', 'commands', topic);
  const targetFile = path.join(targetDir, `${slug}.md`);
  if (fs.existsSync(targetFile)) {
    console.error(`Command already exists: ${targetFile}`);
    process.exit(1);
  }

  const sectionBlocks = REQUIRED_COMMAND_SECTIONS.map((heading) => {
    if (heading === 'Syntax') {
      return `## ${heading}\n\`\`\`bash\n${slug} [options]\n\`\`\``;
    }
    if (heading === 'Flags') {
      return `## ${heading}\n| Flag | Description |\n|------|-------------|\n| \`-h\` | Show help |`;
    }
    if (heading === 'Examples') {
      return `## ${heading}\n\`\`\`bash\n${slug}\n\`\`\`\n> Basic invocation.`;
    }
    if (heading === 'Interview Questions') {
      const items = Array.from(
        { length: COVERAGE_THRESHOLDS.MIN_INTERVIEW_QUESTIONS },
        (_, i) => `${i + 1}. **Question ${i + 1}?**\n   Answer ${i + 1}.`
      ).join('\n');
      return `## ${heading}\n${items}`;
    }
    if (heading === 'Practice Problems') {
      const items = Array.from(
        { length: COVERAGE_THRESHOLDS.MIN_PRACTICE_PROBLEMS },
        (_, i) => `${i + 1}. Practice task ${i + 1} using \`${slug}\`.`
      ).join('\n');
      return `## ${heading}\n${items}`;
    }
    return `## ${heading}\nTODO: document ${heading.toLowerCase()} for \`${slug}\`.`;
  }).join('\n\n');

  const content = `---
slug: ${slug}
name: ${slug}
category: ${topic}
difficulty: beginner
supportedOS: [linux, macos]
aliases: []
tags: [${topic}]
relatedCommands: []
alternatives: []
status: draft
---

${sectionBlocks}
`;

  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(targetFile, content, 'utf8');

  console.log(`Created ${path.relative(REPO_ROOT, targetFile)}`);
  console.log('\nCompanion content checklist:');
  console.log(
    `  [ ] Add >= ${COVERAGE_THRESHOLDS.MIN_RELATED_COMMANDS} relatedCommands in frontmatter & reciprocal links`
  );
  console.log(
    `  [ ] Fill ${COVERAGE_THRESHOLDS.MIN_INTERVIEW_QUESTIONS}+ Interview Questions and ${COVERAGE_THRESHOLDS.MIN_PRACTICE_PROBLEMS}+ Practice Problems`
  );
  console.log(
    '  [ ] Reference in >= 1 workflow (content/workflows/) or learning path (apps/web/lib/learningPathsData.js)'
  );
  console.log(`  [ ] Optional: add task (content/tasks/${topic}/how-*.md)`);
  console.log(`  [ ] Optional: add error guide (content/errors/${topic}/err-*.md)`);
  console.log(
    `  [ ] Optional: add builder (content/builders/${slug}.md) and visualizer (content/visuals/)`
  );
}

main();

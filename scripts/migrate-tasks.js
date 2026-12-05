import fs from 'fs/promises';
import path from 'path';
import YAML from 'yaml';

const REPO_ROOT = process.cwd();
const COMMANDS_DIR = path.join(REPO_ROOT, 'content', 'commands');
const TASKS_DIR = path.join(REPO_ROOT, 'content', 'tasks');

const ANY_PLATFORM_CATEGORIES = new Set(['git', 'docker', 'kubernetes']);
const ALLOWED_HEADINGS = new Set([
  'Short answer',
  'Steps',
  'Variations',
  'How it works',
  'Common mistakes',
  'See also',
]);

async function walkMarkdownFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkMarkdownFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

async function buildCommandTopicMap() {
  const map = new Map();
  const topicDirs = await fs.readdir(COMMANDS_DIR, { withFileTypes: true });
  for (const topicEntry of topicDirs) {
    if (!topicEntry.isDirectory()) continue;
    const topic = topicEntry.name;
    const topicPath = path.join(COMMANDS_DIR, topic);
    const cmdFiles = await walkMarkdownFiles(topicPath);
    for (const file of cmdFiles) {
      const slug = path.basename(file, '.md');
      if (!map.has(slug)) {
        map.set(slug, topic);
      }
    }
  }
  return map;
}

function splitFrontmatter(raw) {
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return null;
  return {
    fmRaw: match[1],
    body: match[2],
    eol,
  };
}

function parseBodySections(body) {
  const lines = body.split('\n');
  const sections = new Map();
  const unexpected = [];
  let currentHeading = null;
  let currentLines = [];
  let inFence = false;
  let preambleLines = [];

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
    }

    if (!inFence && line.startsWith('## ')) {
      if (currentHeading !== null) {
        sections.set(currentHeading, currentLines.join('\n').trim());
      } else {
        preambleLines = currentLines;
      }
      currentHeading = line.slice(3).trim();
      currentLines = [];
      if (!ALLOWED_HEADINGS.has(currentHeading)) {
        unexpected.push(currentHeading);
      }
    } else {
      currentLines.push(line);
    }
  }

  if (currentHeading !== null) {
    sections.set(currentHeading, currentLines.join('\n').trim());
  }

  const hasNonEmptyPreamble = preambleLines.some((l) => l.trim() !== '');
  return { sections, unexpected, hasNonEmptyPreamble };
}

function prefixUnixCommonMistakes(content) {
  const lines = content.split('\n');
  let inFence = false;
  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (!inFence && line.startsWith('- ') && !line.startsWith('- **Linux and macOS:** ')) {
        return `- **Linux and macOS:** ${line.slice(2)}`;
      }
      return line;
    })
    .join('\n');
}

function rebuildBody(sections, platformType) {
  const parts = [];

  if (sections.has('Short answer')) {
    parts.push(`## Short answer\n${sections.get('Short answer')}`);
  }

  const platformSubheading =
    platformType === 'any' ? '### Any shell' : '### Linux and macOS (bash, zsh)';

  const platformParts = ['## Platforms', platformSubheading];
  platformParts.push(`#### Steps\n${sections.get('Steps')}`);
  if (sections.has('Variations')) {
    platformParts.push(`#### Variations\n${sections.get('Variations')}`);
  }
  parts.push(platformParts.join('\n\n'));

  if (sections.has('How it works')) {
    parts.push(`## How it works\n${sections.get('How it works')}`);
  }

  if (sections.has('Common mistakes')) {
    const mistakes =
      platformType === 'unix'
        ? prefixUnixCommonMistakes(sections.get('Common mistakes'))
        : sections.get('Common mistakes');
    parts.push(`## Common mistakes\n${mistakes}`);
  }

  if (sections.has('See also')) {
    parts.push(`## See also\n${sections.get('See also')}`);
  }

  return `${parts.join('\n\n')}\n`;
}

async function main() {
  const writeMode = process.argv.includes('--write');
  const commandTopicMap = await buildCommandTopicMap();
  const taskFiles = await walkMarkdownFiles(TASKS_DIR);

  const categoryCounts = new Map();
  const platformsCounts = new Map();
  const needsCategory = [];
  const manual = [];
  let changed = 0;
  let skipped = 0;

  for (const filePath of taskFiles) {
    const relPath = path.relative(REPO_ROOT, filePath).replace(/\\/g, '/');
    const raw = await fs.readFile(filePath, 'utf8');
    const split = splitFrontmatter(raw);
    if (!split) {
      manual.push(`${relPath} (missing frontmatter)`);
      continue;
    }

    const doc = YAML.parseDocument(split.fmRaw);
    if (doc.errors.length > 0) {
      manual.push(`${relPath} (yaml parse error)`);
      continue;
    }

    const hasSupportedOS = doc.has('supportedOS');
    if (!hasSupportedOS) {
      skipped += 1;
      continue;
    }

    const { sections, unexpected, hasNonEmptyPreamble } = parseBodySections(split.body);
    if (!sections.has('Steps') || unexpected.length > 0 || hasNonEmptyPreamble) {
      const reasons = [];
      if (!sections.has('Steps')) reasons.push('missing Steps');
      if (unexpected.length > 0) reasons.push(`unexpected headings: ${unexpected.join(', ')}`);
      if (hasNonEmptyPreamble) reasons.push('non-empty preamble');
      manual.push(`${relPath} (${reasons.join('; ')})`);
      continue;
    }

    const commands = doc.get('commands', true)?.toJSON?.() ?? doc.get('commands');
    const firstCmd = Array.isArray(commands) && commands.length > 0 ? String(commands[0]) : null;
    const mappedTopic = firstCmd ? commandTopicMap.get(firstCmd) : null;

    const oldCategory = doc.get('category');
    const newCategory = mappedTopic || oldCategory;
    if (!mappedTopic) {
      needsCategory.push(`${relPath} (commands[0]=${firstCmd ?? 'none'})`);
    }

    const platformValue = ANY_PLATFORM_CATEGORIES.has(newCategory) ? 'any' : 'unix';
    const newPlatforms = [platformValue];

    // Update frontmatter preserving key order, replacing supportedOS with platforms
    doc.set('category', newCategory);
    const seqNode = doc.createNode(newPlatforms);
    seqNode.flow = true;

    const items = doc.contents.items;
    const osIdx = items.findIndex((pair) => pair.key?.value === 'supportedOS');
    if (osIdx !== -1) {
      items[osIdx].key = doc.createNode('platforms');
      items[osIdx].value = seqNode;
    }

    const newFm = doc.toString({ lineWidth: 0 }).trimEnd();
    const newBody = rebuildBody(sections, platformValue);
    const rebuilt = `---\n${newFm}\n---\n\n${newBody}`;
    const finalContent = split.eol === '\r\n' ? rebuilt.replace(/\n/g, '\r\n') : rebuilt;

    categoryCounts.set(newCategory, (categoryCounts.get(newCategory) || 0) + 1);
    platformsCounts.set(platformValue, (platformsCounts.get(platformValue) || 0) + 1);

    if (writeMode) {
      await fs.writeFile(filePath, finalContent, 'utf8');
    }
    changed += 1;
  }

  console.log(`Mode: ${writeMode ? 'WRITE' : 'DRY RUN'}`);
  console.log(`Total scanned: ${taskFiles.length}`);
  console.log(`Files changed: ${changed}`);
  console.log(`Skipped (already migrated): ${skipped}`);
  console.log('\nCounts per category:');
  for (const [cat, count] of [...categoryCounts.entries()].sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    console.log(`  ${cat}: ${count}`);
  }
  console.log('\nCounts per platforms value:');
  for (const [plat, count] of [...platformsCounts.entries()].sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    console.log(`  [${plat}]: ${count}`);
  }
  console.log(`\nneeds-category (${needsCategory.length}):`);
  for (const item of needsCategory) {
    console.log(`  ${item}`);
  }
  console.log(`\nmanual (${manual.length}):`);
  for (const item of manual) {
    console.log(`  ${item}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

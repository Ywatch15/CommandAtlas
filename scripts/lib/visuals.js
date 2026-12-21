import fs from 'node:fs';
import path from 'node:path';
import yaml from 'yaml';
import { hasVisualizerEngine } from '../../apps/web/lib/visualize/registry.js';
import { runVisualScenario } from '../../apps/web/lib/visualize/runner.js';

const VALID_LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const VALID_STATUSES = new Set(['draft', 'published', 'deprecated']);

export function discoverVisualFiles(contentDir) {
  const visualsRoot = path.join(contentDir, 'visuals');
  if (!fs.existsSync(visualsRoot)) return [];
  const out = [];
  for (const entry of fs.readdirSync(visualsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const engineDir = path.join(visualsRoot, entry.name);
    for (const file of fs.readdirSync(engineDir, { withFileTypes: true })) {
      if (file.isFile() && file.name.endsWith('.md')) {
        out.push({
          path: path.join(engineDir, file.name),
          engineFolder: entry.name,
          slug: file.name.replace(/\.md$/, ''),
        });
      }
    }
  }
  return out;
}

export function parseVisualFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${filePath}`);
  }
  const fm = yaml.parse(match[1]) || {};
  return fm;
}

export function validateAndBuildVisuals(contentDir, knownCommandSlugs = new Set()) {
  const files = discoverVisualFiles(contentDir);
  const failures = [];
  const scenarios = [];
  const seenIds = new Set();

  for (const f of files) {
    let fm;
    try {
      fm = parseVisualFile(f.path);
    } catch (err) {
      failures.push({ file: f.path, rule: 'visual-parse', message: err.message });
      continue;
    }

    const push = (rule, message, hint = null) =>
      failures.push({ file: f.path, rule, message, hint });

    if (!fm.id || fm.id !== f.slug) {
      push('R01-visual-id', `Visual id "${fm.id}" must match filename "${f.slug}.md".`);
    }
    if (fm.id && seenIds.has(fm.id)) {
      push('R04-visual-duplicate-id', `Duplicate visual id "${fm.id}".`);
    }
    if (fm.id) seenIds.add(fm.id);

    if (!fm.title) push('R05-visual-required', 'Missing required field "title".');
    if (!fm.summary) push('R05-visual-required', 'Missing required field "summary".');
    if (!VALID_LEVELS.has(fm.level)) {
      push(
        'R06-visual-level',
        `Invalid level "${fm.level}". Must be beginner, intermediate, or advanced.`
      );
    }
    if (!VALID_STATUSES.has(fm.status)) {
      push('R06-visual-status', `Invalid status "${fm.status}".`);
    }

    if (!fm.engine || !hasVisualizerEngine(fm.engine)) {
      push('R08-visual-engine', `Unknown visualizer engine "${fm.engine}".`);
    } else if (fm.engine !== f.engineFolder) {
      push(
        'R08-visual-engine-folder',
        `Engine "${fm.engine}" does not match folder "${f.engineFolder}".`
      );
    }

    if (!Array.isArray(fm.commands) || fm.commands.length === 0) {
      push('R08-visual-commands', 'Visual must reference at least one command slug in commands[].');
    } else if (knownCommandSlugs.size > 0) {
      for (const cmd of fm.commands) {
        if (!knownCommandSlugs.has(cmd)) {
          push('R08-visual-commands', `Unknown command slug "${cmd}" in commands[].`);
        }
      }
    }

    if (!Array.isArray(fm.steps) || fm.steps.length === 0) {
      push('R12-visual-steps', 'Visual must define at least one step in steps[].');
    } else if (hasVisualizerEngine(fm.engine)) {
      try {
        const sim = runVisualScenario(fm);
        scenarios.push({
          ...fm,
          frameCount: sim.frames.length,
        });
      } catch (err) {
        push('R19-visual-sim', `Simulator rejected scenario "${fm.id}": ${err.message}`);
      }
    }
  }

  return { scenarios, failures };
}

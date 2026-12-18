/**
 * 01-discover.js — Stage 01: Discover content files.
 *
 * Input:  context.contentDir (string path to content/)
 * Output: context.files — Array<DiscoveredFile>
 */

import fs from 'fs/promises';
import path from 'path';

/**
 * Discovers one-level-deep topic folders (<baseDir>/<topic>/<slug>.md).
 */
async function discoverTopicScopedFiles(baseDir, type, baseLabel, files, errors) {
  const topicEntries = await safeReadDir(baseDir);
  for (const topicFolder of topicEntries) {
    const topicPath = path.join(baseDir, topicFolder);
    const stat = await fs.stat(topicPath);
    if (!stat.isDirectory()) {
      if (topicFolder !== '.gitkeep') {
        errors.push({
          file: topicPath,
          rule: 'folder-structure',
          message: `Expected a topic folder, found a file directly under content/${baseLabel}/.`,
          hint: `Files must live in content/${baseLabel}/<topic>/<slug>.md — never directly under content/${baseLabel}/.`,
        });
      }
      continue;
    }

    const innerFiles = await safeReadDir(topicPath);
    for (const filename of innerFiles) {
      if (filename === '.gitkeep') continue;
      if (!filename.endsWith('.md')) continue;

      const filePath = path.join(topicPath, filename);
      const fileStat = await fs.stat(filePath);
      if (fileStat.isDirectory()) {
        errors.push({
          file: filePath,
          rule: 'folder-structure',
          message: `Unexpected nested directory inside topic folder '${topicFolder}'.`,
          hint: `Files must not be nested more than one level below their topic folder in content/${baseLabel}/.`,
        });
        continue;
      }

      const slug = filename.replace(/\.md$/, '');
      files.push({ path: filePath, type, slug, folder: topicFolder });
    }
  }
}

/**
 * @param {object} context
 * @param {string} context.contentDir
 * @param {object} _options
 */
export default async function discover(context, _options) {
  const { contentDir } = context;

  const commandsDir = path.join(contentDir, 'commands');
  const tasksDir = path.join(contentDir, 'tasks');
  const errorsDir = path.join(contentDir, 'errors');
  const buildersDir = path.join(contentDir, 'builders');
  const workflowsDir = path.join(contentDir, 'workflows');
  const categoriesDir = path.join(contentDir, 'categories');

  const files = [];
  const errors = [];

  await discoverTopicScopedFiles(commandsDir, 'command', 'commands', files, errors);
  await discoverTopicScopedFiles(tasksDir, 'task', 'tasks', files, errors);
  await discoverTopicScopedFiles(errorsDir, 'error', 'errors', files, errors);

  // ── Discover workflows ─────────────────────────────────────────────────────
  const workflowFiles = await safeReadDir(workflowsDir);
  for (const filename of workflowFiles) {
    if (filename === '.gitkeep') continue;
    if (!filename.endsWith('.md')) continue;

    const filePath = path.join(workflowsDir, filename);
    const fileStat = await fs.stat(filePath);
    if (fileStat.isDirectory()) {
      errors.push({
        file: filePath,
        rule: 'folder-structure',
        message: `Workflows must be flat under content/workflows/ — no sub-folders allowed.`,
        hint: 'CONTENT_GUIDELINES.md §3: workflows are inherently cross-topic and never sub-foldered.',
      });
      continue;
    }

    const slug = filename.replace(/\.md$/, '');
    files.push({ path: filePath, type: 'workflow', slug, folder: null });
  }

  // ── Discover builders ──────────────────────────────────────────────────────
  const builderFiles = await safeReadDir(buildersDir);
  for (const filename of builderFiles) {
    if (filename === '.gitkeep') continue;
    if (!filename.endsWith('.md')) continue;

    const filePath = path.join(buildersDir, filename);
    const fileStat = await fs.stat(filePath);
    if (fileStat.isDirectory()) {
      errors.push({
        file: filePath,
        rule: 'folder-structure',
        message: 'Builders must be flat under content/builders/ — no sub-folders allowed.',
        hint: 'Place builder files directly at content/builders/<command-slug>.md.',
      });
      continue;
    }

    const slug = filename.replace(/\.md$/, '');
    files.push({ path: filePath, type: 'builder', slug, folder: null });
  }

  // ── Discover categories ────────────────────────────────────────────────────
  const categoryFiles = await safeReadDir(categoriesDir);
  for (const filename of categoryFiles) {
    if (filename === '.gitkeep') continue;
    if (!filename.endsWith('.md')) continue;

    const filePath = path.join(categoriesDir, filename);
    const slug = filename.replace(/\.md$/, '');
    files.push({ path: filePath, type: 'category', slug, folder: null });
  }

  if (errors.length > 0) {
    const err = new Error('Folder structure errors found during discovery.');
    err.isValidationError = true;
    err.failures = errors;
    throw err;
  }

  context.files = files;

  const commandCount = files.filter((f) => f.type === 'command').length;
  const taskCount = files.filter((f) => f.type === 'task').length;
  const errorCount = files.filter((f) => f.type === 'error').length;
  const workflowCount = files.filter((f) => f.type === 'workflow').length;
  const categoryCount = files.filter((f) => f.type === 'category').length;

  process.stdout.write(
    ` → ${commandCount} command(s), ${taskCount} task(s), ${errorCount} error(s), ${workflowCount} workflow(s), ${categoryCount} categor${categoryCount === 1 ? 'y' : 'ies'}`
  );
}

async function safeReadDir(dirPath) {
  try {
    return await fs.readdir(dirPath);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

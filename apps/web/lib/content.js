import fs from 'fs/promises';
import path from 'path';

// Both SSG and IndexedDB derive from generated/packs/*.json (ARCHITECTURE.md §3)
async function getBasePaths() {
  const publicManifest = path.resolve(process.cwd(), 'public', 'manifests', 'latest.json');
  try {
    await fs.access(publicManifest);
    return {
      packsDir: path.resolve(process.cwd(), 'public', 'packs', 'commands'),
      taskPacksDir: path.resolve(process.cwd(), 'public', 'packs', 'tasks'),
      errorPacksDir: path.resolve(process.cwd(), 'public', 'packs', 'errors'),
      builderPacksDir: path.resolve(process.cwd(), 'public', 'packs', 'builders'),
      manifestPath: publicManifest,
    };
  } catch {
    const rootGenerated = path.resolve(process.cwd(), '..', '..', 'generated');
    return {
      packsDir: path.join(rootGenerated, 'packs', 'commands'),
      taskPacksDir: path.join(rootGenerated, 'packs', 'tasks'),
      errorPacksDir: path.join(rootGenerated, 'packs', 'errors'),
      builderPacksDir: path.join(rootGenerated, 'packs', 'builders'),
      manifestPath: path.join(rootGenerated, 'manifests', 'latest.json'),
    };
  }
}

async function loadAllPacks() {
  try {
    const { packsDir, manifestPath } = await getBasePaths();
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8'));
    const packs = [];
    for (const entry of manifest.packs || []) {
      const packPath = path.join(packsDir, `${entry.packId}.json`);
      const packData = JSON.parse(await fs.readFile(packPath, 'utf-8'));
      packs.push(packData);
    }
    return packs;
  } catch {
    return [];
  }
}

async function loadAllTaskPacks() {
  try {
    const { taskPacksDir, manifestPath } = await getBasePaths();
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8'));
    const packs = [];
    for (const entry of manifest.taskPacks || []) {
      const packPath = path.join(taskPacksDir, `${entry.packId}.json`);
      try {
        const packData = JSON.parse(await fs.readFile(packPath, 'utf-8'));
        packs.push(packData);
      } catch {
        // Task pack missing
      }
    }
    return packs;
  } catch {
    return [];
  }
}

export async function getAllCommands() {
  const packs = await loadAllPacks();
  const commands = [];
  for (const pack of packs) {
    for (const cmd of pack.commands || []) {
      commands.push(cmd);
    }
  }
  return commands;
}

export async function getCommandBySlug(slug) {
  const commands = await getAllCommands();
  return commands.find((c) => c.slug === slug) || null;
}

export async function getAllCategories() {
  const packs = await loadAllPacks();
  const categories = [];
  const seen = new Set();
  for (const pack of packs) {
    for (const cat of pack.categories || []) {
      if (!seen.has(cat.slug)) {
        seen.add(cat.slug);
        categories.push(cat);
      }
    }
  }
  return categories;
}

export async function getCategoryBySlug(slug) {
  const categories = await getAllCategories();
  return categories.find((c) => c.slug === slug) || null;
}

export async function getAllWorkflows() {
  const packs = await loadAllPacks();
  const workflows = [];
  const seen = new Set();
  for (const pack of packs) {
    for (const wf of pack.workflows || []) {
      if (!seen.has(wf.slug)) {
        seen.add(wf.slug);
        workflows.push(wf);
      }
    }
  }
  return workflows;
}

export async function getWorkflowBySlug(slug) {
  const workflows = await getAllWorkflows();
  return workflows.find((w) => w.slug === slug) || null;
}

export async function getAllTasks() {
  const packs = await loadAllTaskPacks();
  const tasks = [];
  const seen = new Set();
  for (const pack of packs) {
    for (const task of pack.tasks || []) {
      if (!seen.has(task.slug)) {
        seen.add(task.slug);
        tasks.push(task);
      }
    }
  }
  return tasks.sort((a, b) => a.slug.localeCompare(b.slug));
}

export async function getTaskBySlug(slug) {
  const tasks = await getAllTasks();
  return tasks.find((t) => t.slug === slug) || null;
}

async function loadAllErrorPacks() {
  try {
    const { errorPacksDir, manifestPath } = await getBasePaths();
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8'));
    const packs = [];
    for (const entry of manifest.errorPacks || []) {
      const packPath = path.join(errorPacksDir, `${entry.packId}.json`);
      try {
        const packData = JSON.parse(await fs.readFile(packPath, 'utf-8'));
        packs.push(packData);
      } catch {
        // Error pack missing
      }
    }
    return packs;
  } catch {
    return [];
  }
}

export async function getAllErrors() {
  const packs = await loadAllErrorPacks();
  const errors = [];
  const seen = new Set();
  for (const pack of packs) {
    for (const errRec of pack.errors || []) {
      if (!seen.has(errRec.slug)) {
        seen.add(errRec.slug);
        errors.push(errRec);
      }
    }
  }
  return errors.sort((a, b) => a.slug.localeCompare(b.slug));
}

export async function getErrorBySlug(slug) {
  const errors = await getAllErrors();
  return errors.find((e) => e.slug === slug) || null;
}

async function loadAllBuilderPacks() {
  try {
    const { builderPacksDir, manifestPath } = await getBasePaths();
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8'));
    const packs = [];
    for (const entry of manifest.builderPacks || []) {
      const packPath = path.join(builderPacksDir, `${entry.packId}.json`);
      try {
        const packData = JSON.parse(await fs.readFile(packPath, 'utf-8'));
        packs.push(packData);
      } catch {
        // Builder pack missing
      }
    }
    return packs;
  } catch {
    return [];
  }
}

export async function getAllBuilders() {
  const packs = await loadAllBuilderPacks();
  const builders = [];
  const seen = new Set();
  for (const pack of packs) {
    for (const b of pack.builders || []) {
      const slug = b.command || b.slug;
      if (!seen.has(slug)) {
        seen.add(slug);
        builders.push(b);
      }
    }
  }
  return builders.sort((a, b) => (a.command || '').localeCompare(b.command || ''));
}

export async function getBuilderByCommand(slug) {
  const builders = await getAllBuilders();
  return builders.find((b) => (b.command || b.slug) === slug) || null;
}

export async function getAtlasData() {
  try {
    const publicAtlas = path.resolve(process.cwd(), 'public', 'atlas.json');
    try {
      const raw = await fs.readFile(publicAtlas, 'utf-8');
      return JSON.parse(raw);
    } catch {
      const rootAtlas = path.resolve(process.cwd(), '..', '..', 'generated', 'atlas.json');
      const raw = await fs.readFile(rootAtlas, 'utf-8');
      return JSON.parse(raw);
    }
  } catch {
    return { width: 840, height: 540, nodes: [], edges: [], badges: [] };
  }
}

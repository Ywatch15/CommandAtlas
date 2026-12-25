import fs from 'node:fs';
import path from 'node:path';

function findRoadmapsDir() {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'packs', 'roadmaps'),
    path.resolve(process.cwd(), '..', '..', 'generated', 'packs', 'roadmaps'),
    path.resolve(process.cwd(), 'generated', 'packs', 'roadmaps'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.json'))) return dir;
  }
  return null;
}

export function loadRoadmapsIndex() {
  const dir = findRoadmapsDir();
  if (!dir) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
    return Array.isArray(raw.roadmaps) ? raw.roadmaps : [];
  } catch {
    return [];
  }
}

export function loadRoadmapBySlug(slug) {
  const dir = findRoadmapsDir();
  if (!dir || !slug) return null;
  const safeSlug = String(slug).replace(/[^a-z0-9-]/gi, '');
  const filePath = path.join(dir, `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function loadAllPublishedRoadmaps() {
  const index = loadRoadmapsIndex();
  const list = [];
  for (const entry of index) {
    if (entry.comingSoon) continue;
    const full = loadRoadmapBySlug(entry.slug);
    if (full) list.push(full);
  }
  return list;
}

/**
 * Returns roadmaps containing a given command slug (for "Part of:" chips).
 */
export function getRoadmapsForCommand(commandSlug) {
  if (!commandSlug) return [];
  const all = loadAllPublishedRoadmaps();
  const matches = [];
  for (const rm of all) {
    const has = (rm.nodes || []).some((n) =>
      (n.items || []).some((it) => it.type === 'command' && it.ref === commandSlug)
    );
    if (has) matches.push({ slug: rm.slug, title: rm.title });
  }
  return matches;
}

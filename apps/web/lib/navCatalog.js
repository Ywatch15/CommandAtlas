import fs from 'fs/promises';
import path from 'path';

function summarizeDescription(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const firstSentence = cleaned.split(/\.\s+/)[0].replace(/\.$/, '').trim();
  return firstSentence;
}

async function readCategoryTreeJson() {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'packs', 'categories', 'category-tree.json'),
    path.resolve(
      process.cwd(),
      'apps',
      'web',
      'public',
      'packs',
      'categories',
      'category-tree.json'
    ),
    path.resolve(
      process.cwd(),
      '..',
      '..',
      'generated',
      'packs',
      'categories',
      'category-tree.json'
    ),
    path.resolve(process.cwd(), 'generated', 'packs', 'categories', 'category-tree.json'),
  ];

  for (const candidate of candidates) {
    try {
      const raw = await fs.readFile(candidate, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.roots) && parsed.roots.length > 0) {
        return parsed.roots;
      }
    } catch {
      // try next path
    }
  }
  return null;
}

function parseFrontmatterField(raw, key) {
  const match = raw.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!match) return '';
  return match[1].trim().replace(/^['"]|['"]$/g, '');
}

async function readContentCategoriesFallback() {
  const candidates = [
    path.resolve(process.cwd(), '..', '..', 'content', 'categories'),
    path.resolve(process.cwd(), 'content', 'categories'),
  ];

  for (const dir of candidates) {
    try {
      const entries = await fs.readdir(dir);
      const mdFiles = entries.filter((f) => f.endsWith('.md')).sort();
      if (mdFiles.length === 0) continue;

      const items = await Promise.all(
        mdFiles.map(async (file) => {
          const slug = file.replace(/\.md$/, '');
          const raw = await fs.readFile(path.join(dir, file), 'utf8');
          const name = parseFrontmatterField(raw, 'name') || slug;
          const description = parseFrontmatterField(raw, 'description');
          const orderNum = parseInt(parseFrontmatterField(raw, 'order'), 10);
          return {
            slug,
            name,
            commandCount: 0,
            description: summarizeDescription(description),
            order: Number.isFinite(orderNum) ? orderNum : 99,
          };
        })
      );

      items.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
      return items.map(({ slug, name, commandCount, description }) => ({
        slug,
        name,
        commandCount,
        description,
      }));
    } catch {
      // try next path
    }
  }
  return [];
}

/**
 * Loads generated category metadata (`category-tree.json`) on the server so
 * the desktop Browse mega-menu stays offline-ready without client fetches or hardcoding.
 */
export async function loadNavCatalog() {
  const roots = await readCategoryTreeJson();
  const categories = roots
    ? [...roots]
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug))
        .map((cat) => ({
          slug: cat.slug,
          name: cat.name || cat.slug,
          commandCount: typeof cat.commandCount === 'number' ? cat.commandCount : 0,
          description: summarizeDescription(cat.description),
        }))
    : await readContentCategoriesFallback();

  const totalTopics = categories.length;
  const totalCommands = categories.reduce((sum, cat) => sum + (cat.commandCount || 0), 0);

  return {
    categories,
    totalTopics,
    totalCommands,
  };
}

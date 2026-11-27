import { getAllCategories, getAllCommands } from '@/lib/content.js';
import HomePageClient from './HomePageClient.jsx';

const MOST_USED_SLUGS = [
  'grep',
  'find',
  'chmod',
  'ps',
  'curl',
  'docker-run',
  'git-rebase',
  'kubectl-get',
];

export default async function HomePage() {
  const [staticAllCategories, allCommands] = await Promise.all([
    getAllCategories(),
    getAllCommands(),
  ]);

  const categoryCounts = {};
  const bySlug = new Map();

  for (const cmd of allCommands) {
    if (cmd.slug) bySlug.set(cmd.slug, cmd);
    const catKey = (cmd.frontmatter?.category || cmd.category || '').split('/')[0];
    if (catKey) {
      categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;
    }
  }

  const mostUsedCommands = MOST_USED_SLUGS.map((slug) => bySlug.get(slug))
    .filter(Boolean)
    .map((cmd) => ({
      slug: cmd.slug,
      name: cmd.frontmatter?.name || cmd.name || cmd.slug,
      difficulty: cmd.frontmatter?.difficulty || 'intermediate',
      category: (cmd.frontmatter?.category || cmd.category || '').split('/')[0],
    }));

  return (
    <HomePageClient
      staticAllCategories={staticAllCategories}
      categoryCounts={categoryCounts}
      mostUsedCommands={mostUsedCommands}
    />
  );
}

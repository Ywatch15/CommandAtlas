import { getAllCategories, getAllCommands } from '@/lib/content.js';
import { parseBodySections, extractCodeBlock } from '@/lib/markdown.js';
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

const DAILY_CURATED_SLUGS = [
  'grep',
  'find',
  'awk',
  'sed',
  'chmod',
  'curl',
  'jq',
  'xargs',
  'tmux',
  'rsync',
  'ssh',
  'journalctl',
  'lsof',
  'ss',
  'tar',
  'git-rebase',
  'git-bisect',
  'git-cherry-pick',
  'docker-run',
  'docker-compose',
  'kubectl-get',
  'kubectl-logs',
  'ps',
  'top',
  'kill',
  'df',
  'du',
  'crontab',
  'systemctl',
  'tcpdump',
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

  const curatedPool = DAILY_CURATED_SLUGS.map((slug) => bySlug.get(slug)).filter(Boolean);
  const dailySource = curatedPool.length > 0 ? curatedPool : allCommands.slice(0, 30);

  const dailyCuratedPool = dailySource.map((cmd) => {
    const sections = parseBodySections(cmd.body || '');
    const snippet =
      extractCodeBlock(sections['Examples'] || '') ||
      extractCodeBlock(sections['Syntax'] || '') ||
      `${cmd.frontmatter?.name || cmd.slug} --help`;
    return {
      slug: cmd.slug,
      name: cmd.frontmatter?.name || cmd.name || cmd.slug,
      category: (cmd.frontmatter?.category || cmd.category || '').split('/')[0],
      difficulty: (cmd.frontmatter?.difficulty || 'intermediate').toLowerCase(),
      summary:
        cmd.frontmatter?.summary || `Curated reference for ${cmd.frontmatter?.name || cmd.slug}.`,
      snippet: snippet.split('\n').slice(0, 3).join('\n'),
    };
  });

  return (
    <HomePageClient
      staticAllCategories={staticAllCategories}
      categoryCounts={categoryCounts}
      mostUsedCommands={mostUsedCommands}
      dailyCuratedPool={dailyCuratedPool}
    />
  );
}

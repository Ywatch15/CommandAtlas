import { getAllCategories, getAllCommands } from '@/lib/content.js';
import CategoriesPageClient from './CategoriesPageClient.jsx';

export const metadata = {
  title: 'Command Categories — CommandAtlas',
  description:
    'Browse all 21 terminal command domains grouped by Shell & OS, Containers, Networking, Text Processing, and Cloud & DevOps.',
};

export default async function CategoriesPage() {
  const [staticAllCategories, allCommands] = await Promise.all([
    getAllCategories(),
    getAllCommands(),
  ]);

  const categoryCounts = {};
  for (const cmd of allCommands) {
    const catKey = (cmd.frontmatter?.category || cmd.category || '').split('/')[0];
    if (catKey) {
      categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;
    }
  }

  return (
    <CategoriesPageClient
      staticAllCategories={staticAllCategories}
      categoryCounts={categoryCounts}
    />
  );
}

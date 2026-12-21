import {
  getAllCommands,
  getCommandBySlug,
  getAllCategories,
  getBuilderByCommand,
} from '@/lib/content.js';
import { getVisualScenariosForCommand } from '@/lib/content/visuals.js';
import CommandPageClient from './CommandPageClient.jsx';

export async function generateStaticParams() {
  const commands = await getAllCommands();
  return commands.map((cmd) => ({
    slug: cmd.slug,
  }));
}

export default async function CommandPage({ params }) {
  const { slug } = params;
  const [allCommands, staticBuilder, staticAllCategories] = await Promise.all([
    getAllCommands(),
    getBuilderByCommand(slug),
    getAllCategories(),
  ]);
  const staticCommand = allCommands.find((c) => c.slug === slug) || (await getCommandBySlug(slug));
  const staticVisuals = getVisualScenariosForCommand(slug);

  let prevCommand = null;
  let nextCommand = null;

  if (staticCommand) {
    const topicSlug = (staticCommand.category || staticCommand.frontmatter?.category || '').split(
      '/'
    )[0];
    const siblingList = allCommands
      .filter((c) => (c.category || c.frontmatter?.category || '').split('/')[0] === topicSlug)
      .sort((a, b) => {
        const nameA = (a.frontmatter?.name || a.name || a.slug).toLowerCase();
        const nameB = (b.frontmatter?.name || b.name || b.slug).toLowerCase();
        return nameA.localeCompare(nameB);
      });

    const idx = siblingList.findIndex((c) => c.slug === slug);
    if (idx > 0) {
      const p = siblingList[idx - 1];
      prevCommand = { slug: p.slug, name: p.frontmatter?.name || p.name || p.slug };
    }
    if (idx >= 0 && idx < siblingList.length - 1) {
      const n = siblingList[idx + 1];
      nextCommand = { slug: n.slug, name: n.frontmatter?.name || n.name || n.slug };
    }
  }

  return (
    <CommandPageClient
      slug={slug}
      staticCommand={staticCommand}
      staticAllCategories={staticAllCategories}
      staticBuilder={staticBuilder}
      staticVisuals={staticVisuals}
      prevCommand={prevCommand}
      nextCommand={nextCommand}
    />
  );
}

import { getAllCommands, getAllCategories } from '@/lib/content.js';
import { toLeanCommandEntry } from '@/lib/explain/deconstructor.js';
import ExplainPageClient from './ExplainPageClient.jsx';

export const metadata = {
  title: 'Explain Command — CommandAtlas',
  description:
    'Deconstruct shell pipelines, flags, and chained one-liners locally against the CommandAtlas command dataset.',
};

export default async function ExplainPage() {
  const [rawCommands, staticAllCategories] = await Promise.all([
    getAllCommands(),
    getAllCategories(),
  ]);

  // Extract only the lean fields + parsed flag tables needed by the deconstructor
  const staticCommandsIndex = rawCommands.map(toLeanCommandEntry);

  return (
    <ExplainPageClient
      staticCommandsIndex={staticCommandsIndex}
      staticAllCategories={staticAllCategories}
    />
  );
}

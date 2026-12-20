import { getAllBuilders } from '@/lib/content.js';
import BuildIndexClient from './BuildIndexClient.jsx';

export const metadata = {
  title: 'Command Builder — CommandAtlas',
  description:
    'Build multi-flag CLI commands interactively with live token explanations and offline presets.',
};

export default async function BuildIndexPage() {
  const builders = await getAllBuilders();
  return <BuildIndexClient staticBuilders={builders} />;
}

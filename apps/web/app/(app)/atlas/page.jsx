import { getAtlasData } from '@/lib/content.js';
import AtlasClient from './AtlasClient.jsx';

export const metadata = {
  title: 'Mastery Atlas — CommandAtlas',
  description:
    'Interactive constellation map of all 21 CLI topics, per-topic mastery breakdown, streak with freeze, and offline badges.',
};

export default async function AtlasPage() {
  const atlasData = await getAtlasData();
  return <AtlasClient atlasData={atlasData} />;
}

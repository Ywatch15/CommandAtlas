import { getAllCategories } from '@/lib/content.js';
import SettingsPageClient from './SettingsPageClient.jsx';

export const metadata = {
  title: 'Settings — CommandAtlas',
  robots: {
    index: false,
    follow: true,
  },
};

export default async function SettingsPage() {
  const staticAllCategories = await getAllCategories();
  return <SettingsPageClient staticAllCategories={staticAllCategories} />;
}

import OfflinePageClient from './OfflinePageClient.jsx';

export const metadata = {
  title: 'Offline — CommandAtlas',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return <OfflinePageClient />;
}

import { getAllCategories } from '@/lib/content.js';
import { prisma } from '@/lib/prisma.js';
import ZeroResultsClient from './ZeroResultsClient.jsx';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Zero-Result Query Insights — CommandAtlas Maintainers',
  robots: { index: false, follow: false },
};

export default async function ZeroResultsAnalyticsPage() {
  const staticAllCategories = await getAllCategories();
  let dbQueries = [];
  try {
    const rows = await prisma.zeroResultQuery.findMany({
      orderBy: { count: 'desc' },
      take: 100,
    });
    dbQueries = rows.map((r) => ({
      queryText: r.queryText,
      count: r.count,
      lastQueriedAt: r.lastQueriedAt ? r.lastQueriedAt.toISOString() : null,
    }));
  } catch {
    // DB unavailable during build/offline
  }

  return <ZeroResultsClient staticAllCategories={staticAllCategories} dbQueries={dbQueries} />;
}

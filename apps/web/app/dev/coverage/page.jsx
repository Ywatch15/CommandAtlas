import fs from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import CoverageClient from './CoverageClient.jsx';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Content Coverage Matrix — CommandAtlas',
  description: 'Internal maintainer content coverage matrix (excluded from sitemap).',
  robots: {
    index: false,
    follow: false,
  },
};

function loadCoverageJson() {
  const candidates = [
    path.resolve(process.cwd(), '../../generated/coverage.json'),
    path.resolve(process.cwd(), 'generated/coverage.json'),
    path.resolve(process.cwd(), 'public/coverage.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export default function DevCoveragePage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }
  const coverage = loadCoverageJson();
  return <CoverageClient coverage={coverage} />;
}


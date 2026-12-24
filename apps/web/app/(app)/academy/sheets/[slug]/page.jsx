import { notFound } from 'next/navigation';
import { getSheetBySlug, loadAcademyData } from '@/lib/academy/data.js';
import SheetPageClient from './SheetPageClient.jsx';

export function generateStaticParams() {
  const data = loadAcademyData();
  return (data.sheets || []).map((s) => ({ slug: s.slug }));
}

export default function SheetPage({ params }) {
  const sheet = getSheetBySlug(params.slug);
  if (!sheet) notFound();
  return <SheetPageClient sheet={sheet} />;
}

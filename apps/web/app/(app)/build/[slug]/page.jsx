import { notFound } from 'next/navigation';
import { getAllBuilders, getBuilderByCommand, getCommandBySlug } from '@/lib/content.js';
import { safeJsonLd } from '@commandatlas/shared/security.js';
import BuilderPageClient from './BuilderPageClient.jsx';

export async function generateStaticParams() {
  const builders = await getAllBuilders();
  return builders.map((b) => ({ slug: b.command || b.slug }));
}

export async function generateMetadata({ params }) {
  const builder = await getBuilderByCommand(params.slug);
  if (!builder) return { title: 'Command Builder — CommandAtlas' };
  return {
    title: `${builder.base} Command Builder — CommandAtlas`,
    description: `Build ${builder.base} commands interactively with live token explanations and offline presets.`,
  };
}

export default async function BuildCommandPage({ params }) {
  const { slug } = params;
  const [builder, commandRecord] = await Promise.all([
    getBuilderByCommand(slug),
    getCommandBySlug(slug),
  ]);

  if (!builder) {
    notFound();
  }

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `${builder.base} Command Builder`,
    description: `Interactive deterministic command builder for ${builder.base}.`,
    url: `https://commandatlas.dev/build/${slug}`,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <BuilderPageClient slug={slug} staticBuilder={builder} commandRecord={commandRecord} />
    </>
  );
}

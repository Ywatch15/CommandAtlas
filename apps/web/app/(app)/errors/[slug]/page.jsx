import { notFound } from 'next/navigation';
import { getAllErrors, getErrorBySlug, getAllCategories, getAllTasks } from '@/lib/content.js';
import ErrorPageClient from './ErrorPageClient.jsx';

export async function generateStaticParams() {
  const errors = await getAllErrors();
  return errors.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = params;
  const errRec = await getErrorBySlug(slug);
  if (!errRec) return { title: 'Error Not Found — CommandAtlas' };

  const titleText = errRec.frontmatter?.title || errRec.title || slug;
  const tool = errRec.frontmatter?.tool || errRec.tool || '';
  return {
    title: `${titleText} — Error Decoder — CommandAtlas`,
    description: tool
      ? `Fix "${titleText}" (${tool}): what it means, likely causes, and step-by-step terminal checks.`
      : `Fix "${titleText}": what it means, likely causes, and step-by-step terminal checks.`,
  };
}

export default async function ErrorPage({ params }) {
  const { slug } = params;
  const [errorRecord, allErrors, allTasks, allCategories] = await Promise.all([
    getErrorBySlug(slug),
    getAllErrors(),
    getAllTasks(),
    getAllCategories(),
  ]);

  if (!errorRecord) {
    notFound();
  }

  const relatedTasksMeta = {};
  for (const relSlug of errorRecord.frontmatter?.relatedTasks || []) {
    const match = allTasks.find((t) => t.slug === relSlug);
    if (match) {
      relatedTasksMeta[relSlug] = {
        slug: relSlug,
        question: match.frontmatter?.question || match.question || relSlug,
      };
    }
  }

  const relatedErrorsMeta = {};
  for (const relSlug of errorRecord.frontmatter?.relatedErrors || []) {
    const match = allErrors.find((e) => e.slug === relSlug);
    if (match) {
      relatedErrorsMeta[relSlug] = {
        slug: relSlug,
        title: match.frontmatter?.title || match.title || relSlug,
        tool: match.frontmatter?.tool || match.tool || '',
      };
    }
  }

  return (
    <ErrorPageClient
      slug={slug}
      staticError={errorRecord}
      staticAllCategories={allCategories}
      relatedTasksMeta={relatedTasksMeta}
      relatedErrorsMeta={relatedErrorsMeta}
    />
  );
}

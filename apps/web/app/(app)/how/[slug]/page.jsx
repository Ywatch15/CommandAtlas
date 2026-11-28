import { notFound } from 'next/navigation';
import { getAllTasks, getTaskBySlug, getAllCategories } from '@/lib/content.js';
import HowTaskPageClient from './HowTaskPageClient.jsx';

export async function generateStaticParams() {
  const tasks = await getAllTasks();
  return tasks.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = params;
  const task = await getTaskBySlug(slug);
  if (!task) return { title: 'Answer Not Found — CommandAtlas' };

  const titleText = task.frontmatter?.question || task.question || slug;
  const primaryCmd = task.frontmatter?.commands?.[0] || '';
  return {
    title: `${titleText} — CommandAtlas`,
    description: primaryCmd
      ? `${titleText} Solved using ${primaryCmd} with step-by-step examples, variations, and common pitfalls.`
      : `${titleText} — Step-by-step terminal answer.`,
  };
}

export default async function HowTaskPage({ params }) {
  const { slug } = params;
  const [task, allTasks, allCategories] = await Promise.all([
    getTaskBySlug(slug),
    getAllTasks(),
    getAllCategories(),
  ]);

  if (!task) {
    notFound();
  }

  const taskMetaMap = {};
  for (const relSlug of task.frontmatter?.relatedTasks || []) {
    const match = allTasks.find((t) => t.slug === relSlug);
    if (match) {
      taskMetaMap[relSlug] = {
        slug: relSlug,
        question: match.frontmatter?.question || match.question || relSlug,
        category: match.frontmatter?.category || '',
      };
    }
  }

  return (
    <HowTaskPageClient
      slug={slug}
      staticTask={task}
      staticAllCategories={allCategories}
      relatedTasksMeta={taskMetaMap}
    />
  );
}

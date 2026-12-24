import { notFound } from 'next/navigation';
import { getCourseBySlug, loadAcademyData } from '@/lib/academy/data.js';
import LessonPageClient from './LessonPageClient.jsx';

export function generateStaticParams() {
  const data = loadAcademyData();
  const params = [];
  for (const course of data.courses || []) {
    for (const slug of Object.keys(course.lessons || {})) {
      params.push({ slug: course.slug, lesson: slug });
    }
  }
  return params;
}

export default function LessonPage({ params }) {
  const course = getCourseBySlug(params.slug);
  if (!course || !course.lessons?.[params.lesson]) notFound();
  return <LessonPageClient course={course} lessonSlug={params.lesson} />;
}

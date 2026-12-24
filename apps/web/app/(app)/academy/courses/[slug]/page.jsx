import { notFound } from 'next/navigation';
import { getCourseBySlug, loadAcademyData } from '@/lib/academy/data.js';
import CoursePageClient from './CoursePageClient.jsx';

export function generateStaticParams() {
  const data = loadAcademyData();
  return (data.courses || []).map((c) => ({ slug: c.slug }));
}

export default function CoursePage({ params }) {
  const course = getCourseBySlug(params.slug);
  if (!course) notFound();
  return <CoursePageClient course={course} />;
}

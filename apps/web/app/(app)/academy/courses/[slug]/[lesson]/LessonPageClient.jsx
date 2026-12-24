'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import { getCourseCompletedLessons, setCourseLessonDone } from '@/lib/academy/store.js';

function hrefForItem(item) {
  switch (item.type) {
    case 'command':
      return `/command/${item.ref}`;
    case 'task':
      return `/task/${item.ref}`;
    case 'workflow':
      return `/workflow/${item.ref}`;
    case 'error':
      return `/error/${item.ref}`;
    case 'visual':
      return `/visualize/${item.ref}`;
    default:
      return `/command/${item.ref}`;
  }
}

export default function LessonPageClient({ course, lessonSlug }) {
  const lesson = course.lessons?.[lessonSlug];
  const [completed, setCompleted] = useState(new Set());

  useEffect(() => {
    getCourseCompletedLessons(course.slug).then(setCompleted);
  }, [course.slug]);

  const orderedSlugs = useMemo(
    () => (course.modules || []).flatMap((m) => m.lessons || []),
    [course.modules]
  );
  const idx = orderedSlugs.indexOf(lessonSlug);
  const prevSlug = idx > 0 ? orderedSlugs[idx - 1] : null;
  const nextSlug = idx >= 0 && idx < orderedSlugs.length - 1 ? orderedSlugs[idx + 1] : null;
  const isDone = completed.has(lessonSlug);

  async function toggleComplete() {
    const next = await setCourseLessonDone(course.slug, lessonSlug, !isDone);
    setCompleted(new Set(next));
  }

  return (
    <AppShell>
      <div className="w-full max-w-[820px] mx-auto py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href={`/academy/courses/${course.slug}`}
            className="text-accent-primary hover:underline"
          >
            &larr; {course.title}
          </Link>
          <span className="text-text-muted">{lesson.minutes} min</span>
        </div>

        <Card className="p-6 space-y-4">
          <h1 className="font-display text-[26px] font-medium text-text-primary">{lesson.title}</h1>
          {Array.isArray(lesson.objectives) && lesson.objectives.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-text-muted mb-1">Objectives</p>
              <ul className="list-disc pl-5 text-sm text-text-secondary space-y-1">
                {lesson.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={toggleComplete}
            className={`px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer ${
              isDone
                ? 'border border-accent-primary text-accent-primary bg-transparent'
                : 'ca-btn-primary'
            }`}
          >
            {isDone ? '✓ Completed' : 'Mark lesson complete'}
          </button>
        </Card>

        {Array.isArray(lesson.items) && lesson.items.length > 0 && (
          <Card className="p-6 space-y-3">
            <h2 className="text-[16px] font-semibold text-text-primary">Study items</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lesson.items.map((item) => (
                <Link
                  key={`${item.type}:${item.ref}`}
                  href={hrefForItem(item)}
                  className="rounded-[var(--radius-sm)] border border-border-subtle bg-recessed px-3 py-2.5 hover:border-accent-primary no-underline"
                >
                  <p className="text-[10px] uppercase tracking-wider text-accent-primary">
                    {item.type}
                  </p>
                  <p className="text-sm font-medium text-text-primary break-words">{item.ref}</p>
                </Link>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-6 space-y-3">
          <div className="prose prose-invert max-w-none text-sm text-text-secondary whitespace-pre-wrap">
            {lesson.body}
          </div>
        </Card>

        {lesson.quiz && (
          <Card className="p-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-text-primary">Module quiz</h2>
              <p className="text-xs text-text-muted">Pass to unlock your completion certificate.</p>
            </div>
            <Link
              href={`/academy/quizzes/${lesson.quiz}`}
              className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium no-underline"
            >
              Take quiz &rarr;
            </Link>
          </Card>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {prevSlug ? (
            <Link
              href={`/academy/courses/${course.slug}/${prevSlug}`}
              className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm no-underline text-text-primary"
            >
              &larr; Previous lesson
            </Link>
          ) : (
            <span />
          )}
          {nextSlug && (
            <Link
              href={`/academy/courses/${course.slug}/${nextSlug}`}
              className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm no-underline text-text-primary"
            >
              Next lesson &rarr;
            </Link>
          )}
        </div>
      </div>
    </AppShell>
  );
}

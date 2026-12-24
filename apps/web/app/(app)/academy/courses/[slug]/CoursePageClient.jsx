'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import { SignInSyncCard } from '@/components/auth/SignInSyncCard.jsx';
import { getCourseCompletedLessons, getLocalQuizScores } from '@/lib/academy/store.js';
import { getAuthToken } from '@/lib/auth.js';
import { apiFetch } from '@/lib/api-client.js';
import {
  checkCertificateEligibility,
  computeCompletionPercent,
} from '@commandatlas/shared/academy.js';

export default function CoursePageClient({ course }) {
  const router = useRouter();
  const [completed, setCompleted] = useState(new Set());
  const [quizScores, setQuizScores] = useState({});
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    getCourseCompletedLessons(course.slug).then(setCompleted);
    getLocalQuizScores().then(setQuizScores);
  }, [course.slug]);

  const allLessons = useMemo(
    () => (course.modules || []).flatMap((m) => m.lessons || []),
    [course.modules]
  );
  const percent = computeCompletionPercent(completed.size, allLessons.length);
  const nextLesson = allLessons.find((l) => !completed.has(l)) || allLessons[0];

  const eligibility = checkCertificateEligibility({
    course,
    quizzesById: {},
    completedLessonSlugs: [...completed],
    quizBestScores: quizScores,
    alreadyIssued: false,
  });

  async function handleClaimCertificate() {
    const token = getAuthToken();
    if (!token) {
      router.push('/login');
      return;
    }
    setClaiming(true);
    try {
      const res = await apiFetch('/api/academy/certificates/issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ courseSlug: course.slug, isPublic: false }),
      });
      const data = await res.json();
      if (data.certificate?.id) {
        router.push(`/certificate/${data.certificate.id}`);
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Complete all lessons and quizzes first.');
    } catch (err) {
      showToast({ title: err.message, variant: 'danger' });
    } finally {
      setClaiming(false);
    }
  }

  return (
    <AppShell>
      <div className="w-full max-w-[900px] mx-auto py-8 space-y-6">
        <Link href="/academy" className="text-xs text-accent-primary hover:underline">
          &larr; Back to Academy
        </Link>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-[540px]">
            <p className="text-[11px] uppercase tracking-wider text-accent-primary">
              {course.audience} &middot; {course.level} &middot; {course.estimatedHours}h
            </p>
            <h1 className="font-display text-[26px] font-medium text-text-primary">
              {course.title}
            </h1>
            <p className="text-sm text-text-secondary">{course.subtitle}</p>
            {nextLesson && (
              <div className="pt-2">
                <Link
                  href={`/academy/courses/${course.slug}/${nextLesson}`}
                  className="ca-btn-primary inline-block px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium no-underline"
                >
                  {completed.size > 0 ? 'Continue learning' : 'Start course'} &rarr;
                </Link>
              </div>
            )}
          </div>
          <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full border-4 border-accent-primary/30 bg-recessed">
            <span className="text-xl font-bold text-text-primary">{percent}%</span>
            <span className="text-[10px] text-text-muted">
              {completed.size}/{allLessons.length}
            </span>
          </div>
        </Card>

        <SignInSyncCard hasCompletedActivity={completed.size > 0} />

        {Array.isArray(course.outcomes) && course.outcomes.length > 0 && (
          <Card className="p-6 space-y-2">
            <h2 className="text-[16px] font-semibold text-text-primary">What you will learn</h2>
            <ul className="list-disc pl-5 text-sm text-text-secondary space-y-1">
              {course.outcomes.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </Card>
        )}

        <div className="space-y-4">
          {(course.modules || []).map((mod) => (
            <Card key={mod.title} className="p-6 space-y-3">
              <h2 className="text-[16px] font-semibold text-text-primary">{mod.title}</h2>
              <ul className="space-y-2">
                {(mod.lessons || []).map((slug) => {
                  const lesson = course.lessons?.[slug];
                  const done = completed.has(slug);
                  return (
                    <li
                      key={slug}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border-subtle bg-recessed px-3 py-2.5"
                    >
                      <Link
                        href={`/academy/courses/${course.slug}/${slug}`}
                        className="text-sm font-medium text-text-primary hover:text-accent-primary no-underline"
                      >
                        {done ? '✓ ' : '○ '}
                        {lesson?.title || slug}
                      </Link>
                      <span className="text-xs text-text-muted">
                        {lesson?.minutes ? `${lesson.minutes} min` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>

        <Card className="p-6 space-y-3">
          <h2 className="text-[16px] font-semibold text-text-primary">
            Course completion certificate
          </h2>
          <p className="text-xs text-text-muted">
            Issued after completing every lesson and passing all module quizzes while signed in.
            States <strong>Course completion</strong> (not a proctored exam).
          </p>
          <button
            type="button"
            disabled={!eligibility.eligible || claiming}
            onClick={handleClaimCertificate}
            className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {claiming
              ? 'Issuing...'
              : eligibility.eligible
                ? 'Claim certificate'
                : 'Complete all lessons & quizzes to unlock'}
          </button>
        </Card>
      </div>
    </AppShell>
  );
}

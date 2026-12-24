'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';

export default function AcademyClient({ courses = [], sheets = [], quizzes = [] }) {
  const [audience, setAudience] = useState('all');
  const [level, setLevel] = useState('all');

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (audience !== 'all' && c.audience !== audience) return false;
      if (level !== 'all' && c.level !== level) return false;
      return true;
    });
  }, [courses, audience, level]);

  const filteredSheets = useMemo(() => {
    return sheets.filter((s) => (level === 'all' ? true : s.level === level));
  }, [sheets, level]);

  return (
    <AppShell>
      <div className="w-full max-w-[1040px] mx-auto py-8 space-y-8">
        <header className="space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Academy
          </span>
          <h1 className="font-display text-[30px] font-medium text-text-primary tracking-tight">
            Tracks &amp; Sheets
          </h1>
          <p className="text-[14.5px] text-text-secondary max-w-[65ch]">
            A structured learning layer over CommandAtlas commands, workflows, and error guides. All
            progress works offline and signed out.
          </p>
        </header>

        <div className="flex flex-wrap gap-3 items-center">
          <select
            aria-label="Filter by audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="min-h-[40px] px-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-sm text-text-primary"
          >
            <option value="all">All audiences</option>
            <option value="student">Student</option>
            <option value="professional">Professional</option>
            <option value="senior">Senior</option>
          </select>
          <select
            aria-label="Filter by level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="min-h-[40px] px-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-sm text-text-primary"
          >
            <option value="all">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-[20px] font-medium text-text-primary">Courses</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCourses.map((course) => {
              const lessonCount = (course.modules || []).reduce(
                (n, m) => n + (m.lessons?.length || 0),
                0
              );
              return (
                <Link
                  key={course.slug}
                  href={`/academy/courses/${course.slug}`}
                  className="no-underline"
                >
                  <Card className="p-5 h-full hover:border-accent-primary transition-colors">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent-primary mb-2">
                      <span>{course.audience}</span>
                      <span>&middot;</span>
                      <span>{course.level}</span>
                      <span>&middot;</span>
                      <span>{course.estimatedHours}h</span>
                    </div>
                    <h3 className="text-[18px] font-semibold text-text-primary mb-1">
                      {course.title}
                    </h3>
                    <p className="text-sm text-text-secondary mb-3">{course.subtitle}</p>
                    <p className="text-xs text-text-muted">
                      {course.modules?.length || 0} modules &middot; {lessonCount} lessons
                    </p>
                  </Card>
                </Link>
              );
            })}
            {filteredCourses.length === 0 && (
              <Card className="p-5 text-sm text-text-muted">No courses match these filters.</Card>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-[20px] font-medium text-text-primary">Sheets</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSheets.map((sheet) => {
              const totalItems = (sheet.sections || []).reduce(
                (n, s) => n + (s.items?.length || 0),
                0
              );
              return (
                <Link
                  key={sheet.slug}
                  href={`/academy/sheets/${sheet.slug}`}
                  className="no-underline"
                >
                  <Card className="p-5 h-full hover:border-accent-primary transition-colors">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent-primary mb-2">
                      <span>{sheet.level}</span>
                      <span>&middot;</span>
                      <span>{sheet.estimatedHours}h</span>
                    </div>
                    <h3 className="text-[18px] font-semibold text-text-primary mb-1">
                      {sheet.title}
                    </h3>
                    <p className="text-sm text-text-secondary mb-3">{sheet.description}</p>
                    <p className="text-xs text-text-muted">
                      {sheet.sections?.length || 0} sections &middot; {totalItems} items
                    </p>
                  </Card>
                </Link>
              );
            })}
            {filteredSheets.length === 0 && (
              <Card className="p-5 text-sm text-text-muted">No sheets match this level.</Card>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-[20px] font-medium text-text-primary">Quizzes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quizzes.map((quiz) => (
              <Link key={quiz.id} href={`/academy/quizzes/${quiz.id}`} className="no-underline">
                <Card className="p-5 h-full hover:border-accent-primary transition-colors">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent-primary mb-2">
                    <span>{quiz.group}</span>
                    <span>&middot;</span>
                    <span>Pass {quiz.passMark}%</span>
                  </div>
                  <h3 className="text-[18px] font-semibold text-text-primary mb-1">{quiz.title}</h3>
                  <p className="text-xs text-text-muted">{quiz.questions?.length || 0} questions</p>
                </Card>
              </Link>
            ))}
            {quizzes.length === 0 && (
              <Card className="p-5 text-sm text-text-muted">No quizzes available yet.</Card>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

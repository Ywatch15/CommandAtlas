'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import { db } from '@/lib/db/index.js';
import { STATIC_PATHS } from '@/lib/learningPathsData.js';
import EmptyState from '@/components/common/EmptyState.jsx';
import TopicFilterBar from '@/components/common/TopicFilterBar.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

export default function LearningDiscoveryClient({ staticAllCategories = [] }) {
  const [pathProgressMap, setPathProgressMap] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let active = true;
    async function loadAllProgress() {
      try {
        const records = await db.progressLocal.toArray();
        if (!active) return;

        const map = {};
        for (const r of records) {
          if (r.pathSlug && typeof r.stepIndex === 'number') {
            if (!map[r.pathSlug]) map[r.pathSlug] = new Set();
            map[r.pathSlug].add(r.stepIndex);
          }
        }
        setPathProgressMap(map);
      } catch {
        /* fallback */
      }
    }
    loadAllProgress();
    return () => {
      active = false;
    };
  }, []);

  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const allPathsList = Object.values(STATIC_PATHS);

  const filterCategories = [
    'all',
    ...Array.from(
      new Set(allPathsList.map((p) => (p.category || '').toLowerCase()).filter(Boolean))
    ),
  ];

  const filteredPaths =
    selectedCategory === 'all'
      ? allPathsList
      : allPathsList.filter(
          (p) => (p.category || '').toLowerCase() === selectedCategory.toLowerCase()
        );

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1440px] mx-auto">
        <div className="mb-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Structured Curriculums
          </span>
          <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-2 tracking-tight">
            Learning Path Discovery
          </h1>
          <p className="text-[14px] text-text-secondary max-w-[72ch]">
            Step-by-step terminal mastery roadmaps with interactive visualizers, offline progress,
            and one-click continuation.
          </p>
        </div>

        {/* Shared Topic Filter Strip */}
        <TopicFilterBar
          label="Filter Curriculum:"
          items={filterCategories.map((cat) => ({
            key: cat,
            label: cat,
            iconSlug: cat === 'all' ? null : cat,
            onClick: () => setSelectedCategory(cat),
            active: selectedCategory === cat,
          }))}
        />

        {/* Path Grid */}
        {filteredPaths.length === 0 ? (
          <EmptyState
            title="No Learning Paths Found"
            message={`No learning programs match the "${selectedCategory}" category filter.`}
            actionLabel="Reset Category Filter"
            onAction={() => setSelectedCategory('all')}
          />
        ) : (
          <div className="ca-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredPaths.map((path) => {
              const completedSet = pathProgressMap[path.slug] || new Set();
              const steps = path.steps || [];
              const totalSteps = steps.length;
              const doneSteps = completedSet.size;
              const isCompleted = totalSteps > 0 && doneSteps >= totalSteps;
              const isInProgress = doneSteps > 0 && doneSteps < totalSteps;
              const pct = totalSteps > 0 ? Math.min(1, doneSteps / totalSteps) : 0;
              const progressPercent = Math.round(pct * 100);
              const difficulty = (path.difficulty || 'beginner').toLowerCase();

              let nextStepIndex = 0;
              for (let i = 0; i < totalSteps; i += 1) {
                if (!completedSet.has(i)) {
                  nextStepIndex = i;
                  break;
                }
              }

              const ctaLabel = isCompleted
                ? 'Review Path'
                : isInProgress
                  ? `Continue (Step ${nextStepIndex + 1})`
                  : 'Start Path';

              return (
                <Card
                  key={path.slug}
                  interactive
                  className="group p-5 flex flex-col justify-between gap-5 min-w-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge
                        variant="accent"
                        className="uppercase tracking-wider text-[10.5px] inline-flex items-center gap-1.5"
                      >
                        <CategoryIcon slug={path.category} size={12} active inheritColor />
                        <span>{path.category || 'Curriculum'}</span>
                      </Badge>
                      <Badge variant={DIFF_VARIANT[difficulty] || 'default'} className="capitalize">
                        {difficulty}
                      </Badge>
                    </div>

                    <h2 className="font-display text-[17px] font-medium text-text-primary mb-2 leading-snug">
                      {path.title}
                    </h2>
                    <p className="text-[13.5px] text-text-secondary leading-relaxed m-0">
                      {path.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border-subtle flex flex-col gap-3">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-text-muted font-medium">
                        {doneSteps} / {totalSteps} steps ({progressPercent}%)
                      </span>
                      <span
                        className={`font-semibold ${
                          isCompleted
                            ? 'text-success'
                            : isInProgress
                              ? 'text-warning'
                              : 'text-text-muted'
                        }`}
                      >
                        {isCompleted ? '✓ Completed' : isInProgress ? 'In Progress' : 'Not Started'}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label={`${path.title} completion progress`}
                      aria-valuenow={progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-1.5 bg-recessed rounded-full overflow-hidden border border-border-subtle"
                    >
                      <div
                        className={`ca-progress-fill h-full w-full ${
                          isCompleted ? 'bg-success' : 'bg-accent-primary'
                        }`}
                        style={{ transform: `scaleX(${pct})` }}
                      />
                    </div>

                    <Link
                      href={`/learn/${path.slug}?step=${nextStepIndex}`}
                      className={`ca-press inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium no-underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                        isInProgress
                          ? 'ca-btn-primary'
                          : 'bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-text-primary hover:text-accent-primary'
                      }`}
                    >
                      <span>{ctaLabel}</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

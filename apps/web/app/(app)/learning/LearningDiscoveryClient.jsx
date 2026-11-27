'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Link from 'next/link';
import { db } from '@/lib/db/index.js';
import { STATIC_PATHS } from '@/lib/learningPathsData.js';
import EmptyState from '@/components/common/EmptyState.jsx';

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
          if (r.pathSlug) {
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
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--accent)',
            }}
          >
            Structured Curriculums
          </span>
          <h1
            style={{
              fontSize: '26px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              marginTop: '4px',
              marginBottom: '8px',
            }}
          >
            Learning Path Discovery
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Step-by-step terminal mastery programs with progress tracking and interactive hands-on
            references.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="filter-bar">
          <span className="filter-label">Filter Curriculum:</span>
          <div className="filter-pills">
            {filterCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Path Grid */}
        {filteredPaths.length === 0 ? (
          <EmptyState
            title="No Learning Paths Found"
            message={`No learning programs match the "${selectedCategory}" category filter.`}
            actionLabel="Reset Category Filter"
            onAction={() => setSelectedCategory('all')}
          />
        ) : (
          <div className="paths-grid">
            {filteredPaths.map((path) => {
              const completedSet = pathProgressMap[path.slug] || new Set();
              const totalSteps = path.steps?.length || 0;
              const doneSteps = completedSet.size;
              const isCompleted = totalSteps > 0 && doneSteps === totalSteps;
              const isInProgress = doneSteps > 0 && doneSteps < totalSteps;
              const progressPercent =
                totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
              const difficulty = path.difficulty || 'beginner';

              return (
                <Link
                  key={path.slug}
                  href={`/learn/${path.slug}`}
                  className="path-card ca-spotlight-card"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      '--spotlight-x',
                      `${e.clientX - rect.left}px`
                    );
                    e.currentTarget.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`);
                  }}
                >
                  <div className="path-card-top">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span className="path-cat-badge">{path.category || 'Curriculum'}</span>
                      <span className={`badge-difficulty difficulty-${difficulty.toLowerCase()}`}>
                        {difficulty}
                      </span>
                    </div>

                    <h2 className="path-title">{path.title}</h2>
                    <p className="path-desc">{path.description}</p>
                  </div>

                  <div className="path-card-bottom">
                    <div className="path-meta-row">
                      <span className="step-count">
                        Interactive Lab &middot; {totalSteps} Steps
                      </span>
                      <span
                        className={`status-tag ${isCompleted ? 'completed' : isInProgress ? 'in-progress' : ''}`}
                      >
                        {isCompleted ? '✓ Completed' : isInProgress ? 'In Progress' : 'Not Started'}
                      </span>
                    </div>

                    <div className="progress-bar-bg">
                      <div
                        className={`progress-bar-fill ${isCompleted ? 'completed' : ''}`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <style jsx>{`
        .filter-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 28px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 12px 16px;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }

        .filter-bar::-webkit-scrollbar {
          display: none;
        }

        .filter-label {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          white-space: nowrap;
          flex-shrink: 0;
        }

        .filter-pills {
          display: flex;
          gap: var(--space-tag-gap, 0.5rem);
          flex-wrap: wrap;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          padding-bottom: 2px;
        }

        .filter-pills::-webkit-scrollbar {
          display: none;
        }

        .filter-pill {
          appearance: none;
          -webkit-appearance: none;
          font-size: 13px;
          font-weight: 500;
          padding: 6px 14px;
          border-radius: 4px;
          text-transform: capitalize;
          background-color: var(--bg-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-subtle);
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }

        .filter-pill:hover {
          color: var(--text-primary);
          background-color: var(--bg-hover);
          border-color: var(--border-section);
        }

        .filter-pill.active {
          background-color: var(--accent-bg);
          color: var(--accent-primary);
          border-color: var(--accent-primary);
        }

        .paths-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }

        @media (max-width: 768px) {
          .filter-pills {
            flex-wrap: nowrap;
          }
        }

        @media (max-width: 640px) {
          .paths-grid {
            grid-template-columns: 1fr;
          }
        }

        :global(.path-card) {
          text-decoration: none !important;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition:
            border-color 0.15s ease,
            background-color 0.15s ease;
        }

        :global(.path-card:hover) {
          background-color: var(--bg-hover) !important;
          border-color: var(--border-section) !important;
        }

        .path-cat-badge {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--accent);
        }

        .path-title {
          font-size: 17px;
          font-weight: 600;
          color: var(--text-primary);
          margin-top: 10px;
          margin-bottom: 8px;
        }

        .path-desc {
          font-size: 13px;
          color: var(--text-muted);
          margin: 0;
          line-height: 1.5;
        }

        .path-card-bottom {
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid var(--border-subtle);
        }

        .path-meta-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          margin-bottom: 8px;
        }

        .step-count {
          color: var(--text-muted);
          font-weight: 500;
        }

        .status-tag {
          font-size: 11px;
          font-weight: 600;
          color: var(--text-muted);
        }

        .status-tag.in-progress {
          color: #facc15;
        }

        .status-tag.completed {
          color: #4ade80;
        }

        .progress-bar-bg {
          height: 6px;
          background-color: var(--bg-elevated);
          border-radius: 3px;
          overflow: hidden;
        }

        .progress-bar-fill {
          height: 100%;
          background-color: var(--accent);
          transition: width 0.25s ease;
        }

        .progress-bar-fill.completed {
          background-color: #4ade80;
        }

        .badge-difficulty {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          padding: 2px 6px;
          border-radius: 3px;
        }

        .difficulty-beginner {
          background-color: rgba(34, 197, 94, 0.15);
          color: #4ade80;
        }

        .difficulty-intermediate {
          background-color: rgba(234, 179, 8, 0.15);
          color: #facc15;
        }

        .difficulty-advanced {
          background-color: rgba(239, 68, 68, 0.15);
          color: #f87171;
        }
      `}</style>
    </AppShell>
  );
}

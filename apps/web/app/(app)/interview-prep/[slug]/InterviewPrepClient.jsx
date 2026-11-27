'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import { db } from '@/lib/db/index.js';
import SortFilterBar from '@/components/common/SortFilterBar.jsx';
import TopicFilterBar from '@/components/common/TopicFilterBar.jsx';
import QACard from '@/components/common/QACard.jsx';
import ProgressRing from '@/components/ui/ProgressRing.jsx';
import { parseBodySections, parseInterviewQuestions } from '@/lib/markdown.js';

export default function InterviewPrepClient({
  currentSlug,
  staticAllCommands,
  staticAllCategories,
}) {
  const [allCommands, setAllCommands] = useState(staticAllCommands);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [openItems, setOpenItems] = useState(new Set());
  const [revealedQuestions, setRevealedQuestions] = useState(() => new Set());
  const [sortBy, setSortBy] = useState('topic');
  const [selectedDifficulties, setSelectedDifficulties] = useState(new Set());

  useEffect(() => {
    async function loadLocal() {
      try {
        const localCmds = await db.commands.toArray();
        const localCats = await db.categories.toArray();
        if (localCmds.length > 0) setAllCommands(localCmds);
        if (localCats.length > 0) setAllCategories(localCats);
      } catch {
        /* fallback */
      }
    }
    loadLocal();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sortParam = params.get('sort');
      if (
        sortParam &&
        ['topic', 'name-asc', 'name-desc', 'diff-asc', 'diff-desc'].includes(sortParam)
      ) {
        setSortBy(sortParam);
      }
    }
  }, []);

  const handleSortChange = (newSort) => {
    setSortBy(newSort);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('sort', newSort);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const toggleDifficultyFilter = (diff) => {
    setSelectedDifficulties((prev) => {
      const next = new Set(prev);
      if (next.has(diff)) {
        next.delete(diff);
      } else {
        next.add(diff);
      }
      return next;
    });
  };

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  // Filter commands by category if currentSlug !== 'all'
  const filteredCommands =
    currentSlug === 'all'
      ? allCommands
      : allCommands.filter(
          (c) => (c.frontmatter?.category || c.category || '').split('/')[0] === currentSlug
        );

  const DIFFICULTY_RANK = { beginner: 1, intermediate: 2, advanced: 3 };

  // Parse and filter matching interview questions
  const allMatchingItems = [];
  for (const cmd of filteredCommands) {
    const diff = (cmd.frontmatter?.difficulty || 'intermediate').toLowerCase();
    if (selectedDifficulties.size > 0 && !selectedDifficulties.has(diff)) {
      continue;
    }

    const sections = parseBodySections(cmd.body || '');
    const iq = sections['Interview Questions'];
    if (iq && iq.trim() && !iq.includes('Not applicable')) {
      const catKey = (cmd.frontmatter?.category || cmd.category || 'other').split('/')[0];
      const pairs = parseInterviewQuestions(iq);
      if (pairs.length > 0) {
        allMatchingItems.push({ cmd, pairs, catKey, diff });
      }
    }
  }

  // Pre-calculate grouped and flat items based on sortBy
  const isGroupedByTopic = sortBy === 'topic';

  // Topic grouping
  const grouped = {};
  if (isGroupedByTopic) {
    for (const item of allMatchingItems) {
      if (!grouped[item.catKey]) grouped[item.catKey] = [];
      grouped[item.catKey].push(item);
    }
    // Sort items alphabetically within each topic group
    for (const catKey of Object.keys(grouped)) {
      grouped[catKey].sort((a, b) => {
        const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
        const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }
  }

  // Flat sorted items
  const sortedFlatItems = [...allMatchingItems].sort((a, b) => {
    if (sortBy === 'name-asc') {
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      return nameA.localeCompare(nameB);
    }
    if (sortBy === 'name-desc') {
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      return nameB.localeCompare(nameA);
    }
    if (sortBy === 'diff-asc') {
      const diffA = DIFFICULTY_RANK[a.diff] || 2;
      const diffB = DIFFICULTY_RANK[b.diff] || 2;
      if (diffA !== diffB) return diffA - diffB;
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      return nameA.localeCompare(nameB);
    }
    if (sortBy === 'diff-desc') {
      const diffA = DIFFICULTY_RANK[a.diff] || 2;
      const diffB = DIFFICULTY_RANK[b.diff] || 2;
      if (diffA !== diffB) return diffB - diffA;
      const nameA = (a.cmd.frontmatter?.name || a.cmd.slug).toLowerCase();
      const nameB = (b.cmd.frontmatter?.name || b.cmd.slug).toLowerCase();
      return nameA.localeCompare(nameB);
    }
    return 0;
  });

  const singleMatchingSlug = allMatchingItems.length === 1 ? allMatchingItems[0].cmd.slug : null;

  // Auto-expand first item if only 1 item matches
  useEffect(() => {
    if (singleMatchingSlug) {
      setOpenItems(new Set([singleMatchingSlug]));
    }
  }, [singleMatchingSlug]);

  const toggleItem = (slug) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  };

  const expandAllGlobal = () => {
    const allSlugs = new Set();
    allMatchingItems.forEach(({ cmd }) => allSlugs.add(cmd.slug));
    setOpenItems(allSlugs);
  };

  const collapseAllGlobal = () => {
    setOpenItems(new Set());
  };

  const categorySlugs = ['all', ...(allCategories || []).map((c) => c.slug)];

  const toggleRevealQuestion = (cmdSlug, qIdx) => {
    const key = `${cmdSlug}:${qIdx}`;
    setRevealedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const totalQuestionsCount = allMatchingItems.reduce((sum, item) => sum + item.pairs.length, 0);
  const revealedInViewCount = allMatchingItems.reduce(
    (sum, item) =>
      sum + item.pairs.filter((_, idx) => revealedQuestions.has(`${item.cmd.slug}:${idx}`)).length,
    0
  );

  const renderCard = ({ cmd, pairs }) => (
    <QACard
      key={cmd.slug}
      mode="interview"
      title={cmd.frontmatter?.name || cmd.name || cmd.slug}
      commandSlug={cmd.slug}
      difficulty={cmd.frontmatter?.difficulty || 'intermediate'}
      isOpen={openItems.has(cmd.slug)}
      onToggle={() => toggleItem(cmd.slug)}
      qaPairs={pairs}
      revealedQuestions={revealedQuestions}
      onToggleRevealQuestion={toggleRevealQuestion}
    />
  );

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="w-full max-w-[1440px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-4 md:mb-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              Technical Assessment &amp; Preparation
            </span>
            <h1 className="font-display text-[24px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 sm:mb-2 tracking-tight">
              Terminal &amp; System Interview Prep
            </h1>
            <p className="hidden sm:block text-[14px] text-text-secondary leading-relaxed max-w-[680px]">
              Flashcard-style interview questions, architectural trade-offs, and scenario
              assessments grouped by topic.
            </p>
          </div>

          <div className="ca-card px-4 py-3 shrink-0 flex items-center gap-3">
            <ProgressRing
              value={revealedInViewCount}
              max={totalQuestionsCount || 1}
              size={44}
              label={`${revealedInViewCount} / ${totalQuestionsCount} reviewed`}
            />
          </div>
        </div>

        {/* Shared Topic Filter Strip */}
        <TopicFilterBar
          label="Filter Topic:"
          items={categorySlugs.map((slug) => ({
            key: slug,
            label: slug,
            href: `/interview-prep/${slug}`,
            active: slug === currentSlug,
          }))}
        />

        {/* Global Filter/Sort Bar */}
        <SortFilterBar
          sortBy={sortBy}
          onSortChange={handleSortChange}
          selectedDifficulties={selectedDifficulties}
          onToggleDifficulty={toggleDifficultyFilter}
          onExpandAll={expandAllGlobal}
          onCollapseAll={collapseAllGlobal}
          collapsibleMobile
        />

        {/* Content Grouped by Topic or Flat List */}
        {allMatchingItems.length === 0 ? (
          <div
            style={{
              padding: '32px',
              textAlign: 'center',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              color: 'var(--text-secondary)',
              fontSize: '14px',
            }}
          >
            No interview questions found for this filter.
          </div>
        ) : isGroupedByTopic ? (
          Object.entries(grouped).map(([topic, items]) => (
            <div key={topic} style={{ marginBottom: '40px' }}>
              <div className="topic-section-header">
                <h2 className="topic-title">{topic}</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {items.map(renderCard)}
              </div>
            </div>
          ))
        ) : (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '40px' }}
          >
            {sortedFlatItems.map(renderCard)}
          </div>
        )}
      </div>

      <style jsx>{`
        .topic-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
          border-bottom: 1px solid var(--border-section);
          padding-bottom: 8px;
        }

        .topic-title {
          font-size: 18px;
          font-weight: 600;
          color: var(--accent-primary);
          text-transform: capitalize;
          margin: 0;
        }
      `}</style>
    </AppShell>
  );
}

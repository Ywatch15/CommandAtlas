'use client';

import React, { useMemo, useRef, useState } from 'react';
import { WorkflowVisualizer } from './WorkflowVisualizer';
import './gallery.css';

const ENGINE_LABELS = {
  all: 'All Engines',
  'decision-tree': 'Decision Trees',
  'pipeline-strip': 'Pipeline Strips',
  topology: 'Topologies',
  'state-map': 'State & Safety Maps',
  'matrix-sim': 'Simulators',
};

function getSearchableText(viz) {
  const parts = [viz.title, viz.subtitle, viz.slug, viz.category, viz.engine];
  const items = viz.nodes || viz.stages || viz.transitions || viz.presets || [];
  for (const item of items) {
    if (item.label) parts.push(item.label);
    if (item.command) parts.push(item.command);
  }
  if (viz.flows) {
    for (const flow of viz.flows) {
      if (flow.label) parts.push(flow.label);
      if (flow.command) parts.push(flow.command);
    }
  }
  return parts.join(' ').toLowerCase();
}

function getItemCount(viz) {
  if (viz.nodes) return `${viz.nodes.length} nodes`;
  if (viz.stages) return `${viz.stages.length} stages`;
  if (viz.transitions) return `${viz.transitions.length} transitions`;
  if (viz.presets) return `${viz.presets.length} presets`;
  return 'interactive';
}

export function VisualizerGallery({ visualizers }) {
  const [theme, setTheme] = useState('dark');
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeEngine, setActiveEngine] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState(visualizers[0]?.slug ?? '');
  const viewerRef = useRef(null);

  const categories = useMemo(() => {
    const counts = {};
    for (const v of visualizers) {
      counts[v.category] = (counts[v.category] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }, [visualizers]);

  const indexed = useMemo(
    () => visualizers.map((viz) => ({ viz, haystack: getSearchableText(viz) })),
    [visualizers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return indexed
      .filter(({ viz, haystack }) => {
        if (activeCategory !== 'all' && viz.category !== activeCategory) {
          return false;
        }
        if (activeEngine !== 'all' && viz.engine !== activeEngine) {
          return false;
        }
        if (q && !haystack.includes(q)) {
          return false;
        }
        return true;
      })
      .map(({ viz }) => viz);
  }, [indexed, activeCategory, activeEngine, query]);

  const activeViz = useMemo(() => {
    return (
      filtered.find((v) => v.slug === selectedSlug) ??
      filtered[0] ??
      visualizers.find((v) => v.slug === selectedSlug) ??
      visualizers[0]
    );
  }, [filtered, selectedSlug, visualizers]);

  const activeIndex = filtered.findIndex((v) => v.slug === activeViz?.slug);

  const handleSelectCard = (slug) => {
    setSelectedSlug(slug);
    viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStep = (delta) => {
    if (filtered.length === 0) return;
    const nextIdx =
      activeIndex === -1 ? 0 : (activeIndex + delta + filtered.length) % filtered.length;
    setSelectedSlug(filtered[nextIdx].slug);
  };

  const handleResetFilters = () => {
    setQuery('');
    setActiveCategory('all');
    setActiveEngine('all');
  };

  return (
    <main className="vg-page" data-theme={theme}>
      <div className="vg-container">
        <header className="vg-hero">
          <div className="vg-hero-copy">
            <span className="vg-kicker">INTERACTIVE DEVOPS & CLI ARCHITECTURE</span>
            <h1 className="vg-h1">Workflow Visualizers</h1>
            <p className="vg-lead">
              Click any node, pipeline stage, tunnel, or state transition to inspect exact commands,
              expected terminal output, and safety warnings.
            </p>
          </div>

          <div className="vg-hero-actions">
            <span className="vg-count-pill">
              {filtered.length} / {visualizers.length} shown
            </span>
            <button
              type="button"
              className="vg-theme-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </header>

        <section className="vg-toolbar" aria-label="Filter visualizers">
          <div className="vg-search-row">
            <input
              type="search"
              className="vg-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by workflow, command, or concept (e.g., kubectl, ssh -L, git revert, awk, chmod)..."
              aria-label="Search visualizers"
            />
            {(query || activeCategory !== 'all' || activeEngine !== 'all') && (
              <button type="button" className="vg-clear-btn" onClick={handleResetFilters}>
                Reset
              </button>
            )}
          </div>

          <div className="vg-pill-group" role="tablist" aria-label="Categories">
            <button
              type="button"
              className="vg-pill"
              data-active={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
            >
              All ({visualizers.length})
            </button>
            {categories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                className="vg-pill"
                data-active={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
              >
                {cat} ({count})
              </button>
            ))}
          </div>

          <div className="vg-engine-row" aria-label="Visualizer engines">
            {Object.entries(ENGINE_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="vg-engine-chip"
                data-active={activeEngine === key}
                onClick={() => setActiveEngine(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {activeViz && (
          <section className="vg-viewer-wrap" ref={viewerRef}>
            <div className="vg-viewer-bar">
              <span className="vg-viewer-meta">
                ACTIVE VIEWER · <strong>{activeViz.slug}</strong>
              </span>
              <div className="vg-nav-btns">
                <button
                  type="button"
                  className="vg-nav-btn"
                  onClick={() => handleStep(-1)}
                  disabled={filtered.length <= 1}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="vg-nav-btn"
                  onClick={() => handleStep(1)}
                  disabled={filtered.length <= 1}
                >
                  Next →
                </button>
              </div>
            </div>

            <WorkflowVisualizer
              key={`${activeViz.slug}-${theme}`}
              config={activeViz}
              initialTheme={theme}
            />
          </section>
        )}

        <section className="vg-grid-section" aria-label="Visualizer library">
          <div className="vg-grid-header">
            <h2 className="vg-h2">All Matching Visualizers</h2>
            <span className="vg-muted-mono">
              Click a card to load it in the interactive viewer above
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="vg-empty">
              <p>No visualizers match &ldquo;{query}&rdquo; with the current filters.</p>
              <button type="button" className="vg-clear-btn" onClick={handleResetFilters}>
                Show all {visualizers.length} visualizers
              </button>
            </div>
          ) : (
            <div className="vg-grid">
              {filtered.map((viz) => {
                const isSelected = activeViz?.slug === viz.slug;
                return (
                  <button
                    key={viz.slug}
                    type="button"
                    className="vg-card"
                    data-selected={isSelected}
                    onClick={() => handleSelectCard(viz.slug)}
                  >
                    <div className="vg-card-top">
                      <span className="vg-card-cat">{viz.category}</span>
                      <span className="vg-card-engine">{viz.engine}</span>
                    </div>
                    <h3 className="vg-card-title">{viz.title}</h3>
                    <p className="vg-card-desc">{viz.subtitle}</p>
                    <div className="vg-card-foot">
                      <span>{getItemCount(viz)}</span>
                      <span className="vg-card-cta">{isSelected ? 'Viewing ●' : 'Open →'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

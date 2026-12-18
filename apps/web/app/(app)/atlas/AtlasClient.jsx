'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import { ATLAS_PROGRESS_EVENT, computeClientAtlasState } from '@/lib/db/atlas.js';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  resolveEffectiveEffects,
} from '@/lib/displayPrefs.js';

export default function AtlasClient({ atlasData }) {
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'list'
  const [selectedSlug, setSelectedSlug] = useState(() => atlasData?.nodes?.[0]?.slug || null);
  const [atlasState, setAtlasState] = useState(() => ({
    nodes: (atlasData?.nodes || []).map((n) => ({
      ...n,
      counts: { commands: 0, practice: 0, review: 0, tasks: 0, workflows: 0 },
      mastery: 0,
      nextBestStep: {
        kind: 'browse',
        label: `Explore ${n.name} commands`,
        href: `/category/${n.slug}`,
      },
    })),
    streak: { currentStreak: 0, freezesUsed: 0, freezeAvailable: true, activeDays: 0 },
    badges: (atlasData?.badges || []).map((b) => ({ ...b, unlocked: false, progressValue: 0 })),
    newlyUnlocked: [],
  }));
  const [pulseActive, setPulseActive] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  // Pan/zoom transform state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const pinchDistRef = useRef(null);

  const hydrate = useCallback(async () => {
    const [state, prefs] = await Promise.all([
      computeClientAtlasState(atlasData),
      loadDisplayPrefs().catch(() => DEFAULT_DISPLAY_PREFS),
    ]);
    const reduced = resolveEffectiveEffects(prefs) !== 'full';
    setReduceMotion(reduced);
    setAtlasState(state);

    if (state.newlyUnlocked.length > 0) {
      if (!reduced) {
        setPulseActive(true);
        setTimeout(() => setPulseActive(false), 1400);
      }
      for (const b of state.newlyUnlocked) {
        showToast({
          title: `Badge unlocked: ${b.title}`,
          description: b.description,
          variant: 'success',
          duration: 3000,
        });
      }
    }
  }, [atlasData]);

  useEffect(() => {
    hydrate();
    const onAtlas = () => hydrate();
    const onPrefs = (e) => {
      if (e.detail) setReduceMotion(resolveEffectiveEffects(e.detail) !== 'full');
    };
    window.addEventListener(ATLAS_PROGRESS_EVENT, onAtlas);
    window.addEventListener(DISPLAY_PREFS_EVENT, onPrefs);
    return () => {
      window.removeEventListener(ATLAS_PROGRESS_EVENT, onAtlas);
      window.removeEventListener(DISPLAY_PREFS_EVENT, onPrefs);
    };
  }, [hydrate]);

  const nodeBySlug = useMemo(
    () => new Map(atlasState.nodes.map((n) => [n.slug, n])),
    [atlasState.nodes]
  );

  const selectedNode = nodeBySlug.get(selectedSlug) || atlasState.nodes[0] || null;
  const unlockedCount = atlasState.badges.filter((b) => b.unlocked).length;

  const width = atlasData?.width || 840;
  const height = atlasData?.height || 540;

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.min(2.4, Math.max(0.6, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    setPan({ x: e.clientX - dragRef.current.x, y: e.clientY - dragRef.current.y });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchDistRef.current) {
        const scaleDelta = (dist - pinchDistRef.current) * 0.005;
        setZoom((z) => Math.min(2.4, Math.max(0.6, Number((z + scaleDelta).toFixed(2)))));
      }
      pinchDistRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    pinchDistRef.current = null;
  };

  const handleMapKeyDown = (e) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))));
    } else if (e.key === '-') {
      e.preventDefault();
      setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))));
    } else if (e.key === '0') {
      e.preventDefault();
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  return (
    <AppShell>
      <div className="w-full max-w-[1200px] mx-auto pb-10">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
              21-Topic Constellation · Local-First
            </span>
            <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1 tracking-tight">
              Mastery Atlas
            </h1>
            <p className="text-[14px] text-text-secondary m-0">
              {atlasState.streak.currentStreak}d streak ·{' '}
              {atlasState.streak.freezeAvailable ? '1 freeze ready' : 'freeze used this week'} ·{' '}
              {unlockedCount}/{atlasState.badges.length} badges unlocked
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`px-3 py-1.5 rounded-[var(--radius-sm)] border text-[13px] font-mono cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-accent-primary text-black border-accent-primary font-semibold'
                  : 'bg-recessed text-text-secondary border-border-subtle'
              }`}
            >
              Map View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              data-testid="ca-atlas-list-toggle"
              className={`px-3 py-1.5 rounded-[var(--radius-sm)] border text-[13px] font-mono cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-accent-primary text-black border-accent-primary font-semibold'
                  : 'bg-recessed text-text-secondary border-border-subtle'
              }`}
            >
              List View
            </button>
          </div>
        </header>

        {viewMode === 'map' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-8">
            <Card className="lg:col-span-8 p-3 overflow-hidden relative">
              <div className="flex items-center justify-between gap-2 mb-2 px-1">
                <span className="text-[11.5px] font-mono text-text-muted">
                  Drag/wheel or +/- to zoom · click a topic node
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
                    className="px-2 py-1 rounded border border-border-subtle bg-recessed text-[12px] font-mono text-text-primary cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
                    className="px-2 py-1 rounded border border-border-subtle bg-recessed text-[12px] font-mono text-text-primary cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    aria-label="Reset map view"
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    className="px-2 py-1 rounded border border-border-subtle bg-recessed text-[12px] font-mono text-text-secondary cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div
                role="region"
                tabIndex={0}
                onKeyDown={handleMapKeyDown}
                onWheel={handleWheel}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                aria-label="Interactive topic constellation map"
                className="w-full h-[360px] sm:h-[460px] rounded-[var(--radius-sm)] bg-recessed border border-border-subtle overflow-hidden cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-full select-none"
                  aria-hidden="true"
                >
                  <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
                    {(atlasData?.edges || []).map((edge) => {
                      const src = nodeBySlug.get(edge.source);
                      const dst = nodeBySlug.get(edge.target);
                      if (!src || !dst) return null;
                      const opacity = Math.min(0.55, 0.14 + edge.weight * 0.04);
                      return (
                        <line
                          key={`${edge.source}-${edge.target}`}
                          x1={src.x}
                          y1={src.y}
                          x2={dst.x}
                          y2={dst.y}
                          stroke="var(--border-section)"
                          strokeWidth={Math.min(3, 1 + edge.weight * 0.25)}
                          strokeOpacity={opacity}
                        />
                      );
                    })}

                    {atlasState.nodes.map((node) => {
                      const totalItems =
                        (node.totals.commands || 0) +
                        (node.totals.tasks || 0) +
                        (node.totals.workflows || 0) +
                        (node.totals.errors || 0);
                      const r = Math.min(26, Math.max(13, 11 + Math.sqrt(totalItems) * 1.6));
                      const circumference = 2 * Math.PI * (r + 3);
                      const dashOffset = circumference * (1 - (node.mastery || 0) / 100);
                      const isSelected = selectedNode?.slug === node.slug;

                      return (
                        <g
                          key={node.slug}
                          transform={`translate(${node.x}, ${node.y})`}
                          className="cursor-pointer"
                          onClick={() => setSelectedSlug(node.slug)}
                          data-testid={`ca-atlas-node-${node.slug}`}
                        >
                          <circle
                            r={r + 3}
                            fill="none"
                            stroke="var(--border-subtle)"
                            strokeWidth="2.5"
                          />
                          <circle
                            r={r + 3}
                            fill="none"
                            stroke="var(--accent)"
                            strokeWidth="3"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            transform="rotate(-90)"
                            className={!reduceMotion && pulseActive ? 'animate-pulse' : ''}
                          />
                          <circle
                            r={r}
                            fill={isSelected ? 'rgba(163, 230, 53, 0.22)' : 'var(--bg-elevated)'}
                            stroke={isSelected ? 'var(--accent)' : 'var(--border-section)'}
                            strokeWidth={isSelected ? 2 : 1.2}
                          />
                          <text
                            y={r + 15}
                            textAnchor="middle"
                            fill="var(--text-primary)"
                            fontSize="11"
                            fontFamily="var(--font-mono)"
                          >
                            {node.name}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
            </Card>

            {/* Selected Node Panel */}
            <Card className="lg:col-span-4 p-5 flex flex-col gap-4" data-testid="ca-atlas-panel">
              {selectedNode ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono uppercase text-accent-primary">
                        Topic Mastery
                      </span>
                      <h2 className="font-display text-[20px] font-medium text-text-primary m-0">
                        {selectedNode.name}
                      </h2>
                    </div>
                    <Badge variant="accent">{selectedNode.mastery}%</Badge>
                  </div>

                  {selectedNode.description && (
                    <p className="text-[13px] text-text-secondary m-0">
                      {selectedNode.description}
                    </p>
                  )}

                  <div className="flex flex-col gap-2 text-[12.5px] font-mono">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Commands viewed (30%)</span>
                      <span className="text-text-primary">
                        {selectedNode.counts.commands} / {selectedNode.totals.commands}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Practice solved (25%)</span>
                      <span className="text-text-primary">
                        {selectedNode.counts.practice} / {selectedNode.totals.practice}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Review Good/Easy (25%)</span>
                      <span className="text-text-primary">
                        {selectedNode.counts.review} / {selectedNode.totals.interview}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Tasks opened (10%)</span>
                      <span className="text-text-primary">
                        {selectedNode.counts.tasks} / {selectedNode.totals.tasks}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Workflows done (10%)</span>
                      <span className="text-text-primary">
                        {selectedNode.counts.workflows} / {selectedNode.totals.workflows}
                      </span>
                    </div>
                  </div>

                  {selectedNode.nextBestStep && (
                    <div className="p-3.5 rounded-[var(--radius-sm)] bg-recessed border border-accent-primary/40 flex flex-col gap-2">
                      <span className="text-[11px] font-mono uppercase text-accent-primary">
                        Your next best step
                      </span>
                      <span className="text-[13.5px] text-text-primary font-medium">
                        {selectedNode.nextBestStep.label}
                      </span>
                      <Link
                        href={selectedNode.nextBestStep.href}
                        className="inline-flex items-center justify-center px-3 py-1.5 rounded-[var(--radius-sm)] bg-accent-primary text-black font-semibold text-[12.5px] no-underline w-fit"
                      >
                        Continue &rarr;
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[13px] text-text-muted m-0">Select a topic to inspect.</p>
              )}
            </Card>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8"
            data-testid="ca-atlas-list"
          >
            {atlasState.nodes.map((node) => (
              <Card key={node.slug} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h2 className="font-display text-[17px] font-medium text-text-primary m-0">
                      {node.name}
                    </h2>
                    <Badge variant="accent">{node.mastery}%</Badge>
                  </div>
                  <p className="text-[12px] font-mono text-text-muted m-0">
                    {node.totals.commands} cmds · {node.totals.tasks} tasks · {node.totals.practice}{' '}
                    practice · {node.totals.errors} errors
                  </p>
                </div>
                {node.nextBestStep && (
                  <Link
                    href={node.nextBestStep.href}
                    className="text-[12.5px] font-mono text-accent-primary hover:underline no-underline"
                  >
                    {node.nextBestStep.label} &rarr;
                  </Link>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Badges Grid */}
        <section aria-label="Achievement badges">
          <h2 className="font-display text-[19px] font-medium text-text-primary mb-3">
            Badges ({unlockedCount} / {atlasState.badges.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {atlasState.badges.map((b) => (
              <Card
                key={b.id}
                className={`p-3.5 ${
                  b.unlocked
                    ? 'border-accent-primary/50 bg-accent-primary/5'
                    : 'border-border-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[14px] font-semibold text-text-primary">{b.title}</span>
                  <Badge variant={b.unlocked ? 'beginner' : 'neutral'}>
                    {b.unlocked ? 'Unlocked' : `${b.progressValue}/${b.rule?.threshold || 1}`}
                  </Badge>
                </div>
                <p className="text-[12.5px] text-text-secondary m-0">{b.description}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

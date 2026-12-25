'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import RoadmapStatusIcon from './RoadmapStatusIcon.jsx';
import {
  readRoadmapDoneMap,
  ROADMAP_PROGRESS_EVENT,
  runLegacyRoadmapMigrationOnce,
  setRoadmapItemsDone,
  writeRoadmapDoneMap,
} from '@/lib/db/roadmaps.js';
import {
  computeRoadmapProgress,
  getRoadmapItemHref,
  LAYOUT_METRICS,
  ROADMAP_ITEM_ROUTES,
  ROADMAP_STATE_LABELS,
  roadmapItemKey,
} from '@commandatlas/shared/roadmaps.js';

const { NW, NH } = LAYOUT_METRICS;

function edgePath(pos, a, b) {
  const p = pos[a];
  const q = pos[b];
  if (!p || !q) return '';
  const x1 = p.x + NW / 2;
  const y1 = p.y + NH;
  const x2 = q.x + NW / 2;
  const y2 = q.y;
  const dy = Math.max(36, (y2 - y1) * 0.5);
  return `M${x1} ${y1}C${x1} ${y1 + dy} ${x2} ${y2 - dy} ${x2} ${y2}`;
}

export default function RoadmapDetailClient({ roadmap }) {
  const [doneMap, setDoneMap] = useState({});
  const [viewMode, setViewMode] = useState('list');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [liveMsg, setLiveMsg] = useState('');
  const dragStartRef = useRef(null);
  const mapVpRef = useRef(null);
  const drawerHeadingRef = useRef(null);
  const openerRef = useRef(null);

  const layout = roadmap.layout || { pos: {}, bands: [], edges: [], order: [], W: 800, H: 600 };
  const nodesById = useMemo(() => {
    const m = {};
    for (const n of roadmap.nodes || []) m[n.id] = n;
    return m;
  }, [roadmap.nodes]);

  useEffect(() => {
    // Default to Map on desktop after hydration; keep List on mobile (<768px) for zero scroll
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      setViewMode('map');
    }
    let active = true;
    async function load() {
      await runLegacyRoadmapMigrationOnce({ [roadmap.slug]: roadmap });
      const stored = await readRoadmapDoneMap(roadmap.slug);
      if (active) setDoneMap(stored);
    }
    load();
    const onUpdate = (e) => {
      if (!e.detail?.slug || e.detail.slug === roadmap.slug) load();
    };
    window.addEventListener(ROADMAP_PROGRESS_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(ROADMAP_PROGRESS_EVENT, onUpdate);
    };
  }, [roadmap]);

  const progress = useMemo(
    () => computeRoadmapProgress(roadmap, doneMap, layout.order),
    [roadmap, doneMap, layout.order]
  );

  const selectedNode = selectedNodeId ? nodesById[selectedNodeId] : null;
  const order = layout.order?.length ? layout.order : (roadmap.nodes || []).map((n) => n.id);

  const openNode = (nodeId, triggerEl = null) => {
    if (triggerEl) openerRef.current = triggerEl;
    setSelectedNodeId(nodeId);
    setTimeout(() => drawerHeadingRef.current?.focus(), 40);
  };

  const closeDrawer = () => {
    setSelectedNodeId(null);
    setTimeout(() => openerRef.current?.focus?.(), 20);
  };

  useEffect(() => {
    if (!selectedNodeId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedNodeId]);

  const toggleItems = async (node, items, value) => {
    const optimistic = { ...doneMap };
    for (const item of items || []) {
      const k = roadmapItemKey(node.id, item);
      if (value) optimistic[k] = 1;
      else delete optimistic[k];
    }
    setDoneMap(optimistic);
    const next = await setRoadmapItemsDone(roadmap.slug, node.id, items, value);
    setDoneMap(next);
    const updated = computeRoadmapProgress(roadmap, next, layout.order);
    const ns = updated.nodes[node.id];
    setLiveMsg(
      `${node.title}: ${ns.done} of ${ns.total} resources done. ${roadmap.title} is ${updated.percent}% complete.`
    );
  };

  const handleResetRoadmap = async () => {
    if (!window.confirm(`Reset progress for ${roadmap.title} on this device?`)) return;
    await writeRoadmapDoneMap(roadmap.slug, {}, { sync: true });
    setDoneMap({});
    setLiveMsg(`${roadmap.title} progress reset.`);
  };

  const fitMap = () => {
    const vp = mapVpRef.current;
    if (!vp) return;
    const scale = Math.min(1, Math.max(0.45, (vp.clientWidth - 32) / (layout.W || 800)));
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: Math.max(12, Math.round((vp.clientWidth - (layout.W || 800) * scale) / 2)),
      y: 16,
    });
  };

  useEffect(() => {
    if (viewMode === 'map') fitMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const handleMapKeyDown = (e, nodeId) => {
    const idx = order.indexOf(nodeId);
    if (idx === -1) return;
    let targetIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      targetIdx = Math.min(order.length - 1, idx + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') targetIdx = Math.max(0, idx - 1);
    else if (e.key === 'Home') targetIdx = 0;
    else if (e.key === 'End') targetIdx = order.length - 1;
    if (targetIdx !== -1 && targetIdx !== idx) {
      e.preventDefault();
      const targetId = order[targetIdx];
      document.getElementById(`rm-node-${targetId}`)?.focus();
    }
  };

  const ringRadius = 38;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - progress.percent / 100);

  const nextIndex = selectedNode ? order.indexOf(selectedNode.id) : -1;
  const prevNodeId = nextIndex > 0 ? order[nextIndex - 1] : null;
  const followingNodeId =
    nextIndex >= 0 && nextIndex < order.length - 1 ? order[nextIndex + 1] : null;

  return (
    <div className="space-y-6 py-8">
      <nav aria-label="Breadcrumb" className="text-xs font-mono text-text-muted">
        <Link href="/roadmaps" className="hover:text-accent-primary no-underline">
          ← All career roadmaps
        </Link>
      </nav>

      {/* Summary card */}
      <Card className="p-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-6">
        <div className="space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent-primary m-0">
            Career roadmaps
          </p>
          <h1 className="font-display text-3xl font-semibold text-text-primary tracking-tight m-0">
            {roadmap.title}
          </h1>
          <p className="text-sm text-text-secondary leading-relaxed m-0">{roadmap.summary}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Chip>{roadmap.audience}</Chip>
            <Chip>{roadmap.level}</Chip>
            <Chip>{roadmap.estimatedWeeks} weeks</Chip>
            <Chip>{roadmap.nodes?.length || 0} nodes</Chip>
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-text-muted m-0">
            What you will be able to do
          </h2>
          <ul className="space-y-1.5 text-sm text-text-secondary list-none p-0 m-0">
            {(roadmap.outcomes || []).map((o) => (
              <li key={o} className="flex items-start gap-2">
                <span className="text-accent-primary font-bold shrink-0">✓</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-start lg:items-center gap-3 min-w-[180px]">
          <div className="relative w-24 h-24 grid place-items-center">
            <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="var(--bg-elevated)"
                strokeWidth="8"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 48 48)"
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute font-display text-xl font-bold text-text-primary">
              {progress.percent}%
            </span>
          </div>
          <p className="text-xs font-mono text-text-muted m-0">
            {progress.doneNodes}/{progress.totalNodes} nodes · {progress.doneItems}/
            {progress.totalItems} items
          </p>
          {progress.suggestedNextId && (
            <button
              type="button"
              onClick={(e) => openNode(progress.suggestedNextId, e.currentTarget)}
              className="ca-btn-primary w-full px-3.5 py-2 rounded-[var(--radius-sm)] text-xs font-semibold cursor-pointer"
            >
              {progress.started ? 'Continue suggested next →' : 'Start roadmap →'}
            </button>
          )}
          {progress.started && (
            <button
              type="button"
              onClick={handleResetRoadmap}
              className="text-xs text-text-muted hover:text-text-primary bg-transparent border-0 cursor-pointer underline"
            >
              Reset this roadmap
            </button>
          )}
        </div>
      </Card>

      {/* View toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex p-1 rounded-[var(--radius-md)] bg-surface border border-border-subtle"
          role="group"
          aria-label="Roadmap view"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'map'}
            onClick={() => setViewMode('map')}
            className={`min-h-[40px] px-4 rounded-[var(--radius-sm)] text-xs font-semibold cursor-pointer border-0 ${
              viewMode === 'map'
                ? 'bg-accent-primary text-black'
                : 'bg-transparent text-text-secondary hover:bg-hover'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`min-h-[40px] px-4 rounded-[var(--radius-sm)] text-xs font-semibold cursor-pointer border-0 ${
              viewMode === 'list'
                ? 'bg-accent-primary text-black'
                : 'bg-transparent text-text-secondary hover:bg-hover'
            }`}
          >
            List
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <RoadmapStatusIcon status="done" size={16} /> Done
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RoadmapStatusIcon status="progress" done={1} total={2} size={16} /> In progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RoadmapStatusIcon status="later" isNext size={16} /> Suggested next
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RoadmapStatusIcon status="later" size={16} /> Later
          </span>
        </div>
      </div>

      {/* Interactive precomputed layered Map */}
      {viewMode === 'map' && (
        <div
          ref={mapVpRef}
          className={`relative h-[clamp(480px,70vh,760px)] rounded-[var(--radius-md)] border border-border-section bg-recessed overflow-hidden select-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={(e) => {
            if (e.target.closest('button')) return;
            setDragging(true);
            dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragging || !dragStartRef.current) return;
            setPan({
              x: e.clientX - dragStartRef.current.x,
              y: e.clientY - dragStartRef.current.y,
            });
          }}
          onPointerUp={() => {
            setDragging(false);
            dragStartRef.current = null;
          }}
        >
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="w-10 h-10 rounded-[var(--radius-sm)] bg-surface border border-border-section text-text-primary font-bold cursor-pointer hover:bg-hover"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
              className="w-10 h-10 rounded-[var(--radius-sm)] bg-surface border border-border-section text-text-primary font-bold cursor-pointer hover:bg-hover"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Fit map"
              onClick={fitMap}
              className="w-10 h-10 rounded-[var(--radius-sm)] bg-surface border border-border-section text-text-primary text-[11px] font-mono cursor-pointer hover:bg-hover"
            >
              Fit
            </button>
          </div>

          <div
            style={{
              width: layout.W,
              height: layout.H,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
            className="absolute left-0 top-0"
          >
            {(layout.bands || []).map((band) => (
              <div
                key={band.id}
                style={{ top: band.top, height: band.h }}
                className={`absolute left-0 right-0 border-t border-border-subtle ${
                  band.odd ? 'bg-white/[0.02]' : 'bg-transparent'
                }`}
              >
                <div className="absolute left-4 top-3 pointer-events-none">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-primary m-0">
                    Milestone
                  </p>
                  <p className="font-display text-base font-semibold text-text-primary m-0">
                    {band.title}
                  </p>
                </div>
              </div>
            ))}

            <svg
              width={layout.W}
              height={layout.H}
              className="absolute left-0 top-0 pointer-events-none overflow-visible"
              aria-hidden="true"
            >
              {(layout.edges || []).map(([a, b]) => {
                const done = progress.nodes[a]?.status === 'done';
                return (
                  <path
                    key={`${a}->${b}`}
                    d={edgePath(layout.pos, a, b)}
                    fill="none"
                    stroke={done ? 'var(--accent-primary)' : 'var(--border-section)'}
                    strokeWidth={done ? 2.5 : 2}
                  />
                );
              })}
            </svg>

            {(roadmap.nodes || []).map((node) => {
              const p = layout.pos[node.id];
              if (!p) return null;
              const ns = progress.nodes[node.id] || { done: 0, total: 0, status: 'later' };
              const isNext = progress.suggestedNextId === node.id;
              const stateLabel = isNext
                ? ROADMAP_STATE_LABELS.next
                : ROADMAP_STATE_LABELS[ns.status];
              return (
                <button
                  key={node.id}
                  id={`rm-node-${node.id}`}
                  type="button"
                  onClick={(e) => openNode(node.id, e.currentTarget)}
                  onKeyDown={(e) => handleMapKeyDown(e, node.id)}
                  style={{ left: p.x, top: p.y, width: NW, height: NH }}
                  className={`absolute flex items-center gap-2.5 px-3 text-left rounded-[var(--radius-md)] border transition-colors cursor-pointer ${
                    isNext
                      ? 'bg-elevated border-accent-primary shadow-[0_0_0_4px_rgba(163,230,53,0.12)]'
                      : selectedNodeId === node.id
                        ? 'bg-elevated border-text-primary'
                        : 'bg-surface border-border-section hover:bg-elevated'
                  }`}
                >
                  <RoadmapStatusIcon
                    status={ns.status}
                    isNext={isNext}
                    done={ns.done}
                    total={ns.total}
                  />
                  <span className="min-w-0 flex flex-col gap-0.5">
                    <span className="text-[13px] font-semibold text-text-primary leading-tight line-clamp-2">
                      {node.title}
                    </span>
                    <span className="text-[11px] font-mono text-text-muted truncate">
                      {stateLabel} · {ns.done}/{ns.total}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SEO Server-Rendered List view (always rendered in HTML when viewMode === 'list', or via details below) */}
      <section aria-label="Roadmap curriculum list" className="space-y-8">
        {(roadmap.milestones || []).map((m) => {
          const mNodes = (roadmap.nodes || []).filter((n) => n.milestone === m.id);
          if (mNodes.length === 0) return null;
          return (
            <div key={m.id} className="space-y-3">
              <div className="border-b border-border-subtle pb-2 flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent-primary m-0">
                    Milestone
                  </p>
                  <h2 className="font-display text-xl font-semibold text-text-primary m-0">
                    {m.title}
                  </h2>
                </div>
                <span className="text-xs font-mono text-text-muted">{mNodes.length} topics</span>
              </div>

              <div className="space-y-3">
                {mNodes.map((node) => {
                  const ns = progress.nodes[node.id] || { done: 0, total: 0, status: 'later' };
                  const isNext = progress.suggestedNextId === node.id;
                  const stateLabel = isNext
                    ? ROADMAP_STATE_LABELS.next
                    : ROADMAP_STATE_LABELS[ns.status];
                  const visibleItems = (node.items || []).filter((it) => it.exists !== false);

                  return (
                    <Card
                      key={node.id}
                      className={`p-4 space-y-2.5 ${isNext ? 'border-accent-primary' : ''}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-3 min-w-0">
                          <RoadmapStatusIcon
                            status={ns.status}
                            isNext={isNext}
                            done={ns.done}
                            total={ns.total}
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={(e) => openNode(node.id, e.currentTarget)}
                              className="text-left text-base font-semibold text-text-primary bg-transparent border-0 p-0 cursor-pointer hover:underline"
                            >
                              {node.title}
                            </button>
                            <p className="text-sm text-text-muted m-0">{node.summary}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Chip>{stateLabel}</Chip>
                          <span className="text-xs font-mono text-text-muted">
                            {ns.done}/{ns.total} · {node.minutes}m
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pl-10">
                        {visibleItems.map((it) => {
                          const href = getRoadmapItemHref(it);
                          if (!href) return null;
                          return (
                            <Link
                              key={`${node.id}-${it.type}-${it.ref}`}
                              href={href}
                              className="text-xs font-mono px-2 py-1 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-text-secondary hover:border-accent-primary hover:text-accent-primary no-underline"
                            >
                              {it.title || it.ref}
                            </Link>
                          );
                        })}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Slide-over drawer (desktop) / bottom sheet (mobile) */}
      {selectedNode && (
        <>
          <div
            className="fixed inset-0 bg-black/60 z-40"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="rm-drawer-title"
            className="fixed z-50 bg-surface border-border-section flex flex-col bottom-0 left-0 right-0 max-h-[88vh] rounded-t-[var(--radius-lg)] border-t md:top-0 md:left-auto md:w-[440px] md:max-h-none md:rounded-none md:border-t-0 md:border-l"
          >
            <div className="flex items-start justify-between gap-3 p-5 border-b border-border-subtle">
              <div className="space-y-1 min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-wider text-accent-primary m-0">
                  {progress.suggestedNextId === selectedNode.id
                    ? ROADMAP_STATE_LABELS.next
                    : ROADMAP_STATE_LABELS[progress.nodes[selectedNode.id]?.status || 'later']}
                </p>
                <h2
                  id="rm-drawer-title"
                  ref={drawerHeadingRef}
                  tabIndex={-1}
                  className="font-display text-xl font-semibold text-text-primary m-0 focus:outline-none"
                >
                  {selectedNode.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close topic drawer"
                onClick={closeDrawer}
                className="min-w-[40px] min-h-[40px] rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-text-primary cursor-pointer hover:bg-hover"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <p className="text-sm text-text-secondary m-0">{selectedNode.why}</p>

              {(selectedNode.requires || []).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted m-0">
                    Helpful background (optional)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedNode.requires.map((reqId) => {
                      const reqNode = nodesById[reqId];
                      if (!reqNode) return null;
                      return (
                        <button
                          key={reqId}
                          type="button"
                          onClick={() => openNode(reqId)}
                          className="text-xs px-3 py-1.5 rounded-full border border-border-subtle bg-elevated text-text-primary hover:border-accent-primary cursor-pointer"
                        >
                          {reqNode.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-text-muted m-0">
                  Resources ({progress.nodes[selectedNode.id]?.done || 0}/
                  {progress.nodes[selectedNode.id]?.total || 0})
                </h3>
                <ul className="divide-y divide-border-subtle list-none p-0 m-0">
                  {(selectedNode.items || []).map((item) => {
                    const key = roadmapItemKey(selectedNode.id, item);
                    const checked = Boolean(doneMap[key]);
                    const href = item.exists !== false ? getRoadmapItemHref(item) : null;
                    const typeLabel = ROADMAP_ITEM_ROUTES[item.type]?.label || item.type;
                    if (!href && item.exists === false) return null;
                    return (
                      <li key={key} className="flex items-center justify-between gap-2 py-2.5">
                        <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => toggleItems(selectedNode, [item], e.target.checked)}
                            className="w-5 h-5 accent-[var(--accent-primary)] shrink-0 cursor-pointer"
                          />
                          <span className="min-w-0">
                            <span
                              className={`block text-sm truncate ${
                                checked ? 'line-through text-text-muted' : 'text-text-primary'
                              }`}
                            >
                              {item.title || item.ref}
                            </span>
                            <span className="block text-[11px] font-mono text-text-muted">
                              {typeLabel}
                            </span>
                          </span>
                        </label>
                        {href && (
                          <Link
                            href={href}
                            className="text-xs font-semibold text-accent-primary hover:underline px-2 py-1 shrink-0 no-underline"
                          >
                            Open →
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="p-4 border-t border-border-subtle grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const allDone = progress.nodes[selectedNode.id]?.status === 'done';
                  toggleItems(selectedNode, selectedNode.items || [], !allDone);
                }}
                className="col-span-2 ca-btn-primary min-h-[42px] px-4 rounded-[var(--radius-sm)] text-xs font-semibold cursor-pointer"
              >
                {progress.nodes[selectedNode.id]?.status === 'done'
                  ? 'Mark topic incomplete'
                  : 'Mark topic done'}
              </button>
              <button
                type="button"
                disabled={!prevNodeId}
                onClick={() => prevNodeId && openNode(prevNodeId)}
                className="min-h-[40px] px-3 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-xs text-text-primary cursor-pointer disabled:opacity-40"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={!followingNodeId}
                onClick={() => followingNodeId && openNode(followingNodeId)}
                className="min-h-[40px] px-3 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-xs text-text-primary cursor-pointer disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </aside>
        </>
      )}

      <div role="status" aria-live="polite" className="sr-only">
        {liveMsg}
      </div>
    </div>
  );
}

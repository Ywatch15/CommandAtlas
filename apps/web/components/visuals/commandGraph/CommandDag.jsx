'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import InfoPanel from './InfoPanel.jsx';
import { buildGraph } from '@/lib/commandGraph/layout.js';
import defaultNodes from '@/lib/commandGraph/nodes.js';
import { categories as defaultCategories } from '@/lib/commandGraph/categories.js';

const DagScene = dynamic(() => import('./DagScene.jsx'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 13,
        color: '#94a3b8',
      }}
    >
      Loading 3D Linux DAG…
    </div>
  ),
});

const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function useNarrow(px = 820) {
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(max-width:${px}px)`).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width:${px}px)`);
    const fn = () => setNarrow(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [px]);
  return narrow;
}

export default function CommandDag({
  nodes = defaultNodes,
  categories = defaultCategories,
  showPanel = true,
  theme: controlledTheme,
  onToggleTheme,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [internalTheme, setInternalTheme] = useState('dark');
  const narrow = useNarrow();

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const glass = {
    background: isLight ? 'rgba(255,255,255,.84)' : 'rgba(8,12,24,.72)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: isLight ? '1px solid rgba(15,23,42,.12)' : '1px solid rgba(255,255,255,.09)',
    borderRadius: 12,
  };

  const graph = useMemo(() => buildGraph(nodes), [nodes]);
  const selected = graph.nodes.find((n) => n.id === selectedId) || null;
  const activeCategories = filter ? new Set([filter]) : null;

  const usedCategories = Object.keys(categories).filter((k) => nodes.some((n) => n.category === k));
  const sortedNodes = useMemo(
    () => [...nodes].sort((a, b) => a.label.localeCompare(b.label)),
    [nodes]
  );

  const btn = (active) => ({
    ...glass,
    padding: '7px 12px',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer',
    color: active ? (isLight ? '#ffffff' : '#0b1020') : isLight ? '#334155' : '#cbd5e1',
    background: active ? (isLight ? '#0f172a' : '#e2e8f0') : glass.background,
  });

  const panelVisible = showPanel && (!narrow || selected);

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: narrow ? 'column' : 'row',
        width: '100%',
        height: narrow ? 'auto' : 'calc(100vh - 7rem)',
        minHeight: narrow ? 0 : 560,
        background: isLight ? '#e2e8f0' : '#060913',
        overflow: narrow ? 'visible' : 'hidden',
      }}
    >
      {/* ── mobile header (normal flow, never overlaps 3D canvas) ── */}
      {narrow && (
        <div
          style={{
            padding: '14px 14px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            borderBottom: isLight
              ? '1px solid rgba(15,23,42,.1)'
              : '1px solid rgba(255,255,255,.08)',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 11,
                letterSpacing: 3,
                color: isLight ? '#0284c7' : '#38bdf8',
                fontWeight: 700,
              }}
            >
              $ LINUX · DAG
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: isLight ? '#0f172a' : '#f1f5f9',
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            >
              {nodes.length} commands · {graph.edges.length} dependencies
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {usedCategories.map((k) => {
              const on = filter === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(on ? null : k)}
                  style={{
                    ...glass,
                    flexShrink: 0,
                    borderRadius: 999,
                    padding: '4px 11px',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    color: isLight ? '#0f172a' : '#e2e8f0',
                    borderColor: on ? categories[k].color : glass.border.split(' ').pop(),
                    background: on ? `${categories[k].color}33` : glass.background,
                    opacity: filter && !on ? 0.55 : 1,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      borderRadius: 99,
                      marginRight: 6,
                      background: categories[k].color,
                      boxShadow: `0 0 8px ${categories[k].color}`,
                    }}
                  />
                  {categories[k].label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 3D stage ── */}
      <div
        style={{
          position: 'relative',
          flex: narrow ? 'none' : 1,
          width: narrow ? '100%' : 'auto',
          height: narrow ? 360 : '100%',
          minWidth: 0,
          minHeight: 0,
        }}
      >
        <DagScene
          nodes={nodes}
          categories={categories}
          selectedId={selectedId}
          onSelect={setSelectedId}
          activeCategories={activeCategories}
          autoRotate={autoRotate}
          isLight={isLight}
        />

        {/* desktop title + legend overlay */}
        {!narrow && (
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              right: 14,
              pointerEvents: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 11,
                  letterSpacing: 3,
                  color: isLight ? '#0284c7' : '#38bdf8',
                  fontWeight: 700,
                }}
              >
                $ LINUX · DAG
              </div>
              <div
                style={{
                  fontSize: 21,
                  fontWeight: 700,
                  color: isLight ? '#0f172a' : '#f1f5f9',
                  fontFamily: 'Inter, system-ui, sans-serif',
                }}
              >
                {nodes.length} commands · {graph.edges.length} dependencies
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, pointerEvents: 'auto' }}>
              {usedCategories.map((k) => {
                const on = filter === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(on ? null : k)}
                    style={{
                      ...glass,
                      borderRadius: 999,
                      padding: '4px 11px',
                      fontSize: 11.5,
                      cursor: 'pointer',
                      color: isLight ? '#0f172a' : '#e2e8f0',
                      borderColor: on ? categories[k].color : glass.border.split(' ').pop(),
                      background: on ? `${categories[k].color}33` : glass.background,
                      opacity: filter && !on ? 0.55 : 1,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        width: 8,
                        height: 8,
                        borderRadius: 99,
                        marginRight: 6,
                        background: categories[k].color,
                        boxShadow: `0 0 8px ${categories[k].color}`,
                      }}
                    />
                    {categories[k].label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* desktop view controls overlay */}
        {!narrow && (
          <div
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              display: 'flex',
              gap: 8,
            }}
          >
            <button
              type="button"
              style={btn(false)}
              onClick={handleToggleTheme}
              aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {isLight ? '🌙 Dark' : '☀ Light'}
            </button>
            <button type="button" style={btn(autoRotate)} onClick={() => setAutoRotate((v) => !v)}>
              {autoRotate ? '⟳ Auto-rotate on' : '⟳ Auto-rotate off'}
            </button>
            <button
              type="button"
              style={btn(false)}
              onClick={() => {
                setSelectedId(null);
                setFilter(null);
              }}
            >
              Reset
            </button>
          </div>
        )}

        {/* desktop quick jump list overlay */}
        {!narrow && (
          <div
            style={{
              position: 'absolute',
              left: 14,
              right: 14,
              bottom: 14,
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              paddingBottom: 2,
            }}
          >
            {sortedNodes.map((n) => {
              const c = categories[n.category]?.color || '#94a3b8';
              const on = n.id === selectedId;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(on ? null : n.id)}
                  style={{
                    ...glass,
                    flexShrink: 0,
                    fontFamily: mono,
                    fontSize: 12,
                    padding: '5px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    color: on ? '#0b1020' : isLight ? '#0f172a' : '#dbe4f3',
                    background: on ? c : glass.background,
                    borderColor: on ? c : isLight ? 'rgba(15,23,42,.12)' : 'rgba(255,255,255,.09)',
                  }}
                >
                  {n.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── mobile controls + quick jump bar (normal flow below 3D canvas) ── */}
      {narrow && (
        <div
          style={{
            padding: '10px 14px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            borderTop: isLight ? '1px solid rgba(15,23,42,.1)' : '1px solid rgba(255,255,255,.08)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              style={btn(false)}
              onClick={handleToggleTheme}
              aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {isLight ? '🌙 Dark' : '☀ Light'}
            </button>
            <button type="button" style={btn(autoRotate)} onClick={() => setAutoRotate((v) => !v)}>
              {autoRotate ? '⟳ Rotating' : '⟳ Paused'}
            </button>
            <button
              type="button"
              style={btn(false)}
              onClick={() => {
                setSelectedId(null);
                setFilter(null);
              }}
            >
              Reset
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {sortedNodes.map((n) => {
              const c = categories[n.category]?.color || '#94a3b8';
              const on = n.id === selectedId;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(on ? null : n.id)}
                  style={{
                    ...glass,
                    flexShrink: 0,
                    fontFamily: mono,
                    fontSize: 12,
                    padding: '5px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    color: on ? '#0b1020' : isLight ? '#0f172a' : '#dbe4f3',
                    background: on ? c : glass.background,
                    borderColor: on ? c : isLight ? 'rgba(15,23,42,.12)' : 'rgba(255,255,255,.09)',
                  }}
                >
                  {n.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── side panel ── */}
      {panelVisible && (
        <div
          style={{
            flexShrink: 0,
            width: narrow ? '100%' : 410,
            height: narrow ? 'auto' : '100%',
            maxHeight: narrow ? '65vh' : 'none',
          }}
        >
          <InfoPanel
            node={selected}
            graph={graph}
            categories={categories}
            onSelect={setSelectedId}
            onClose={() => setSelectedId(null)}
            isLight={isLight}
            key={selected ? selected.id : 'none'}
          />
        </div>
      )}
    </div>
  );
}

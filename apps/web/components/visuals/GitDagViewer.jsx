'use client';

// GitDagViewer.jsx — drop-in widget: 3D canvas + step player + captions.
// Styling is inline on purpose so it keeps the exact interactive-3d-git-dag look,
// with an added dark/light toggle.
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { KIND_COLORS, REF_COLORS } from '@/lib/gitDag/helpers.js';

const DagScene = dynamic(() => import('./DagScene.jsx'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        font: '600 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        color: '#94a3b8',
      }}
    >
      Loading 3D scene…
    </div>
  ),
});

const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const KIND_LABEL = {
  commit: 'commit',
  staged: 'staged (index)',
  work: 'modified file',
  untracked: 'untracked file',
  tracked: 'tracked file',
  stash: 'stash entry',
  note: 'object / artifact',
};

function getThemeStyles(isLight) {
  return {
    root: {
      position: 'relative',
      width: '100%',
      overflow: 'hidden',
      borderRadius: 16,
      background: isLight
        ? 'radial-gradient(1200px 600px at 50% 0%, #e0f2fe 0%, #f1f5f9 55%, #e2e8f0 100%)'
        : 'radial-gradient(1200px 600px at 50% 0%, #14203d 0%, #0a1020 55%, #05080f 100%)',
      color: isLight ? '#0f172a' : '#e2e8f0',
      fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, sans-serif',
      border: isLight ? '1px solid rgba(15,23,42,.12)' : '1px solid rgba(148,163,184,.15)',
    },
    pill: {
      background: isLight ? 'rgba(255,255,255,.84)' : 'rgba(15,23,42,.72)',
      backdropFilter: 'blur(10px)',
      border: isLight ? '1px solid rgba(15,23,42,.12)' : '1px solid rgba(148,163,184,.2)',
      borderRadius: 12,
    },
    btn: (active) => ({
      cursor: 'pointer',
      font: `600 12px ${mono}`,
      color: active ? (isLight ? '#ffffff' : '#06121f') : isLight ? '#334155' : '#cbd5e1',
      background: active
        ? isLight
          ? '#0284c7'
          : '#38bdf8'
        : isLight
          ? 'rgba(241,245,249,.92)'
          : 'rgba(30,41,59,.8)',
      border: isLight ? '1px solid rgba(15,23,42,.14)' : '1px solid rgba(148,163,184,.25)',
      borderRadius: 8,
      padding: '6px 10px',
    }),
  };
}

export default function GitDagViewer({
  scenario,
  height = 560,
  autoPlay = false,
  interval = 3600,
  theme: controlledTheme,
  onToggleTheme,
  style,
}) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [orbit, setOrbit] = useState(false);
  const [hover, setHover] = useState(null);
  const [internalTheme, setInternalTheme] = useState('dark');

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const S = useMemo(() => getThemeStyles(isLight), [isLight]);

  const handleToggleTheme = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      setInternalTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    }
  };

  const total = scenario.steps.length;
  const step = scenario.steps[i] || scenario.steps[0];

  useEffect(() => {
    setI(0);
  }, [scenario]);

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setI((v) => (v + 1) % total), interval);
    return () => clearInterval(t);
  }, [playing, total, interval]);

  const legend = useMemo(() => {
    const kinds = new Set();
    scenario.steps.forEach((s) => s.nodes.forEach((n) => kinds.add(n.remote ? 'remote' : n.kind)));
    return [...kinds];
  }, [scenario]);

  return (
    <div style={{ ...S.root, height, ...style }}>
      <DagScene
        scenario={scenario}
        stepIndex={i}
        autoRotate={orbit}
        onHover={setHover}
        isLight={isLight}
      />

      {/* header */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 14,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          pointerEvents: 'none',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ ...S.pill, padding: '10px 14px', maxWidth: 520 }}>
          <div style={{ font: `700 18px ${mono}`, color: isLight ? '#0369a1' : '#7dd3fc' }}>
            {scenario.command}
          </div>
          <div style={{ fontSize: 12.5, color: isLight ? '#475569' : '#94a3b8', marginTop: 2 }}>
            {scenario.summary}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto', alignSelf: 'flex-start' }}>
          <button
            type="button"
            style={S.btn(false)}
            onClick={handleToggleTheme}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {isLight ? '🌙 Dark' : '☀ Light'}
          </button>
          <button type="button" style={S.btn(orbit)} onClick={() => setOrbit((v) => !v)}>
            ⟳ orbit
          </button>
          <button type="button" style={S.btn(playing)} onClick={() => setPlaying((v) => !v)}>
            {playing ? '❚❚ pause' : '▶ play'}
          </button>
        </div>
      </div>

      {/* hover card */}
      {hover && (
        <div
          style={{
            ...S.pill,
            position: 'absolute',
            top: 84,
            right: 14,
            padding: '8px 12px',
            fontSize: 12,
            maxWidth: 260,
          }}
        >
          <div
            style={{
              font: `700 12px ${mono}`,
              color: isLight ? '#0f172a' : '#f1f5f9',
              whiteSpace: 'pre-wrap',
            }}
          >
            {hover.label ?? hover.id}
          </div>
          <div style={{ color: isLight ? '#475569' : '#94a3b8', marginTop: 2 }}>
            {hover.remote ? 'remote commit' : KIND_LABEL[hover.kind] || hover.kind}
          </div>
          {hover.msg && (
            <div style={{ color: isLight ? '#334155' : '#cbd5e1', marginTop: 4 }}>{hover.msg}</div>
          )}
        </div>
      )}

      {/* legend */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 150,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          pointerEvents: 'none',
        }}
      >
        {legend.map((k) => (
          <div
            key={k}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              color: isLight ? '#475569' : '#94a3b8',
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: k === 'commit' || k === 'remote' ? 99 : 2,
                background: KIND_COLORS[k],
              }}
            />
            {k === 'remote' ? 'remote commit' : KIND_LABEL[k] || k}
          </div>
        ))}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: isLight ? '#475569' : '#94a3b8',
          }}
        >
          <span style={{ width: 9, height: 9, borderRadius: 99, background: REF_COLORS.head }} />{' '}
          HEAD / refs float above nodes
        </div>
      </div>

      {/* caption + controls */}
      <div
        style={{
          ...S.pill,
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 14,
          padding: '12px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ font: `600 11px ${mono}`, color: isLight ? '#64748b' : '#64748b' }}>
            STEP {i + 1}/{total}
          </span>
          <span style={{ fontWeight: 700, fontSize: 14 }}>{step.title}</span>
          {step.cmd && (
            <code
              style={{
                font: `600 12px ${mono}`,
                background: isLight ? '#0f172a' : '#020617',
                color: '#86efac',
                padding: '3px 9px',
                borderRadius: 6,
                border: '1px solid rgba(134,239,172,.25)',
              }}
            >
              $ {step.cmd}
            </code>
          )}
        </div>
        <div
          style={{
            fontSize: 13,
            color: isLight ? '#334155' : '#cbd5e1',
            marginTop: 6,
            lineHeight: 1.5,
          }}
        >
          {step.caption}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <button
            type="button"
            style={S.btn(false)}
            onClick={() => setI((v) => (v - 1 + total) % total)}
          >
            ◀ prev
          </button>
          <div style={{ display: 'flex', gap: 6, flex: 1, justifyContent: 'center' }}>
            {scenario.steps.map((_, n) => (
              <button
                key={n}
                type="button"
                aria-label={`step ${n + 1}`}
                onClick={() => setI(n)}
                style={{
                  cursor: 'pointer',
                  height: 8,
                  width: n === i ? 26 : 8,
                  borderRadius: 99,
                  border: 0,
                  background:
                    n === i ? (isLight ? '#0284c7' : '#38bdf8') : isLight ? '#cbd5e1' : '#334155',
                  transition: 'all .25s',
                }}
              />
            ))}
          </div>
          <button type="button" style={S.btn(false)} onClick={() => setI((v) => (v + 1) % total)}>
            next ▶
          </button>
        </div>
      </div>
    </div>
  );
}

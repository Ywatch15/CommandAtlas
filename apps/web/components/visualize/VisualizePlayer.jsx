'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { runVisualScenario } from '@/lib/visualize/runner.js';
import { getVisualizerEngine } from '@/lib/visualize/registry.js';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  resolveEffectiveEffects,
  shouldUse3DRenderer,
} from '@/lib/displayPrefs.js';
import PermissionCubeSVG from './PermissionCubeSVG.jsx';
import GitGraphSVG from './GitGraphSVG.jsx';
import ProcessTreeSVG from './ProcessTreeSVG.jsx';

const PermissionCube3D = dynamic(() => import('./PermissionCube3D.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[310px] rounded-[var(--radius-md)] bg-[#050505] border border-border-subtle flex items-center justify-center text-[13px] text-text-muted">
      Loading 3D canvas…
    </div>
  ),
});

const GitGraph3D = dynamic(() => import('./GitGraph3D.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[310px] rounded-[var(--radius-md)] bg-[#050505] border border-border-subtle flex items-center justify-center text-[13px] text-text-muted">
      Loading 3D canvas…
    </div>
  ),
});

const ProcessTree3D = dynamic(() => import('./ProcessTree3D.jsx'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[310px] rounded-[var(--radius-md)] bg-[#050505] border border-border-subtle flex items-center justify-center text-[13px] text-text-muted">
      Loading 3D canvas…
    </div>
  ),
});

function detectWebGL2() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGL2RenderingContext && canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

export default function VisualizePlayer({ scenario }) {
  const sim = useMemo(() => runVisualScenario(scenario), [scenario]);
  const frames = sim.frames;

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showCommand, setShowCommand] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_DISPLAY_PREFS);
  const [manualMode, setManualMode] = useState(null); // null | '2d' | '3d'
  const [hasWebGL2, setHasWebGL2] = useState(false);
  const [interactiveState, setInteractiveState] = useState(null);

  useEffect(() => {
    setHasWebGL2(detectWebGL2());
    let active = true;
    loadDisplayPrefs().then((p) => {
      if (active) setPrefs(p);
    });
    const onPrefs = (e) => {
      if (e.detail) setPrefs(e.detail);
    };
    window.addEventListener(DISPLAY_PREFS_EVENT, onPrefs);

    // Read #step=N hash if present
    const hash = window.location.hash || '';
    const m = hash.match(/step=(\d+)/);
    if (m) {
      const idx = Math.max(0, Math.min(frames.length - 1, Number(m[1])));
      setStepIdx(idx);
    }
    return () => {
      active = false;
      window.removeEventListener(DISPLAY_PREFS_EVENT, onPrefs);
    };
  }, [frames.length]);

  useEffect(() => {
    setInteractiveState(null);
  }, [stepIdx, scenario.id]);

  const effectiveEffects = resolveEffectiveEffects(prefs);
  const reducedMotion = effectiveEffects !== 'full';

  const use3D = useMemo(() => {
    const pref = manualMode || prefs.visualizerRenderer || 'auto';
    const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory : 8;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    return shouldUse3DRenderer({
      pref,
      hasWebGL2,
      reducedMotion,
      effectiveEffects,
      deviceMemory: mem,
      viewportWidth: vw,
    });
  }, [manualMode, prefs.visualizerRenderer, hasWebGL2, reducedMotion, effectiveEffects]);

  // Playback timer
  useEffect(() => {
    if (!playing) return undefined;
    const ms = Math.round(1400 / speed);
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(id);
  }, [playing, speed, frames.length]);

  const goStep = useCallback(
    (next) => {
      setPlaying(false);
      setStepIdx(Math.max(0, Math.min(frames.length - 1, next)));
    },
    [frames.length]
  );

  // Keyboard shortcuts: Space, ArrowLeft/Right, Home/End, +/-
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goStep(stepIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goStep(stepIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goStep(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goStep(frames.length - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setSpeed((s) => (s === 0.5 ? 1 : 2));
      } else if (e.key === '-') {
        e.preventDefault();
        setSpeed((s) => (s === 2 ? 1 : 0.5));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepIdx, frames.length, goStep]);

  const currentFrame = frames[stepIdx] || frames[0];
  const displayState = interactiveState || currentFrame.state;
  const pct = frames.length > 1 ? Math.round((stepIdx / (frames.length - 1)) * 100) : 100;

  const handleToggleBit = (role, bit) => {
    const engine = getVisualizerEngine(scenario.engine);
    if (!engine) return;
    setPlaying(false);
    setInteractiveState(engine.step(displayState, `toggle ${role} ${bit}`));
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(displayState.lastCommand || currentFrame.commandText);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#step=${stepIdx}`;
    window.history.replaceState(null, '', `#step=${stepIdx}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1500);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-20 sm:pb-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-mono text-text-muted mb-1">
            <Link href="/visualize" className="hover:text-text-primary">
              &larr; All Visualizers
            </Link>
            <span>/</span>
            <span className="text-accent-primary">{scenario.engine}</span>
            <span>·</span>
            <span className="capitalize">{scenario.level}</span>
          </div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-medium text-text-primary m-0">
            {scenario.title}
          </h1>
          <p className="text-[13.5px] text-text-secondary mt-1 mb-0">{scenario.summary}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setManualMode(use3D ? '2d' : '3d')}
            disabled={!hasWebGL2 && !use3D}
            className="ca-press px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[12.5px] font-mono text-text-primary cursor-pointer disabled:opacity-50"
          >
            {use3D ? 'Switch to 2D SVG' : 'Switch to 3D'}
          </button>
          <button
            type="button"
            onClick={handleShareLink}
            className="ca-press px-3 py-1.5 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[12.5px] font-mono text-accent-primary cursor-pointer"
          >
            {copiedLink ? 'Link Copied' : 'Share Step'}
          </button>
        </div>
      </header>

      {/* Main Canvas Stage */}
      <div className="ca-card p-4 sm:p-5 flex flex-col gap-4">
        {scenario.engine === 'process-tree' ? (
          use3D ? (
            <ProcessTree3D
              state={displayState}
              highlight={currentFrame.highlight}
              reducedMotion={reducedMotion}
            />
          ) : (
            <ProcessTreeSVG state={displayState} highlight={currentFrame.highlight} />
          )
        ) : scenario.engine === 'git-graph' ? (
          use3D ? (
            <GitGraph3D
              state={displayState}
              highlight={currentFrame.highlight}
              reducedMotion={reducedMotion}
            />
          ) : (
            <GitGraphSVG state={displayState} highlight={currentFrame.highlight} />
          )
        ) : use3D ? (
          <PermissionCube3D
            state={displayState}
            highlight={currentFrame.highlight}
            reducedMotion={reducedMotion}
          />
        ) : (
          <PermissionCubeSVG
            state={displayState}
            highlight={currentFrame.highlight}
            onToggle={handleToggleBit}
          />
        )}

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 w-full rounded-full bg-recessed overflow-hidden"
        >
          <div
            className="h-full w-full bg-accent-primary transition-transform duration-150"
            style={{ transform: `scaleX(${pct / 100})`, transformOrigin: 'left center' }}
          />
        </div>

        {/* Caption & Screen-reader Live Transcript */}
        <div
          className="p-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle"
          aria-live="polite"
        >
          <div className="text-[12px] font-mono text-accent-primary mb-1">
            Step {stepIdx + 1} of {frames.length}
          </div>
          <p className="text-[14px] text-text-primary m-0">{currentFrame.caption}</p>
          <p className="text-[12px] font-mono text-text-muted mt-1 mb-0">
            {currentFrame.textDescription}
          </p>
        </div>

        {/* Command Box */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowCommand((s) => !s)}
            className="text-[12.5px] font-mono text-text-secondary hover:text-text-primary bg-transparent border-0 p-0 cursor-pointer"
          >
            {showCommand ? 'Hide command' : 'Show command'}
          </button>
          {showCommand && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[#050505] border border-border-subtle font-mono text-[13px] text-accent-primary">
              <code>$ {displayState.lastCommand || currentFrame.commandText}</code>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="px-2 py-0.5 rounded bg-elevated border border-border-subtle text-[11px] text-text-primary cursor-pointer"
              >
                {copiedCmd ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Player Controls (sticky bottom on mobile) */}
      <div className="ca-card p-3 flex flex-wrap items-center justify-between gap-3 fixed bottom-0 left-0 right-0 z-40 sm:static rounded-none sm:rounded-[var(--radius-md)]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => goStep(0)}
            aria-label="Restart"
            className="px-2.5 py-1.5 rounded bg-recessed border border-border-subtle text-[12px] text-text-primary cursor-pointer"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={() => goStep(stepIdx - 1)}
            disabled={stepIdx === 0}
            aria-label="Step back"
            className="px-2.5 py-1.5 rounded bg-recessed border border-border-subtle text-[12px] text-text-primary cursor-pointer disabled:opacity-40"
          >
            ◀
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause' : 'Play'}
            className="ca-btn-primary px-3.5 py-1.5 rounded text-[12.5px] font-semibold cursor-pointer"
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => goStep(stepIdx + 1)}
            disabled={stepIdx >= frames.length - 1}
            aria-label="Step forward"
            className="px-2.5 py-1.5 rounded bg-recessed border border-border-subtle text-[12px] text-text-primary cursor-pointer disabled:opacity-40"
          >
            ▶
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(0, frames.length - 1)}
          value={stepIdx}
          onChange={(e) => goStep(Number(e.target.value))}
          aria-label="Scrub steps"
          className="flex-1 min-w-[120px] accent-[var(--accent)]"
        />

        <div className="flex items-center gap-1">
          {[0.5, 1, 2].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={`px-2 py-1 rounded text-[11.5px] font-mono cursor-pointer border ${
                speed === sp
                  ? 'bg-accent-bg text-accent-primary border-accent-primary'
                  : 'bg-recessed text-text-muted border-border-subtle'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Step List */}
      <section aria-label="Scenario steps" className="ca-card p-4 flex flex-col gap-2">
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-text-muted m-0 mb-1">
          Steps
        </h2>
        {frames.map((fr, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => goStep(idx)}
            className={`text-left p-2.5 rounded-[var(--radius-sm)] border cursor-pointer flex items-center justify-between gap-3 ${
              idx === stepIdx
                ? 'bg-accent-bg border-accent-primary text-text-primary'
                : 'bg-recessed border-border-subtle text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="text-[13px]">
              <strong className="font-mono text-accent-primary mr-2">{idx + 1}.</strong>
              {fr.caption}
            </span>
            <code className="text-[11.5px] font-mono text-text-muted shrink-0">{fr.op}</code>
          </button>
        ))}
      </section>
    </div>
  );
}

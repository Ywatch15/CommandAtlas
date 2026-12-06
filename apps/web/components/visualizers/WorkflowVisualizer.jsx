'use client';

import React, { useEffect, useMemo, useState } from 'react';
import './visualizer.css';
import {
  DecisionTreeEngine,
  MatrixSimEngine,
  PipelineStripEngine,
  StateMapEngine,
  TopologyEngine,
} from './engines';

function getOrderedItems(config) {
  switch (config.engine) {
    case 'decision-tree':
      return config.nodes;
    case 'pipeline-strip':
      return config.stages;
    case 'topology':
      return [...config.nodes, ...config.flows];
    case 'state-map':
      return config.transitions;
    case 'matrix-sim':
      return config.presets;
    default:
      return [];
  }
}

function getActiveTrail(config, selected) {
  if (!selected) return [];
  if (config.engine === 'decision-tree') {
    const trail = [];
    let curr = config.nodes.find((n) => n.id === selected.id);
    while (curr) {
      trail.unshift(curr);
      curr = curr.parentId ? config.nodes.find((n) => n.id === curr.parentId) : null;
    }
    return trail;
  }
  if (config.engine === 'pipeline-strip') {
    return config.stages.filter((s) => s.stageNumber <= selected.stageNumber);
  }
  return [selected];
}

export function WorkflowVisualizer({ config, initialTheme = 'dark' }) {
  const [theme, setTheme] = useState(initialTheme);
  const items = useMemo(() => getOrderedItems(config), [config]);
  const [selected, setSelected] = useState(items[0] ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelected(items[0] ?? null);
    setIsPlaying(false);
    setCopied(false);
  }, [items]);

  useEffect(() => {
    if (!isPlaying || items.length <= 1) return undefined;
    const timer = setInterval(() => {
      setSelected((prev) => {
        const idx = items.findIndex((i) => i.id === prev?.id);
        return items[(idx + 1) % items.length];
      });
    }, 2400);
    return () => clearInterval(timer);
  }, [isPlaying, items]);

  if (!selected) return null;

  const trail = getActiveTrail(config, selected);
  const currentIdx = items.findIndex((i) => i.id === selected.id);
  const childBranches =
    config.engine === 'decision-tree' ? config.nodes.filter((n) => n.parentId === selected.id) : [];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selected.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="wv-root" data-theme={theme} aria-label={config.title}>
      <header className="wv-header">
        <div className="wv-title-group">
          <span className="wv-kicker">
            {config.category} · {config.engine} · Step {currentIdx + 1} of {items.length}
          </span>
          <h3 className="wv-title">{config.title}</h3>
          <p className="wv-subtitle">{config.subtitle}</p>
        </div>

        <div className="wv-controls">
          <button
            type="button"
            className={`wv-btn ${isPlaying ? 'wv-btn-accent' : ''}`}
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? '■ Stop Tour' : '▶ Auto-Play'}
          </button>
          <button
            type="button"
            className="wv-btn"
            onClick={() => {
              setIsPlaying(false);
              setSelected(items[(currentIdx + 1) % items.length]);
            }}
          >
            Next Step →
          </button>
          <button
            type="button"
            className="wv-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      {trail.length > 0 && (
        <div className="wv-breadcrumb" aria-label="Active execution path">
          <span className="wv-kicker" style={{ marginRight: 4 }}>
            ACTIVE PATH:
          </span>
          {trail.map((node, idx) => (
            <React.Fragment key={node.id}>
              <button
                type="button"
                className="wv-crumb-btn"
                data-current={node.id === selected.id}
                onClick={() => {
                  setIsPlaying(false);
                  setSelected(node);
                }}
              >
                {node.label}
              </button>
              {idx < trail.length - 1 && <span className="wv-crumb-sep">→</span>}
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="wv-body">
        <div className="wv-stage">
          {config.engine === 'decision-tree' && (
            <DecisionTreeEngine
              config={config}
              selectedId={selected.id}
              onSelect={(item) => {
                setIsPlaying(false);
                setSelected(item);
              }}
            />
          )}
          {config.engine === 'pipeline-strip' && (
            <PipelineStripEngine
              config={config}
              selectedId={selected.id}
              onSelect={(item) => {
                setIsPlaying(false);
                setSelected(item);
              }}
            />
          )}
          {config.engine === 'topology' && (
            <TopologyEngine
              config={config}
              selectedId={selected.id}
              onSelect={(item) => {
                setIsPlaying(false);
                setSelected(item);
              }}
            />
          )}
          {config.engine === 'state-map' && (
            <StateMapEngine
              config={config}
              selectedId={selected.id}
              onSelect={(item) => {
                setIsPlaying(false);
                setSelected(item);
              }}
            />
          )}
          {config.engine === 'matrix-sim' && (
            <MatrixSimEngine
              config={config}
              selectedId={selected.id}
              onSelect={(item) => {
                setIsPlaying(false);
                setSelected(item);
              }}
            />
          )}
        </div>

        <aside className="wv-inspector">
          <div className="wv-badge-row">
            <span className={`wv-badge wv-badge-${selected.risk}`}>
              {selected.risk === 'safe' && 'Safe / Read-Only'}
              {selected.risk === 'caution' && 'State-Changing'}
              {selected.risk === 'destructive' && 'Destructive / Verify First'}
            </span>
            {selected.branchCondition && (
              <span className="wv-branch-tag" style={{ marginBottom: 0 }}>
                {selected.branchCondition}
              </span>
            )}
          </div>

          <div>
            <h4 className="wv-title" style={{ fontSize: 16 }}>
              {selected.label}
            </h4>
            <p className="wv-subtitle" style={{ marginTop: 6 }}>
              {selected.explanation}
            </p>
          </div>

          {selected.warning && (
            <div className="wv-warn-box">
              <strong>⚠ Safety Gate:</strong> {selected.warning}
            </div>
          )}

          <div className="wv-terminal">
            <div className="wv-term-bar">
              <span className="wv-term-dots">
                <span className="wv-term-dot" />
                <span className="wv-term-dot" />
                <span className="wv-term-dot" />
                <span style={{ marginLeft: 6 }}>COMMAND</span>
              </span>
              <button type="button" className="wv-btn wv-btn-accent" onClick={handleCopy}>
                {copied ? 'Copied ✓' : 'Copy'}
              </button>
            </div>
            <pre className="wv-pre wv-cmd-text">$ {selected.command}</pre>
          </div>

          <div className="wv-terminal">
            <div className="wv-term-bar">
              <span>TERMINAL OUTPUT</span>
              <span>stdout</span>
            </div>
            <pre className="wv-pre">{selected.output}</pre>
          </div>

          {selected.whatToLookFor && (
            <div className="wv-info-box">
              <span className="wv-kicker" style={{ display: 'block', marginBottom: 4 }}>
                WHAT TO LOOK FOR
              </span>
              {selected.whatToLookFor}
            </div>
          )}

          {childBranches.length > 0 && (
            <div className="wv-next-branches">
              <span className="wv-kicker">FOLLOW OUTPUT BRANCH</span>
              {childBranches.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  className="wv-next-btn"
                  onClick={() => {
                    setIsPlaying(false);
                    setSelected(child);
                  }}
                >
                  <span>
                    <strong style={{ color: 'var(--wv-accent)' }}>
                      {child.branchCondition || 'Next'}:
                    </strong>{' '}
                    {child.label}
                  </span>
                  <span>→</span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      <footer className="wv-legend">
        <span>
          <span className="wv-dot" style={{ background: 'var(--wv-accent)' }} />
          Active Motion Path / Safe
        </span>
        <span>
          <span className="wv-dot" style={{ background: 'var(--wv-warn)' }} />
          State-Changing
        </span>
        <span>
          <span className="wv-dot" style={{ background: 'var(--wv-danger)' }} />
          Destructive (Dashed)
        </span>
      </footer>
    </section>
  );
}

'use client';

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

export function DecisionTreeEngine({ config, selectedId, onSelect }) {
  const containerRef = useRef(null);
  const nodeRefs = useRef({});
  const [edges, setEdges] = useState([]);

  const levels = Array.from(new Set(config.nodes.map((n) => n.level))).sort((a, b) => a - b);

  const pathIds = useMemo(() => {
    const ids = new Set();
    let cursor = config.nodes.find((n) => n.id === selectedId);
    while (cursor) {
      ids.add(cursor.id);
      cursor = cursor.parentId ? config.nodes.find((n) => n.id === cursor.parentId) : undefined;
    }
    return ids;
  }, [config.nodes, selectedId]);

  useLayoutEffect(() => {
    const computeEdges = () => {
      const container = containerRef.current;
      if (!container) return;
      const cRect = container.getBoundingClientRect();
      const nextEdges = [];

      for (const node of config.nodes) {
        if (!node.parentId) continue;
        const parentEl = nodeRefs.current[node.parentId];
        const childEl = nodeRefs.current[node.id];
        if (!parentEl || !childEl) continue;

        const pRect = parentEl.getBoundingClientRect();
        const chRect = childEl.getBoundingClientRect();

        const x1 = pRect.left - cRect.left + pRect.width / 2;
        const y1 = pRect.bottom - cRect.top;
        const x2 = chRect.left - cRect.left + chRect.width / 2;
        const y2 = chRect.top - cRect.top;
        const midY = y1 + (y2 - y1) * 0.52;

        const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
        const active = pathIds.has(node.id) && pathIds.has(node.parentId);

        nextEdges.push({
          id: `${node.parentId}->${node.id}`,
          d,
          active,
        });
      }
      setEdges(nextEdges);
    };

    computeEdges();
    const ro = new ResizeObserver(computeEdges);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', computeEdges);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeEdges);
    };
  }, [config, selectedId, pathIds]);

  const parentIdsWithChildren = new Set(config.nodes.map((n) => n.parentId).filter(Boolean));

  return (
    <div className="wv-tree-canvas" ref={containerRef}>
      <svg className="wv-tree-svg" aria-hidden="true">
        {edges.map((edge) => (
          <g key={edge.id}>
            {edge.active ? (
              <>
                <path d={edge.d} className="wv-edge-active-glow" />
                <path d={edge.d} className="wv-edge-active" />
                <circle r="3.5" className="wv-pulse-dot">
                  <animateMotion dur="1.4s" repeatCount="indefinite" path={edge.d} />
                </circle>
              </>
            ) : (
              <path d={edge.d} className="wv-edge-idle" />
            )}
          </g>
        ))}
      </svg>

      <div className="wv-tree-levels">
        {levels.map((lvl) => {
          const rowNodes = config.nodes.filter((n) => n.level === lvl);
          return (
            <div key={lvl} className="wv-tree-row">
              {rowNodes.map((node) => {
                const isOnPath = pathIds.has(node.id);
                const hasParent = Boolean(node.parentId);
                const hasChildren = parentIdsWithChildren.has(node.id);

                return (
                  <div
                    key={node.id}
                    className="wv-node-wrap"
                    data-on-path={isOnPath}
                    ref={(el) => {
                      nodeRefs.current[node.id] = el;
                    }}
                  >
                    {hasParent && <span className="wv-port wv-port-top" />}
                    <button
                      type="button"
                      className="wv-card"
                      data-risk={node.risk}
                      data-active={selectedId === node.id}
                      data-on-path={isOnPath}
                      onClick={() => onSelect(node)}
                    >
                      {node.branchCondition && (
                        <span className="wv-branch-tag">{node.branchCondition}</span>
                      )}
                      <span className="wv-card-label">{node.label}</span>
                      {node.sublabel && <span className="wv-card-sub">{node.sublabel}</span>}
                    </button>
                    {hasChildren && <span className="wv-port wv-port-bottom" />}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PipelineStripEngine({ config, selectedId, onSelect }) {
  const activeStage = config.stages.find((s) => s.id === selectedId) ?? config.stages[0];

  const inLines = activeStage.inputSample.trim().split('\n').length;
  const outLines = activeStage.outputSample.trim().split('\n').length;

  return (
    <div>
      <div className="wv-pipe-strip">
        {config.stages.map((stage, idx) => {
          const isReached = stage.stageNumber <= activeStage.stageNumber;
          return (
            <div key={stage.id} className="wv-pipe-item">
              <button
                type="button"
                className="wv-card"
                data-risk={stage.risk}
                data-active={activeStage.id === stage.id}
                data-on-path={isReached}
                onClick={() => onSelect(stage)}
              >
                <span className="wv-branch-tag">Stage {stage.stageNumber}</span>
                <span className="wv-card-label">{stage.label}</span>
                {stage.sublabel && <span className="wv-card-sub">{stage.sublabel}</span>}
              </button>

              {idx < config.stages.length - 1 && (
                <svg className="wv-pipe-conduit" viewBox="0 0 28 16" aria-hidden="true">
                  <path
                    d="M 2 8 L 26 8"
                    className={
                      stage.stageNumber < activeStage.stageNumber
                        ? 'wv-edge-active'
                        : 'wv-edge-idle'
                    }
                  />
                  {stage.stageNumber < activeStage.stageNumber && (
                    <circle r="2.8" className="wv-pulse-dot">
                      <animateMotion dur="0.9s" repeatCount="indefinite" path="M 2 8 L 26 8" />
                    </circle>
                  )}
                </svg>
              )}
            </div>
          );
        })}
      </div>

      <div className="wv-io-grid">
        <div className="wv-terminal">
          <div className="wv-term-bar">
            <span>INPUT STREAM</span>
            <span>{inLines} lines</span>
          </div>
          <pre className="wv-pre">{activeStage.inputSample}</pre>
        </div>
        <div className="wv-terminal">
          <div className="wv-term-bar">
            <span>OUTPUT · {activeStage.label}</span>
            <span className="wv-kicker">{outLines} lines</span>
          </div>
          <pre className="wv-pre wv-cmd-text">{activeStage.outputSample}</pre>
        </div>
      </div>

      <div className="wv-full-pipe">
        <span className="wv-kicker" style={{ marginRight: 8 }}>
          CHAIN:
        </span>
        {config.stages.map((st, idx) => (
          <React.Fragment key={st.id}>
            <span
              className="wv-pipe-seg"
              data-active={st.id === activeStage.id}
              onClick={() => onSelect(st)}
            >
              {st.label}
            </span>
            {idx < config.stages.length - 1 && (
              <span style={{ color: 'var(--wv-accent)', margin: '0 4px' }}>|</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export function TopologyEngine({ config, selectedId, onSelect }) {
  return (
    <div>
      <div className="wv-zones">
        {config.zones.map((zone) => (
          <div key={zone.id} className="wv-zone">
            <span className="wv-zone-title">{zone.title}</span>
            {config.nodes
              .filter((n) => n.zoneId === zone.id)
              .map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className="wv-card"
                  data-risk={node.risk}
                  data-active={selectedId === node.id}
                  onClick={() => onSelect(node)}
                >
                  <span className="wv-card-label">{node.label}</span>
                  <span className="wv-card-sub">{node.port ?? node.sublabel}</span>
                </button>
              ))}
          </div>
        ))}
      </div>

      <div className="wv-flows">
        {config.flows.map((flow) => (
          <button
            key={flow.id}
            type="button"
            className="wv-flow-pill"
            data-active={selectedId === flow.id}
            onClick={() => onSelect(flow)}
          >
            <span>{flow.from}</span>
            <span className="wv-flow-line" aria-hidden="true" />
            <span className="wv-kicker">{flow.protocol}</span>
            <span className="wv-flow-line" aria-hidden="true" />
            <span>{flow.to}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function StateMapEngine({ config, selectedId, onSelect }) {
  const activeTransition =
    config.transitions.find((t) => t.id === selectedId) ?? config.transitions[0];

  return (
    <div>
      <div className="wv-state-row">
        {config.states.map((st) => {
          const isTouched =
            activeTransition.fromState === st.id || activeTransition.toState === st.id;
          return (
            <div key={st.id} className="wv-state-box" data-highlight={isTouched}>
              <span className="wv-card-label">{st.label}</span>
              <span className="wv-card-sub">{st.sublabel}</span>
            </div>
          );
        })}
      </div>

      <div className="wv-trans-list">
        {config.transitions.map((tr) => (
          <button
            key={tr.id}
            type="button"
            className="wv-card"
            data-risk={tr.risk}
            data-active={activeTransition.id === tr.id}
            onClick={() => onSelect(tr)}
          >
            <span className="wv-branch-tag">
              {tr.fromState} → {tr.toState} · {tr.reversible ? 'Reversible' : 'Irreversible'}
            </span>
            <span className="wv-card-label">{tr.label}</span>
            {tr.sublabel && <span className="wv-card-sub">{tr.sublabel}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MatrixSimEngine({ config, selectedId, onSelect }) {
  const activePreset = config.presets.find((p) => p.id === selectedId) ?? config.presets[0];

  return (
    <div>
      <div className="wv-chip-row">
        {config.presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="wv-chip"
            data-active={activePreset.id === preset.id}
            onClick={() => onSelect(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="wv-terminal" style={{ marginBottom: 14 }}>
        <div className="wv-term-bar">
          <span>ACTIVE CALCULATION</span>
          <span className="wv-kicker">{activePreset.summaryMetric}</span>
        </div>
      </div>

      <div className="wv-matrix-grid">
        {activePreset.cells.map((cell) => (
          <div key={cell.title} className="wv-state-box" data-highlight={cell.active}>
            <span className="wv-kicker">{cell.title}</span>
            <span className="wv-card-label" style={{ marginTop: 4 }}>
              {cell.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

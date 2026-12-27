'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NODE_W, NODE_H, graphBounds, fmtQps } from '../engine';

const KIND_ICON = {
  client: '◉',
  dns: '⌘',
  edge: '◈',
  lb: '⇄',
  gateway: '⛁',
  service: '⬡',
  cache: '⚡',
  db: '▤',
  queue: '≋',
  worker: '⚙',
  cdn: '◍',
  storage: '▥',
  external: '↗',
  observer: '◔',
  control: '✦',
};

function anchors(f, t) {
  const fcx = f.x + NODE_W / 2;
  const tcx = t.x + NODE_W / 2;
  const dx = tcx - fcx;
  if (Math.abs(dx) < NODE_W * 0.6) {
    if (t.y >= f.y) return { x1: fcx, y1: f.y + NODE_H, x2: tcx, y2: t.y, dir: 'v' };
    return { x1: fcx, y1: f.y, x2: tcx, y2: t.y + NODE_H, dir: 'v' };
  }
  if (dx > 0)
    return { x1: f.x + NODE_W, y1: f.y + NODE_H / 2, x2: t.x, y2: t.y + NODE_H / 2, dir: 'h' };
  return { x1: f.x, y1: f.y + NODE_H / 2, x2: t.x + NODE_W, y2: t.y + NODE_H / 2, dir: 'h' };
}

function pathD(a, splines) {
  const { x1, y1, x2, y2 } = a;
  if (!splines) return `M${x1} ${y1} L${x2} ${y2}`;
  if (a.dir === 'h') {
    const s = x2 >= x1 ? 1 : -1;
    const off = Math.max(30, Math.abs(x2 - x1) / 2);
    return `M${x1} ${y1} C${x1 + s * off} ${y1}, ${x2 - s * off} ${y2}, ${x2} ${y2}`;
  }
  const s = y2 >= y1 ? 1 : -1;
  const off = Math.max(30, Math.abs(y2 - y1) / 2);
  return `M${x1} ${y1} C${x1} ${y1 + s * off}, ${x2} ${y2 - s * off}, ${x2} ${y2}`;
}

function capture(el, id) {
  try {
    if (el && el.setPointerCapture) el.setPointerCapture(id);
  } catch {
    /* pointer already gone (synthetic or cancelled event) */
  }
}

function splitLabel(label) {
  if (label.length <= 24) return [label];
  const words = label.split(' ');
  let l1 = '';
  let i = 0;
  while (i < words.length && (l1 + ' ' + words[i]).trim().length <= 24) {
    l1 = (l1 + ' ' + words[i]).trim();
    i++;
  }
  if (!l1) {
    l1 = label.slice(0, 24);
    return [l1, label.slice(24, 47) + (label.length > 47 ? '…' : '')];
  }
  let l2 = words.slice(i).join(' ');
  if (l2.length > 25) l2 = l2.slice(0, 24) + '…';
  return [l1, l2];
}

export default function Canvas({
  nodes,
  edges,
  evalResult,
  selected,
  onSelect,
  tool,
  onConnect,
  onDelete,
  onMoveNode,
  canvasMode,
  perf,
  qps,
  fitSignal,
}) {
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const [view, setView] = useState({ x: 40, y: 40, k: 0.8 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const dragRef = useRef(null);
  const pointers = useRef(new Map());
  const [pending, setPending] = useState(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const lite = perf.lite;
  const showParticles = perf.particles && !lite;
  const splines = perf.splines && !lite;
  const glows = perf.glows && !lite;
  const labels = perf.labels;

  // measure container
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    const b = graphBounds(nodesRef.current);
    const { w, h } = sizeRef.current;
    const pad = 36;
    const gw = Math.max(1, b.maxX - b.minX);
    const gh = Math.max(1, b.maxY - b.minY);
    const k = Math.max(0.25, Math.min(1.1, (w - pad * 2) / gw, (h - pad * 2) / gh));
    setView({ k, x: (w - gw * k) / 2 - b.minX * k, y: (h - gh * k) / 2 - b.minY * k });
  }, []);

  useEffect(() => {
    fit();
  }, [fitSignal, size.w, size.h, fit]);

  useEffect(() => {
    setPending(null);
  }, [tool]);

  // wheel zoom (non-passive so the page does not scroll)
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const v = viewRef.current;
      const factor = Math.exp(-e.deltaY * 0.0015);
      const k = Math.max(0.2, Math.min(2.5, v.k * factor));
      const wx = (px - v.x) / v.k;
      const wy = (py - v.y) / v.k;
      setView({ k, x: px - wx * k, y: py - wy * k });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const toWorld = (clientX, clientY) => {
    const rect = svgRef.current.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (clientX - rect.left - v.x) / v.k, y: (clientY - rect.top - v.y) / v.k };
  };

  const zoomBy = (f) => {
    const v = viewRef.current;
    const { w, h } = sizeRef.current;
    const k = Math.max(0.2, Math.min(2.5, v.k * f));
    const wx = (w / 2 - v.x) / v.k;
    const wy = (h / 2 - v.y) / v.k;
    setView({ k, x: w / 2 - wx * k, y: h / 2 - wy * k });
  };

  const onSvgPointerDown = (e) => {
    if (e.button !== undefined && e.button > 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    capture(svgRef.current, e.pointerId);
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      dragRef.current = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) };
      return;
    }
    if (dragRef.current) return; // node drag already started
    dragRef.current = {
      type: 'pan',
      sx: e.clientX,
      sy: e.clientY,
      vx: viewRef.current.x,
      vy: viewRef.current.y,
      moved: false,
    };
  };

  const onNodePointerDown = (e, n) => {
    e.stopPropagation();
    if (e.button !== undefined && e.button > 0) return;
    if (tool === 'delete') {
      onDelete('node', n.id);
      return;
    }
    if (tool === 'connect') {
      if (!pending) {
        setPending(n.id);
        onSelect({ type: 'node', id: n.id });
      } else if (pending !== n.id) {
        onConnect(pending, n.id);
        setPending(null);
      } else {
        setPending(null);
      }
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    capture(svgRef.current, e.pointerId);
    const w = toWorld(e.clientX, e.clientY);
    dragRef.current = {
      type: 'node',
      id: n.id,
      ox: w.x - n.x,
      oy: w.y - n.y,
      moved: false,
      sx: e.clientX,
      sy: e.clientY,
    };
    onSelect({ type: 'node', id: n.id });
  };

  const onEdgePointerDown = (e, ed) => {
    e.stopPropagation();
    if (tool === 'delete') {
      onDelete('edge', ed.id);
      return;
    }
    onSelect({ type: 'edge', id: ed.id });
  };

  const onPointerMove = (e) => {
    if (pointers.current.has(e.pointerId))
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = dragRef.current;
    if (!d) return;
    if (d.type === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (d.d > 0 && dist > 0) {
        const rect = svgRef.current.getBoundingClientRect();
        const cx = (a.x + b.x) / 2 - rect.left;
        const cy = (a.y + b.y) / 2 - rect.top;
        const v = viewRef.current;
        const k = Math.max(0.2, Math.min(2.5, v.k * (dist / d.d)));
        const wx = (cx - v.x) / v.k;
        const wy = (cy - v.y) / v.k;
        setView({ k, x: cx - wx * k, y: cy - wy * k });
      }
      d.d = dist;
      return;
    }
    if (d.type === 'pan') {
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
      setView((v) => ({ ...v, x: d.vx + dx, y: d.vy + dy }));
    } else if (d.type === 'node') {
      if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) > 3) d.moved = true;
      const w = toWorld(e.clientX, e.clientY);
      onMoveNode(d.id, Math.round(w.x - d.ox), Math.round(w.y - d.oy));
    }
  };

  const endDrag = (e) => {
    pointers.current.delete(e.pointerId);
    const d = dragRef.current;
    if (d && d.type === 'pan' && !d.moved) {
      onSelect(null);
      setPending(null);
    }
    if (pointers.current.size === 0) dragRef.current = null;
    else if (pointers.current.size === 1 && d && d.type === 'pinch') dragRef.current = null;
    try {
      svgRef.current.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const slowNodes = useMemo(
    () => new Set(evalResult.slowest ? evalResult.slowest.nodeIds : []),
    [evalResult]
  );
  const slowEdges = useMemo(
    () => new Set(evalResult.slowest ? evalResult.slowest.edgeIds : []),
    [evalResult]
  );

  const particleDur = Math.max(0.9, 3.4 - (Math.log10(Math.max(100, qps)) - 2) * 0.5);
  const particleCount = qps >= 1000000 ? 3 : qps >= 50000 ? 2 : 1;

  const geoms = useMemo(() => {
    const out = [];
    for (const ed of edges) {
      const f = byId.get(ed.from);
      const t = byId.get(ed.to);
      if (!f || !t) continue;
      const a = anchors(f, t);
      out.push({ ed, a, d: pathD(a, splines) });
    }
    return out;
  }, [edges, byId, splines]);

  const bgStyle = useMemo(() => {
    if (canvasMode === 'none') return {};
    const s = Math.max(10, 24 * view.k);
    const pos = `${view.x}px ${view.y}px`;
    if (canvasMode === 'grid') {
      return {
        backgroundImage:
          'linear-gradient(var(--sdp-grid) 1px, transparent 1px), linear-gradient(90deg, var(--sdp-grid) 1px, transparent 1px)',
        backgroundSize: `${s}px ${s}px`,
        backgroundPosition: pos,
      };
    }
    return {
      backgroundImage: 'radial-gradient(circle, var(--sdp-dot) 1px, transparent 1.2px)',
      backgroundSize: `${s}px ${s}px`,
      backgroundPosition: pos,
    };
  }, [canvasMode, view.x, view.y, view.k]);

  const cursor = tool === 'connect' ? 'crosshair' : tool === 'delete' ? 'not-allowed' : 'grab';

  return (
    <div className="sdp-canvas-wrap" ref={wrapRef} style={bgStyle} data-canvas={canvasMode}>
      <svg
        ref={svgRef}
        className="sdp-svg"
        role="img"
        aria-label="System design canvas"
        style={{ cursor, touchAction: 'none' }}
        onPointerDown={onSvgPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <defs>
          {['ok', 'failed', 'impacted', 'hot', 'slow'].map((s) => (
            <marker
              key={s}
              id={`sdp-arrow-${s}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 z" className={`sdp-arrow sdp-arrow--${s}`} />
            </marker>
          ))}
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {geoms.map(({ ed, a, d }, i) => {
            const st = (evalResult.edgeInfo[ed.id] || { state: 'ok' }).state;
            const isSel = selected && selected.type === 'edge' && selected.id === ed.id;
            const isSlow = slowEdges.has(ed.id) && st === 'ok';
            const arrowKey = isSlow ? 'slow' : st;
            const showP = showParticles && st !== 'failed';
            return (
              <g key={ed.id}>
                <path
                  d={d}
                  className="sdp-edge-hit"
                  onPointerDown={(e) => onEdgePointerDown(e, ed)}
                />
                <path
                  d={d}
                  className={`sdp-edge sdp-edge--${st}${ed.isCritical ? ' is-crit' : ''}${ed.backpressure === 'queue' ? ' is-queue' : ''}${isSel ? ' is-selected' : ''}${isSlow ? ' is-slow' : ''}`}
                  markerEnd={`url(#sdp-arrow-${arrowKey})`}
                />
                {showP &&
                  Array.from({ length: particleCount }).map((_, pi) => (
                    <circle key={pi} r="2.4" className={`sdp-particle sdp-particle--${st}`}>
                      <animateMotion
                        dur={`${particleDur}s`}
                        begin={`${-(pi * particleDur) / particleCount - (i % 5) * 0.37}s`}
                        repeatCount="indefinite"
                        path={d}
                      />
                    </circle>
                  ))}
                {labels && (
                  <text
                    x={(a.x1 + a.x2) / 2}
                    y={(a.y1 + a.y2) / 2 - 5}
                    className="sdp-edge-label"
                    textAnchor="middle"
                  >
                    {ed.protocol}
                  </text>
                )}
              </g>
            );
          })}
          {nodes.map((n) => {
            const info = evalResult.nodeInfo[n.id] || { state: 'ok', util: 0 };
            const isSel = selected && selected.type === 'node' && selected.id === n.id;
            const lines = splitLabel(n.label);
            const pct = Math.round(info.util * 100);
            return (
              <g
                key={n.id}
                transform={`translate(${n.x} ${n.y})`}
                className={`sdp-node sdp-node--${info.state}${isSel ? ' is-selected' : ''}${pending === n.id ? ' is-pending' : ''}${slowNodes.has(n.id) && info.state === 'ok' ? ' is-slow' : ''}${glows ? ' has-glow' : ''}`}
                onPointerDown={(e) => onNodePointerDown(e, n)}
              >
                <title>{`${n.label} · ${n.latencyMs}ms · ${fmtQps(n.capacityQps)} qps · ${n.kind}`}</title>
                <rect className="sdp-node-box" width={NODE_W} height={NODE_H} rx="9" />
                <text className="sdp-node-icon" x="11" y="21">
                  {KIND_ICON[n.kind] || '●'}
                </text>
                <text className="sdp-node-label" x="26" y={lines.length > 1 ? 20 : 24}>
                  {lines[0]}
                </text>
                {lines[1] && (
                  <text className="sdp-node-label" x="26" y="32">
                    {lines[1]}
                  </text>
                )}
                {labels && (
                  <text className="sdp-node-meta" x="11" y={lines.length > 1 ? 46 : 42}>
                    {`${n.latencyMs >= 1000 ? `${+(n.latencyMs / 1000).toFixed(1)}s` : `${n.latencyMs}ms`} · ${fmtQps(n.capacityQps)} qps · ${pct}%`}
                  </text>
                )}
                <rect
                  className="sdp-node-bar-bg"
                  x="8"
                  y={NODE_H - 6}
                  width={NODE_W - 16}
                  height="2.5"
                  rx="1.25"
                />
                <rect
                  className="sdp-node-bar"
                  x="8"
                  y={NODE_H - 6}
                  width={(NODE_W - 16) * Math.min(1, info.util)}
                  height="2.5"
                  rx="1.25"
                />
                {info.state === 'failed' && (
                  <text className="sdp-node-tag" x={NODE_W - 8} y="14" textAnchor="end">
                    FAILED
                  </text>
                )}
                {info.state === 'saturated' && (
                  <text className="sdp-node-tag" x={NODE_W - 8} y="14" textAnchor="end">
                    SATURATED
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="sdp-zoom" role="group" aria-label="Zoom controls">
        <button
          type="button"
          className="sdp-zoom-btn"
          onClick={() => zoomBy(1.25)}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="sdp-zoom-btn"
          onClick={() => zoomBy(0.8)}
          aria-label="Zoom out"
        >
          −
        </button>
        <button type="button" className="sdp-zoom-btn" onClick={fit} aria-label="Fit to screen">
          ⤢
        </button>
      </div>

      {tool !== 'select' && (
        <div className="sdp-tool-hint">
          {tool === 'connect'
            ? pending
              ? 'Connect: click the target node'
              : 'Connect: click a source node'
            : 'Delete: click a node or an edge'}
        </div>
      )}

      {perf.labels && (
        <Minimap
          nodes={nodes}
          view={view}
          size={size}
          evalResult={evalResult}
          onJump={(wx, wy) =>
            setView((v) => ({ ...v, x: size.w / 2 - wx * v.k, y: size.h / 2 - wy * v.k }))
          }
        />
      )}
    </div>
  );
}

function Minimap({ nodes, view, size, evalResult, onJump }) {
  const MW = 132;
  const MH = 84;
  const b = graphBounds(nodes);
  const pad = 24;
  const gw = b.maxX - b.minX + pad * 2;
  const gh = b.maxY - b.minY + pad * 2;
  const s = Math.min(MW / gw, MH / gh);
  const ox = (MW - gw * s) / 2 - (b.minX - pad) * s;
  const oy = (MH - gh * s) / 2 - (b.minY - pad) * s;
  const vp = {
    x: ox + (-view.x / view.k) * s,
    y: oy + (-view.y / view.k) * s,
    w: (size.w / view.k) * s,
    h: (size.h / view.k) * s,
  };
  const jump = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    onJump((mx - ox) / s, (my - oy) / s);
  };
  const dragging = useRef(false);
  return (
    <svg
      className="sdp-minimap"
      width={MW}
      height={MH}
      viewBox={`0 0 ${MW} ${MH}`}
      aria-label="Minimap"
      onPointerDown={(e) => {
        dragging.current = true;
        capture(e.currentTarget, e.pointerId);
        jump(e);
      }}
      onPointerMove={(e) => dragging.current && jump(e)}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      {nodes.map((n) => {
        const st = (evalResult.nodeInfo[n.id] || {}).state || 'ok';
        return (
          <rect
            key={n.id}
            x={ox + n.x * s}
            y={oy + n.y * s}
            width={NODE_W * s}
            height={NODE_H * s}
            rx="1.5"
            className={`sdp-mm-node sdp-mm-node--${st}`}
          />
        );
      })}
      <rect
        x={vp.x}
        y={vp.y}
        width={Math.max(4, vp.w)}
        height={Math.max(4, vp.h)}
        className="sdp-mm-view"
      />
    </svg>
  );
}

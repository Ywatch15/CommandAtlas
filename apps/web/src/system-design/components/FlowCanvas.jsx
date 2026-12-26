import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NODE_W, NODE_H, KINDS, fmtMs } from '../engine/graph';
import { nodeRefs } from '../slugRegistry';

const MIN_K = 0.2;
const MAX_K = 2.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function edgeGeom(a, b, curved) {
  const x1 = a.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  const x2 = b.x;
  const y2 = b.y + NODE_H / 2;
  if (x2 >= x1 + 4) {
    if (curved) {
      const dx = Math.max(50, (x2 - x1) / 2);
      return {
        d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`,
        lx: (x1 + x2) / 2,
        ly: (y1 + y2) / 2,
      };
    }
    const mx = (x1 + x2) / 2;
    return { d: `M${x1},${y1} H${mx} V${y2} H${x2}`, lx: mx, ly: (y1 + y2) / 2 };
  }
  // back / same-rank edge: route around the nodes
  const yy = y2 < y1 ? Math.min(a.y, b.y) - 22 : Math.max(a.y, b.y) + NODE_H + 22;
  if (curved) {
    return {
      d: `M${x1},${y1} C${x1 + 70},${y1} ${x2 - 70},${y2} ${x2},${y2}`,
      lx: (x1 + x2) / 2,
      ly: (y1 + y2) / 2,
    };
  }
  return {
    d: `M${x1},${y1} H${x1 + 24} V${yy} H${x2 - 24} V${y2} H${x2}`,
    lx: (x1 + x2) / 2,
    ly: yy,
  };
}

export default function FlowCanvas({
  nodes,
  edges,
  pos,
  sim,
  selectedId,
  selectedEdge,
  focusId,
  tool,
  connectFrom,
  perf,
  reduced,
  bg,
  fitKey,
  onSelect,
  onSelectEdge,
  onNodeTap,
  onEdgeTap,
  onMoveNode,
  onRemoveSelected,
}) {
  const wrapRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ x: 20, y: 20, k: 0.8 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pts = useRef(new Map());
  const gesture = useRef(null);
  const drag = useRef(null);
  const fittedFor = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const bbox = useMemo(() => {
    if (!nodes.length) return { minX: 0, minY: 0, maxX: 400, maxY: 200 };
    const xs = nodes.map((n) => pos[n.id]?.x ?? 0);
    const ys = nodes.map((n) => pos[n.id]?.y ?? 0);
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs) + NODE_W,
      maxY: Math.max(...ys) + NODE_H,
    };
  }, [nodes, pos]);

  const fit = useCallback(() => {
    if (!size.w || !size.h) return;
    const bw = bbox.maxX - bbox.minX;
    const bh = bbox.maxY - bbox.minY;
    const k = clamp(Math.min((size.w - 48) / bw, (size.h - 48) / bh), 0.32, 1.1);
    setView({
      k,
      x: (size.w - bw * k) / 2 - bbox.minX * k,
      y: (size.h - bh * k) / 2 - bbox.minY * k,
    });
  }, [size.w, size.h, bbox]);

  useEffect(() => {
    if (!size.w) return;
    if (fittedFor.current !== fitKey) {
      fittedFor.current = fitKey;
      fit();
    }
  }, [fitKey, size.w, fit]);

  // wheel zoom (needs a non-passive listener)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const h = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      setView((v) => {
        const k = clamp(v.k * f, MIN_K, MAX_K);
        return { k, x: cx - ((cx - v.x) / v.k) * k, y: cy - ((cy - v.y) / v.k) * k };
      });
    };
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);

  const zoomBy = (f) => {
    setView((v) => {
      const cx = size.w / 2;
      const cy = size.h / 2;
      const k = clamp(v.k * f, MIN_K, MAX_K);
      return { k, x: cx - ((cx - v.x) / v.k) * k, y: cy - ((cy - v.y) / v.k) * k };
    });
  };

  // ---- background pan / pinch
  const onPointerDown = (e) => {
    if (e.target.closest('[data-node],[data-ui],[data-edge]')) return;
    wrapRef.current.setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = viewRef.current;
    if (pts.current.size === 1) {
      gesture.current = {
        type: 'pan',
        sx: e.clientX,
        sy: e.clientY,
        vx: v.x,
        vy: v.y,
        moved: false,
      };
    } else if (pts.current.size === 2) {
      const [p1, p2] = [...pts.current.values()];
      gesture.current = {
        type: 'pinch',
        d: dist(p1, p2),
        k: v.k,
        cx: (p1.x + p2.x) / 2,
        cy: (p1.y + p2.y) / 2,
        vx: v.x,
        vy: v.y,
      };
    }
  };
  const onPointerMove = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pan') {
      const dx = e.clientX - g.sx;
      const dy = e.clientY - g.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true;
      setView((v) => ({ ...v, x: g.vx + dx, y: g.vy + dy }));
    } else if (g.type === 'pinch' && pts.current.size >= 2) {
      const [p1, p2] = [...pts.current.values()];
      const rect = wrapRef.current.getBoundingClientRect();
      const cx = g.cx - rect.left;
      const cy = g.cy - rect.top;
      const k = clamp((g.k * dist(p1, p2)) / g.d, MIN_K, MAX_K);
      setView({ k, x: cx - ((cx - g.vx) / g.k) * k, y: cy - ((cy - g.vy) / g.k) * k });
    }
  };
  const onPointerUp = (e) => {
    const had = pts.current.delete(e.pointerId);
    const g = gesture.current;
    if (g && g.type === 'pan' && !g.moved && had) {
      onSelect(null);
      onSelectEdge(null);
    }
    if (pts.current.size === 0) gesture.current = null;
    else if (pts.current.size === 1) {
      const p = [...pts.current.values()][0];
      const v = viewRef.current;
      gesture.current = { type: 'pan', sx: p.x, sy: p.y, vx: v.x, vy: v.y, moved: true };
    }
  };

  // ---- node drag / tap
  const nodeDown = (e, n) => {
    if (e.button !== undefined && e.button > 0) return;
    e.stopPropagation();
    const p = pos[n.id] || { x: 0, y: 0 };
    drag.current = { id: n.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (tool === 'select') {
      onSelect(n.id);
      onSelectEdge(null);
    }
  };
  const nodeMove = (e, n) => {
    const d = drag.current;
    if (!d || d.id !== n.id) return;
    const k = viewRef.current.k;
    const dx = (e.clientX - d.sx) / k;
    const dy = (e.clientY - d.sy) / k;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) d.moved = true;
    if (d.moved && tool === 'select')
      onMoveNode(n.id, Math.round(d.ox + dx), Math.round(d.oy + dy));
  };
  const nodeUp = (e, n) => {
    const d = drag.current;
    drag.current = null;
    if (d && d.id === n.id && !d.moved && tool !== 'select') onNodeTap(n.id);
  };
  const nodeKey = (e, n) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (tool === 'select') onSelect(n.id);
      else onNodeTap(n.id);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId === n.id) {
      e.preventDefault();
      onRemoveSelected();
    }
  };

  // ---- derived render data
  const maxFlow = useMemo(() => Math.max(1, ...Object.values(sim.edgeFlow || {})), [sim.edgeFlow]);
  const blastSet = useMemo(
    () => new Set([...(sim.blast.downstream || []), ...(sim.blast.failed || [])]),
    [sim.blast]
  );
  const showParticles = perf.particles && !reduced;
  const posOf = (id) => pos[id] || { x: 0, y: 0 };

  const minimap = useMemo(() => {
    const pad = 60;
    const vx = bbox.minX - pad;
    const vy = bbox.minY - pad;
    const vw = bbox.maxX - bbox.minX + pad * 2;
    const vh = bbox.maxY - bbox.minY + pad * 2;
    return { vx, vy, vw, vh };
  }, [bbox]);

  const miniDown = (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    const mx = minimap.vx + ((e.clientX - r.left) / r.width) * minimap.vw;
    const my = minimap.vy + ((e.clientY - r.top) / r.height) * minimap.vh;
    setView((v) => ({ ...v, x: size.w / 2 - mx * v.k, y: size.h / 2 - my * v.k }));
  };

  return (
    <div
      ref={wrapRef}
      className={`sdp-canvas sdp-canvas--${bg}`}
      style={{
        '--sdp-gx': `${view.x}px`,
        '--sdp-gy': `${view.y}px`,
        '--sdp-gs': `${Math.max(10, 24 * view.k)}px`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="application"
      aria-label="System design flowchart canvas. Drag to pan, scroll or pinch to zoom."
    >
      <div
        className="sdp-world"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        <svg className="sdp-svg" width="1" height="1" aria-hidden="true">
          <defs>
            {['norm', 'hot', 'bad'].map((c) => (
              <marker
                key={c}
                id={`sdp-arr-${c}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" className={`sdp-arrow sdp-arrow--${c}`} />
              </marker>
            ))}
          </defs>
          {edges.map((e) => {
            const a = posOf(e.from);
            const b = posOf(e.to);
            const g = edgeGeom(a, b, perf.splines);
            const onPath = sim.pathEdges.has(e.id);
            const bad =
              blastSet.has(e.to) && (blastSet.has(e.from) || sim.status[e.from] === 'failed');
            const flow = sim.edgeFlow[e.id] || 0;
            const cls = [
              'sdp-edge',
              onPath && 'is-path',
              bad && 'is-bad',
              e.async && 'is-async',
              selectedEdge === e.id && 'is-selected',
            ]
              .filter(Boolean)
              .join(' ');
            const marker = bad ? 'bad' : onPath ? 'hot' : 'norm';
            const intensity = flow / maxFlow;
            const count =
              !showParticles || flow <= 0 || sim.status[e.from] === 'failed'
                ? 0
                : intensity > 0.35
                  ? 3
                  : intensity > 0.05
                    ? 2
                    : 1;
            const dur = (2.6 - Math.min(1, intensity) * 1.6).toFixed(2);
            const lab = e.label
              ? e.label.replace(/^~/, '')
              : e.w !== 1 && e.w > 0
                ? `${Math.round(e.w * 100)}%`
                : '';
            return (
              <g key={e.id} data-edge={e.id}>
                <path
                  d={g.d}
                  className="sdp-edge-hit"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (!e.virtual) onEdgeTap(e.id);
                  }}
                />
                <path
                  id={`sdp-ep-${e.id}`}
                  d={g.d}
                  className={cls}
                  markerEnd={`url(#sdp-arr-${marker})`}
                />
                {perf.labels && lab && (
                  <text x={g.lx} y={g.ly - 6} className="sdp-edge-label" textAnchor="middle">
                    {lab}
                  </text>
                )}
                {Array.from({ length: count }).map((_, i) => (
                  <circle key={i} r="3.2" className={`sdp-particle${bad ? ' is-bad' : ''}`}>
                    <animateMotion
                      dur={`${dur}s`}
                      begin={`${(-(i * Number(dur)) / count).toFixed(2)}s`}
                      repeatCount="indefinite"
                    >
                      <mpath href={`#sdp-ep-${e.id}`} />
                    </animateMotion>
                  </circle>
                ))}
              </g>
            );
          })}
        </svg>
        {nodes.map((n) => {
          const p = posOf(n.id);
          const st = sim.status[n.id] || 'ok';
          const util = sim.util[n.id] || 0;
          const kind = KINDS[n.kind] || KINDS.service;
          const cls = [
            'sdp-node',
            `sdp-node--${st}`,
            selectedId === n.id && 'is-selected',
            sim.path.includes(n.id) && 'is-path',
            focusId === n.id && 'is-focus',
            connectFrom === n.id && 'is-connect',
            tool === 'delete' && 'is-deletable',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div
              key={n.id}
              data-node={n.id}
              className={cls}
              style={{ transform: `translate(${p.x}px, ${p.y}px)`, width: NODE_W, height: NODE_H }}
              tabIndex={0}
              role="button"
              aria-label={`${n.label}, ${kind.label}, ${st}`}
              onPointerDown={(e) => nodeDown(e, n)}
              onPointerMove={(e) => nodeMove(e, n)}
              onPointerUp={(e) => nodeUp(e, n)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(e) => nodeKey(e, n)}
            >
              <span className="sdp-node__icon" aria-hidden="true">
                {kind.icon}
              </span>
              <span className="sdp-node__body">
                <span className="sdp-node__title">{n.label}</span>
                <span className="sdp-node__meta">
                  {st === 'failed'
                    ? 'FAILED'
                    : `${fmtMs(sim.lat[n.id] || 0)} · ${Math.round(util * 100)}%`}
                </span>
              </span>
              <span className="sdp-node__bar" aria-hidden="true">
                <i style={{ width: `${Math.min(100, util * 100)}%` }} />
              </span>
              {perf.labels && (
                <span className="sdp-node__badge" aria-hidden="true">
                  {nodeRefs(n).length}
                  {(n.rep || 1) > 1 ? ` · ×${n.rep}` : ''}
                </span>
              )}
              {st !== 'ok' && st !== 'hot' && perf.labels && (
                <span className={`sdp-node__tag sdp-node__tag--${st}`}>{st}</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="sdp-zoom" data-ui>
        <button
          type="button"
          className="sdp-iconbtn"
          onClick={() => zoomBy(1.25)}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="sdp-iconbtn"
          onClick={() => zoomBy(0.8)}
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          className="sdp-iconbtn"
          onClick={fit}
          aria-label="Fit diagram to view"
        >
          ⤢
        </button>
      </div>
      {tool !== 'select' && (
        <div className="sdp-hint" data-ui>
          {tool === 'connect'
            ? connectFrom
              ? 'Now tap the target component'
              : 'Connect: tap a source component'
            : 'Delete: tap a component or an edge'}
        </div>
      )}
      {perf.labels && size.w > 0 && (
        <svg
          className="sdp-minimap"
          data-ui
          viewBox={`${minimap.vx} ${minimap.vy} ${minimap.vw} ${minimap.vh}`}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={miniDown}
          aria-label="Minimap"
        >
          {edges.map((e) => {
            const a = posOf(e.from);
            const b = posOf(e.to);
            return (
              <line
                key={e.id}
                x1={a.x + NODE_W}
                y1={a.y + NODE_H / 2}
                x2={b.x}
                y2={b.y + NODE_H / 2}
                className="sdp-mm-edge"
              />
            );
          })}
          {nodes.map((n) => {
            const p = posOf(n.id);
            return (
              <rect
                key={n.id}
                x={p.x}
                y={p.y}
                width={NODE_W}
                height={NODE_H}
                rx="10"
                className={`sdp-mm-node sdp-mm-node--${sim.status[n.id] || 'ok'}`}
              />
            );
          })}
          <rect
            x={-view.x / view.k}
            y={-view.y / view.k}
            width={size.w / view.k}
            height={size.h / view.k}
            className="sdp-mm-view"
          />
        </svg>
      )}
    </div>
  );
}

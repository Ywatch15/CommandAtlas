'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Block3D, { BlockGradients } from './Block3D.jsx';
import { makeCamera, bezier, clamp, lighten, darken } from '@/lib/unixDag/math.js';
import { CATEGORIES, ROOT_COLOR, categoryById } from '@/lib/unixDag/data.js';

const PARTICLES = 2;
const ringPts = (radius, y, project, n = 120) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const p = project(Math.cos(a) * radius, y, Math.sin(a) * radius);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

function edgeWorld(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len,
    uz = dz / len;
  const exit = (n) =>
    Math.min(n.w / Math.max(Math.abs(ux), 1e-4), n.d / Math.max(Math.abs(uz), 1e-4));
  const s = exit(a) + 6,
    e = exit(b) + 12;
  const P0 = [a.x + ux * s, a.y, a.z + uz * s];
  const P3 = [b.x - ux * e, b.y, b.z - uz * e];
  const lerp = (t, lift) => [
    P0[0] + (P3[0] - P0[0]) * t,
    P0[1] + (P3[1] - P0[1]) * t + lift,
    P0[2] + (P3[2] - P0[2]) * t,
  ];
  return [P0, lerp(0.33, 34), lerp(0.66, 34), P3];
}

export default function DagScene({
  theme,
  nodes,
  edges,
  cam,
  setCam,
  autoRotate,
  flow,
  selectedId,
  hoveredId,
  onHover,
  onSelect,
  matchIds,
}) {
  const wrapRef = useRef(null);
  const [size, setSize] = useState({ width: 1200, height: 760 });
  const dragRef = useRef(null);
  const movedRef = useRef(false);
  const geomRef = useRef([]);
  const pRefs = useRef(new Map());
  const dark = theme === 'dark';

  /* ---- responsive size ---- */
  useEffect(() => {
    const el = wrapRef.current;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width && height) setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---- wheel zoom (non-passive so the page does not scroll) ---- */
  useEffect(() => {
    const el = wrapRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      setCam((c) => ({ ...c, zoom: clamp(c.zoom * Math.exp(-e.deltaY * 0.0012), 0.45, 3.2) }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setCam]);

  /* ---- drag: rotate (default) / pan (right button or Shift) ---- */
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    movedRef.current = false;
    dragRef.current = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
    const move = (ev) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = ev.clientX - d.x,
        dy = ev.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) movedRef.current = true;
      d.x = ev.clientX;
      d.y = ev.clientY;
      setCam((c) =>
        d.pan
          ? { ...c, panX: c.panX + dx, panY: c.panY + dy }
          : { ...c, yaw: c.yaw + dx * 0.005, pitch: clamp(c.pitch + dy * 0.004, 0.25, 1.45) }
      );
    };
    const up = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  /* ---- animation loop: auto-rotate + flowing particles ---- */
  const live = useRef({ autoRotate, flow });
  live.current = { autoRotate, flow };
  useEffect(() => {
    let raf,
      last = performance.now(),
      t = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      if (live.current.autoRotate && !dragRef.current)
        setCam((c) => ({ ...c, yaw: c.yaw + dt * 0.13 }));
      if (live.current.flow) {
        for (const g of geomRef.current) {
          for (let k = 0; k < PARTICLES; k++) {
            const el = pRefs.current.get(g.id + k);
            if (!el) continue;
            const u = (t * 0.2 + k / PARTICLES + g.offset) % 1;
            const p = bezier(g.p0, g.p1, g.p2, g.p3, u);
            el.setAttribute('cx', p.x.toFixed(1));
            el.setAttribute('cy', p.y.toFixed(1));
            el.setAttribute('opacity', g.dim ? '0' : (Math.sin(u * Math.PI) * 0.95).toFixed(2));
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [setCam]);

  /* ---- derived scene ---- */
  const camera = useMemo(() => makeCamera({ ...cam, ...size }), [cam, size]);
  const nodeMap = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const colorOf = (n) => (n.cat ? categoryById[n.cat][theme] : ROOT_COLOR[theme]);

  // nodes related to the focused node (ancestors + descendants)
  const focusId = hoveredId ?? selectedId;
  const related = useMemo(() => {
    if (!focusId) return null;
    const set = new Set([focusId]);
    let cur = focusId;
    for (let guard = 0; guard < 5; guard++) {
      const e = edges.find((x) => x.to === cur);
      if (!e) break;
      set.add(e.from);
      cur = e.from;
    }
    const down = (id) =>
      edges
        .filter((e) => e.from === id)
        .forEach((e) => {
          set.add(e.to);
          down(e.to);
        });
    down(focusId);
    return set;
  }, [focusId, edges]);

  const isDim = (n) => {
    if (related && !related.has(n.id)) return true;
    if (matchIds && n.kind !== 'root' && !matchIds.has(n.id)) return true;
    return false;
  };

  const sorted = [...nodes].sort(
    (a, b) => camera.project(b.x, b.y, b.z).z - camera.project(a.x, a.y, a.z).z
  );

  const edgeGeoms = edges.map((e, i) => {
    const a = nodeMap[e.from],
      b = nodeMap[e.to];
    const [P0, P1, P2, P3] = edgeWorld(a, b);
    const p0 = camera.project(...P0),
      p1 = camera.project(...P1),
      p2 = camera.project(...P2),
      p3 = camera.project(...P3);
    const active = !!related && related.has(e.from) && related.has(e.to);
    const dim = (!!related && !active) || (!!matchIds && !matchIds.has(e.to));
    return { id: e.id, cat: e.cat, p0, p1, p2, p3, active, dim, offset: (i * 0.137) % 1 };
  });
  geomRef.current = edgeGeoms;

  const handleSelect = (id) => {
    if (!movedRef.current) onSelect(id);
  };
  const gridColor = dark ? '#8fa4d4' : '#4a5a86';

  return (
    <div
      ref={wrapRef}
      className="ldag-scene"
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        onClick={() => {
          if (!movedRef.current) onSelect(null);
        }}
      >
        <defs>
          <filter id="ldag-blur" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <BlockGradients id="root" color={ROOT_COLOR[theme]} theme={theme} />
          {CATEGORIES.map((c) => (
            <BlockGradients key={c.id} id={c.id} color={c[theme]} theme={theme} />
          ))}
        </defs>

        {/* ground guides */}
        <g fill="none" stroke={gridColor} strokeOpacity={dark ? 0.16 : 0.22} strokeDasharray="3 7">
          <polyline points={ringPts(330, -30, camera.project)} />
          <polyline points={ringPts(640, -30, camera.project)} />
          <polyline points={ringPts(820, -30, camera.project)} strokeOpacity={dark ? 0.07 : 0.1} />
        </g>

        {/* soft shadows + stems */}
        <g>
          {nodes.map((n) => {
            const col = colorOf(n);
            const gy = -30;
            const poly = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ]
              .map(([a, b]) => camera.project(n.x + a * n.w * 1.15, gy, n.z + b * n.d * 1.15))
              .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
              .join(' ');
            const g = camera.project(n.x, gy, n.z),
              s = camera.project(n.x, n.y - n.h, n.z);
            return (
              <g key={n.id} opacity={isDim(n) ? 0.25 : 1}>
                <polygon
                  points={poly}
                  fill={col}
                  opacity={dark ? 0.3 : 0.22}
                  filter="url(#ldag-blur)"
                />
                <line
                  x1={g.x}
                  y1={g.y}
                  x2={s.x}
                  y2={s.y}
                  stroke={col}
                  strokeOpacity={0.35}
                  strokeDasharray="2 5"
                />
              </g>
            );
          })}
        </g>

        {/* connections */}
        <g>
          {edgeGeoms.map((g) => {
            const col = categoryById[g.cat][theme];
            const d = `M${g.p0.x.toFixed(1)},${g.p0.y.toFixed(1)} C${g.p1.x.toFixed(1)},${g.p1.y.toFixed(1)} ${g.p2.x.toFixed(1)},${g.p2.y.toFixed(1)} ${g.p3.x.toFixed(1)},${g.p3.y.toFixed(1)}`;
            let tx = g.p3.x - g.p2.x,
              ty = g.p3.y - g.p2.y;
            if (Math.hypot(tx, ty) < 1) {
              tx = g.p3.x - g.p1.x;
              ty = g.p3.y - g.p1.y;
            }
            const m = Math.hypot(tx, ty) || 1;
            tx /= m;
            ty /= m;
            const sz = clamp((10 * camera.scale) / 0.9, 6, 14);
            const bx = g.p3.x - tx * sz,
              by = g.p3.y - ty * sz;
            const arrow = `${g.p3.x.toFixed(1)},${g.p3.y.toFixed(1)} ${(bx - ty * sz * 0.5).toFixed(1)},${(by + tx * sz * 0.5).toFixed(1)} ${(bx + ty * sz * 0.5).toFixed(1)},${(by - tx * sz * 0.5).toFixed(1)}`;
            return (
              <g key={g.id} style={{ opacity: g.dim ? 0.1 : 1, transition: 'opacity .25s' }}>
                <path
                  d={d}
                  fill="none"
                  stroke={col}
                  strokeOpacity={dark ? 0.2 : 0.14}
                  strokeWidth={g.active ? 9 : 6}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={col}
                  strokeWidth={g.active ? 3 : 2.1}
                  strokeLinecap="round"
                  strokeOpacity={dark ? 0.95 : 0.9}
                />
                <polygon
                  points={arrow}
                  fill={col}
                  stroke={col}
                  strokeLinejoin="round"
                  strokeWidth={1}
                />
              </g>
            );
          })}
        </g>

        {/* moving particles */}
        {flow && (
          <g style={{ pointerEvents: 'none' }}>
            {edgeGeoms.map((g) => {
              const col = categoryById[g.cat][theme];
              return Array.from({ length: PARTICLES }, (_, k) => (
                <circle
                  key={g.id + k}
                  ref={(el) => {
                    if (el) pRefs.current.set(g.id + k, el);
                    else pRefs.current.delete(g.id + k);
                  }}
                  r={g.active ? 3.8 : 3}
                  fill={dark ? lighten(col, 0.5) : darken(col, 0.05)}
                  cx={g.p0.x}
                  cy={g.p0.y}
                  opacity={g.dim ? 0 : 0.9}
                  style={{ filter: `drop-shadow(0 0 5px ${col})` }}
                />
              ));
            })}
          </g>
        )}

        {/* 3D blocks – far to near */}
        <g>
          {sorted.map((n) => (
            <Block3D
              key={n.id}
              node={n}
              gradId={n.cat ?? 'root'}
              color={colorOf(n)}
              theme={theme}
              camera={camera}
              dim={isDim(n)}
              active={hoveredId === n.id}
              selected={selectedId === n.id}
              onHover={onHover}
              onSelect={handleSelect}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

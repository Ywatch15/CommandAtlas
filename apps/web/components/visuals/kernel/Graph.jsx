'use client';

import React, { useRef, useState } from 'react';
import { Plus, Minus, Scan, RotateCcw } from 'lucide-react';
import { tools, edges } from '@/lib/kernelDag/tools.js';

const diamond =
  'M -44 -7 L -11 -26 Q 0 -32 11 -26 L 44 -7 Q 55 0 44 7 L 11 26 Q 0 32 -11 26 L -44 7 Q -55 0 -44 -7Z';

function Tile({ i, active, flat, isDark }) {
  const { Icon, color, name } = tools[i];
  const id = `kgtile${i}`;
  return (
    <g className="tile" transform={`scale(${active ? 1.18 : 1})`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".75" y2="1">
          <stop stopColor="white" stopOpacity=".38" />
          <stop offset=".65" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#180759" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={id + 's'}>
          <stop stopColor="white" stopOpacity=".15" />
          <stop offset=".49" stopColor="#14125d" stopOpacity=".13" />
          <stop offset=".51" stopColor="#14125d" stopOpacity=".3" />
          <stop offset="1" stopColor="#140354" stopOpacity=".12" />
        </linearGradient>
      </defs>
      {active && (
        <g fill={color} fillOpacity={isDark ? '.12' : '.055'} stroke={color}>
          <ellipse rx="71" ry={flat ? 56 : 42} cy="8" strokeOpacity=".35" />
          <ellipse rx="62" ry={flat ? 50 : 36} cy="8" strokeOpacity=".55" />
        </g>
      )}
      {flat ? (
        <>
          <rect x="-36" y="-32" width="72" height="72" rx="19" fill={color} />
          <rect x="-36" y="-32" width="72" height="72" rx="19" fill={`url(#${id})`} />
        </>
      ) : (
        <>
          <ellipse cy="23" rx="43" ry="17" fill={color} opacity=".35" filter="url(#kgblur)" />
          {[10, 0].map((y) => (
            <g key={y} transform={`translate(0 ${y - 10}) scale(1 1.11)`}>
              <path
                d="M-49.5 0V8 Q-49.5 12 -44 15L-11 34Q0 40 11 34L44 15 Q49.5 12 49.5 8V0Z"
                fill={color}
              />
              <path
                d="M-49.5 0V8 Q-49.5 12 -44 15L-11 34Q0 40 11 34L44 15 Q49.5 12 49.5 8V0Z"
                fill={`url(#${id}s)`}
              />
              <path d={diamond} fill={color} />
              <path
                d={diamond}
                fill={`url(#${id})`}
                stroke="white"
                strokeOpacity=".45"
                strokeWidth="1.3"
              />
            </g>
          ))}
        </>
      )}
      <Icon x="-17" y={flat ? -13 : -27} width="34" height="34" color="white" strokeWidth={2.1} />
      <text
        y={flat ? 80 : 65}
        fill={active ? color : isDark ? '#e2e8f0' : '#18243b'}
        textAnchor="middle"
        fontSize="18"
        fontWeight="600"
        stroke={isDark ? '#060a14' : '#f7f9fc'}
        strokeWidth="7"
        paintOrder="stroke"
      >
        {name}
      </text>
    </g>
  );
}

const initial = { yaw: 0, pitch: 0, x: 0, y: 0, zoom: 1 };

export default function Graph({ selected, onSelect, flat, hidden, resetKey, isDark }) {
  const [camera, set] = useState(initial);
  const [hover, H] = useState(null);
  const drag = useRef(null);
  const svg = useRef(null);
  const { yaw, pitch, x, y, zoom } = camera;

  React.useEffect(() => set(initial), [flat, resetKey]);

  function scale(f) {
    set((c) => ({ ...c, zoom: Math.max(0.5, Math.min(3, c.zoom * f)) }));
  }

  const points = tools.map((t, i) => {
    const a = t.x - 430;
    const b = t.y - 300;
    const z = t.z * Math.cos(yaw) - a * Math.sin(yaw);
    const depth = z * Math.cos(pitch) + b * Math.sin(pitch);
    const s = 1 + depth / 1800;
    return {
      i,
      x: 430 + (a * Math.cos(yaw) + t.z * Math.sin(yaw)) * s,
      y: 300 + (b * Math.cos(pitch) - z * Math.sin(pitch)) * s,
      depth,
      s,
    };
  });

  function start(e) {
    const r = svg.current.getBoundingClientRect();
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      camera,
      pan: flat || e.shiftKey || e.button === 2,
      ratio: Math.max(880 / r.width, 630 / r.height),
    };
    e.target.setPointerCapture(e.pointerId);
  }

  function move(e) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const c = d.camera;
    if (Math.hypot(dx, dy) < 4 && !d.moved) return;
    d.moved = true;
    set(
      d.pan
        ? { ...c, x: c.x + dx * d.ratio, y: c.y + dy * d.ratio }
        : { ...c, yaw: c.yaw + dx * 0.006, pitch: c.pitch - dy * 0.006 }
    );
  }

  const visible = (i) => !hidden.includes(tools[i].group);

  return (
    <>
      <svg
        className="scene"
        ref={svg}
        viewBox="0 0 880 630"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onContextMenu={(e) => e.preventDefault()}
        onWheel={(e) => scale(Math.exp(-e.deltaY * 0.001))}
      >
        <defs>
          <filter id="kgblur" x="-60%" y="-100%" width="220%" height="300%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        <g transform={`translate(${430 + x} ${300 + y}) scale(${zoom}) translate(-430 -300)`}>
          {edges.map(([a, b, label], k) => {
            if (!visible(a) || !visible(b)) return null;
            const A = points[a];
            const B = points[b];
            const dx = B.x - A.x;
            const dy = B.y - A.y;
            const hot = [a, b].includes(hover ?? selected);
            const color = hot ? '#7398f9' : isDark ? '#475569' : '#a4b2c8';
            const bend = [-0.1, 0.08, -0.12, 0.12, 0, -0.15, 0.1, -0.15, 0.29, 0.12][k];
            const t = 0.61;
            const u = 2 * t * (1 - t) * bend;
            const angle =
              (Math.atan2(dy + 2 * (1 - 2 * t) * bend * dx, dx - 2 * (1 - 2 * t) * bend * dy) *
                180) /
              Math.PI;
            return (
              <g key={k} stroke={color} strokeWidth={hot ? 2.2 : 1.9} fill="none">
                <title>{label}</title>
                <path
                  d={`M${A.x},${A.y} q${dx / 2 - dy * bend},${dy / 2 + dx * bend} ${dx},${dy}`}
                  strokeDasharray={hot ? '7 6' : '5 6'}
                  strokeLinecap="round"
                />
                <path
                  transform={`translate(${A.x + dx * t - dy * u} ${A.y + dy * t + dx * u}) rotate(${angle})`}
                  d="M-5 -5L2 0L-5 5"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
          {[...points]
            .sort((a, b) => a.depth - b.depth)
            .map(
              ({ i, x: px, y: py, s }) =>
                visible(i) && (
                  <g
                    className="target"
                    key={i}
                    transform={`translate(${px} ${py}) scale(${s})`}
                    role="button"
                    aria-label={tools[i].name}
                    tabIndex="0"
                    onPointerEnter={() => H(i)}
                    onPointerLeave={() => H(null)}
                    onPointerUp={() => {
                      if (!drag.current?.moved) onSelect(i);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelect(i);
                    }}
                  >
                    <rect x="-53" y="-45" width="106" height="118" fill="transparent" />
                    <Tile i={i} active={selected === i} flat={flat} isDark={isDark} />
                  </g>
                )
            )}
        </g>
      </svg>
      <div className="zoom surface">
        <button type="button" title="Zoom out" onClick={() => scale(0.85)}>
          <Minus />
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" title="Zoom in" onClick={() => scale(1 / 0.85)}>
          <Plus />
        </button>
        <i />
        <button
          type="button"
          title="Fit graph"
          onClick={() => set({ ...camera, x: 0, y: 0, zoom: 1 })}
        >
          <Scan />
        </button>
        <button type="button" title="Reset view" onClick={() => set(initial)}>
          <RotateCcw />
        </button>
      </div>
    </>
  );
}

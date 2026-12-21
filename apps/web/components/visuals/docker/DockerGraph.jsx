'use client';

import React, { useRef, useState, useEffect } from 'react';
import {
  LogIn,
  CloudDownload,
  CloudUpload,
  Tag,
  Archive,
  Download,
  Hammer,
  Layers,
  Trash2,
  Network,
  Database,
  Boxes,
  GitCommitHorizontal,
  List,
  Terminal,
  Copy,
  ScanSearch,
  Logs,
  Paperclip,
  Square,
  RotateCw,
  Play,
  ChartPie,
  BrushCleaning,
  Plus,
  Minus,
  Maximize,
  Box,
  Waypoints,
  Rotate3D,
  MousePointer2,
} from 'lucide-react';
import { commands, edges, groups } from '@/lib/dockerDag/commands.js';
import './dockerGraph.css';

export function Docker({ size = 34 }) {
  return (
    <svg
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
      viewBox="0 0 48 40"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M1 21h29q5 0 8-2c-2-3-2-6-1-9 4 2 6 5 6 7q3-1 5 1-2 5-8 5C35 36 24 39 16 38 6 37 1 31 1 21Z" />
      {[
        [5, 15],
        [11, 15],
        [17, 15],
        [23, 15],
        [29, 15],
        [11, 9],
        [17, 9],
        [23, 9],
        [23, 3],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" rx=".4" />
      ))}
    </svg>
  );
}

const symbols = {
  Docker,
  LogIn,
  CloudDownload,
  CloudUpload,
  Tag,
  Archive,
  Download,
  Hammer,
  Layers,
  Trash2,
  Network,
  Database,
  Boxes,
  GitCommitHorizontal,
  List,
  Terminal,
  Copy,
  ScanSearch,
  Logs,
  Paperclip,
  Square,
  RotateCw,
  Play,
  ChartPie,
  BrushCleaning,
};

const initial = { zoom: 1, x: 0, y: 0, angle: 0, pitch: 0 };

function Defs({ isLight }) {
  return (
    <defs>
      {Object.entries(groups).map(([key, color]) => (
        <linearGradient key={key} id={`cube-${key}`} x2="0.25" y2="1">
          <stop stopColor={color} />
          <stop
            offset="1"
            stopColor={color}
            style={{ stopColor: `color-mix(in srgb, ${color}, black 13%)` }}
          />
        </linearGradient>
      ))}
      <linearGradient id="dd-shine" x1="0" x2="1" y2=".45">
        <stop stopColor="white" stopOpacity=".48" />
        <stop offset="1" stopColor="white" stopOpacity=".13" />
      </linearGradient>
      <filter id="dd-blur" x="-60%" y="-100%" width="220%" height="300%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
      <marker
        id="dd-tip"
        viewBox="0 0 10 10"
        markerWidth="7"
        markerHeight="7"
        refX="9"
        refY="5"
        orient="auto-start-reverse"
      >
        <path d="M0 0 10 5 0 10 2 5Z" fill={isLight ? '#8896ab' : '#64748b'} />
      </marker>
    </defs>
  );
}

function Block({ node, flat, active, isLight }) {
  const { id, icon, group, name } = node;
  const color = groups[group];
  const Icon = symbols[icon] || Box;
  const big = id === 'run';
  const s = big ? 1.64 : 1;
  const labelY = (flat ? 32 : 38) * s + 19;
  return (
    <>
      <g transform={`scale(${s})`}>
        {big && !flat && (
          <>
            <ellipse
              cy="17"
              rx="54"
              ry="27"
              fill="#268aff0b"
              stroke="#268aff"
              strokeDasharray="3 3"
              strokeWidth=".8"
            />
            <ellipse cy="17" rx="47" ry="23" fill="#268aff0c" stroke="#268aff50" strokeWidth=".7" />
          </>
        )}
        <ellipse
          cy="28"
          rx="32"
          ry="12"
          fill={color}
          opacity={isLight ? '.25' : '.38'}
          filter="url(#dd-blur)"
        />
        <g className="block-art" fill={`url(#cube-${group})`}>
          {flat ? (
            <rect width="58" height="58" x="-29" y="-29" rx="14" />
          ) : (
            <>
              <path d="M-35-13Q-35-18-30-20L-5-33Q0-36 5-33L30-20Q35-18 35-13V14Q35 19 30 21L5 34Q0 37-5 34L-30 21Q-35 19-35 14Z" />
              <path
                d="M-34-17Q-33-19-30-20L-5-33Q0-36 5-33L30-20Q33-19 34-17L4-1Q0 1-4-1Z"
                fill="url(#dd-shine)"
              />
              <path
                d="M34.6-16Q35-15 35-13V14Q35 19 30 21L5 34Q2 35.5 0 35.5V0Z"
                fill="#0b124a"
                opacity=".21"
              />
              <path
                d="M-34-17-4-1Q0 1 4-1L34-17M0 0V35"
                fill="none"
                stroke="white"
                opacity=".36"
                strokeWidth="1.15"
              />
              <path d="M-32-18-4-32Q0-34 4-32L32-18" fill="none" stroke="white" opacity=".42" />
            </>
          )}
          <g color="white" transform={flat ? 'scale(1.3)' : 'matrix(1 .51 0 1 -17.6 9)'}>
            <Icon size={icon === 'Docker' ? 26 : 21} x="-10.5" y="-10.5" strokeWidth={2.35} />
          </g>
        </g>
      </g>
      <text
        textAnchor="middle"
        y={labelY}
        fill={active || big ? (isLight ? '#116deb' : '#38bdf8') : isLight ? '#253044' : '#e2e8f0'}
        fontSize={big ? 18 : 14.5}
        stroke={isLight ? '#f9fbfe' : '#060b16'}
        strokeWidth="5"
        paintOrder="stroke"
      >
        {name}
      </text>
    </>
  );
}

function pathFor(a, b, points, flat) {
  const radius = (p) => (p.id === 'run' ? 1.64 : 1) * (flat ? 35 : 40);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const u = dx / d;
  const v = dy / d;
  const stops = [];
  for (const p of points) {
    if (p === a || p === b) continue;
    const along = (p.x - a.x) * u + (p.y - a.y) * v;
    const side = (p.y - a.y) * u - (p.x - a.x) * v;
    if (along < 48 || along > d - 48 || Math.abs(side) > radius(p) + 6) continue;
    const shift = side > 0 ? -radius(p) - 13 : radius(p) + 22;
    stops.push({ x: p.x - v * shift, y: p.y + u * shift, along });
  }
  stops.sort((p1, p2) => p1.along - p2.along);
  function end(p, q) {
    const ex = q.x - p.x;
    const ey = q.y - p.y;
    const len = Math.hypot(ex, ey) || 1;
    const r = radius(p) + (ey > 0 && Math.abs(ex) < 1.18 * ey ? (p.id === 'run' ? 39 : 25) : 0);
    return { x: p.x + (ex * r) / len, y: p.y + (ey * r) / len };
  }
  const start = end(a, stops[0] || b);
  const finish = end(b, stops[stops.length - 1] || a);
  let path = `M${start.x} ${start.y}`;
  stops.forEach((p, i) => {
    const before = stops[i - 1] || start;
    const after = stops[i + 1] || finish;
    path += ` L${p.x * 0.68 + before.x * 0.32} ${p.y * 0.68 + before.y * 0.32} Q${p.x} ${p.y} ${p.x * 0.68 + after.x * 0.32} ${p.y * 0.68 + after.y * 0.32}`;
  });
  return `${path} L${finish.x} ${finish.y}`;
}

export default function DockerGraph({
  onSelect,
  selected,
  highlight,
  category,
  setCategory,
  isLight = true,
}) {
  const [view, set] = useState(initial);
  const [flat, toggle] = useState(false);
  const [hover, over] = useState(null);
  const [width, resize] = useState(1340);
  const svg = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const { angle, pitch, x, y, zoom } = view;
  const focus = hover || highlight || selected;
  const neighbors = edges.filter((e) => e.includes(focus)).flat();

  useEffect(() => {
    const el = svg.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      const ratio = el.clientWidth / Math.max(1, el.clientHeight);
      resize(el.clientWidth >= 900 ? 1360 : Math.min(1360, Math.max(490, ratio * 680)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const change = (f) => set((t) => ({ ...t, zoom: Math.min(3.5, Math.max(0.32, t.zoom * f)) }));

  function move(e) {
    const prev = drag.current;
    if (!prev || !svg.current) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (!moved.current && Math.abs(dx) + Math.abs(dy) < 4) return;
    moved.current = true;
    over(null);
    const ctm = svg.current.getScreenCTM();
    const scale = ctm ? ctm.a : 1;
    set((t) =>
      prev.pan
        ? { ...t, x: t.x + dx / scale, y: t.y + dy / scale }
        : {
            ...t,
            angle: t.angle + dx * 0.005,
            pitch: Math.max(-0.85, Math.min(0.85, t.pitch + dy * 0.005)),
          }
    );
    drag.current = { ...prev, x: e.clientX, y: e.clientY };
  }

  const points = commands.map((c) => {
    const X = c.x - 664;
    const Y = (c.y - 315) * 1.65;
    const Z = c.z;
    const rot = X * Math.sin(angle) + Y * Math.cos(angle);
    return {
      ...c,
      x: 664 + X * Math.cos(angle) - Y * Math.sin(angle),
      y: 315 + rot * Math.sin(0.651 + pitch) + Z * Math.sin(pitch),
    };
  });
  const byId = Object.fromEntries(points.map((p) => [p.id, p]));
  const narrow = width < 900;
  const center = narrow && (highlight || selected) ? byId[highlight || selected] : null;

  return (
    <div className="workspace">
      <svg
        className="scene"
        ref={svg}
        viewBox={`${664 - width / 2} -20 ${width} 680`}
        onWheel={(e) => change(Math.exp(-e.deltaY * 0.0012))}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          moved.current = false;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            pan: flat || e.shiftKey || e.button === 2 || e.pointerType === 'touch',
          };
          svg.current?.setPointerCapture(e.pointerId);
          drag.current.target = e.target.closest('[data-id]')?.dataset.id;
        }}
        onPointerMove={move}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerUp={() => {
          if (!moved.current) onSelect(drag.current?.target || null);
          drag.current = null;
        }}
      >
        <Defs isLight={isLight} />
        <g
          transform={`translate(${664 + x} ${315 + y}) scale(${zoom}) translate(${-(center?.x ?? 664)} ${-(center?.y ?? 315)})`}
        >
          {edges.map(([a, b]) => {
            const lit = [a, b].includes(focus);
            return (
              <path
                key={a + b}
                d={pathFor(byId[a], byId[b], points, flat)}
                stroke={lit ? '#3183f5' : isLight ? '#9daabd' : '#475569'}
                strokeWidth={lit ? 2.5 : 1.65}
                strokeDasharray={lit ? '' : '5 4'}
                opacity={
                  (focus && !lit) ||
                  (category && ![byId[a].group, byId[b].group].includes(category))
                    ? 0.22
                    : 1
                }
                markerEnd="url(#dd-tip)"
                fill="none"
              />
            );
          })}
          {[...points]
            .sort((a, b) => a.y - b.y)
            .map((p) => (
              <g
                key={p.id}
                data-id={p.id}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex="0"
                aria-label={p.name}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelect(p.id);
                }}
                onPointerEnter={() => !drag.current && over(p.id)}
                onPointerLeave={() => over(null)}
                className="command"
                opacity={
                  focus
                    ? focus === p.id || neighbors.includes(p.id)
                      ? 1
                      : 0.32
                    : category && category !== p.group
                      ? 0.19
                      : 1
                }
              >
                <Block node={p} flat={flat} active={focus === p.id} isLight={isLight} />
              </g>
            ))}
        </g>
      </svg>

      <div className="view-switch panel">
        {[false, true].map((f) => (
          <button
            key={String(f)}
            type="button"
            className={flat === f ? 'chosen' : ''}
            onClick={() => {
              toggle(f);
              set(initial);
            }}
          >
            {f ? <Waypoints /> : <Box />}
            {f ? '2D' : '3D'}
          </button>
        ))}
      </div>

      <div className="zoom panel">
        <button type="button" title="Zoom in" onClick={() => change(1.18)}>
          <Plus />
        </button>
        <button type="button" title="Zoom out" onClick={() => change(1 / 1.18)}>
          <Minus />
        </button>
        <button
          type="button"
          title="Fit all commands"
          onClick={() => set({ ...initial, zoom: width / 1360 })}
        >
          <Maximize />
        </button>
      </div>

      <div className="legend panel">
        {Object.entries(groups).map(([g, c]) => (
          <button
            key={g}
            type="button"
            className={category && category !== g ? 'dim' : ''}
            aria-pressed={category === g}
            onClick={() => setCategory(category === g ? null : g)}
          >
            <i style={{ background: c }} />
            {g}
          </button>
        ))}
      </div>

      <div className="hint">
        {flat ? <MousePointer2 /> : <Rotate3D />}
        {flat ? 'Drag to pan' : 'Drag to rotate'}
        <b />
        Scroll to zoom
        <b />
        Click to inspect
      </div>
    </div>
  );
}

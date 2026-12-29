'use client';

import React, { useRef, useState, useEffect } from 'react';
import {
  Terminal,
  Minus,
  Plus,
  Scan,
  RotateCcw,
  Folder,
  FolderPlus,
  List,
  Copy,
  MoveRight,
  Trash2,
  FolderMinus,
  Network,
  HardDrive,
  Blocks,
  Fingerprint,
  Disc3,
  ChartPie,
  ChartNoAxesColumn,
  ChartColumnIncreasing,
  FileSearch,
  Database,
  ArrowUpFromLine,
  ArrowDownToLine,
  DatabaseZap,
  ShieldCheck,
  SlidersHorizontal,
  Search,
  MapPin,
  Clock3,
  CalendarClock,
  CalendarDays,
  History,
  Layers,
  CalendarMinus,
  ListOrdered,
  Timer,
} from 'lucide-react';
const Icons = {
  Terminal,
  Minus,
  Plus,
  Scan,
  RotateCcw,
  Folder,
  FolderPlus,
  List,
  Copy,
  MoveRight,
  Trash2,
  FolderMinus,
  Network,
  HardDrive,
  Blocks,
  Fingerprint,
  Disc3,
  ChartPie,
  ChartNoAxesColumn,
  ChartColumnIncreasing,
  FileSearch,
  Database,
  ArrowUpFromLine,
  ArrowDownToLine,
  DatabaseZap,
  ShieldCheck,
  SlidersHorizontal,
  Search,
  MapPin,
  Clock3,
  CalendarClock,
  CalendarDays,
  History,
  Layers,
  CalendarMinus,
  ListOrdered,
  Timer,
};
import { groups } from '@/lib/storageDag/commands.js';

const slots = [
  [82, 246],
  [232, 303],
  [394, 283],
  [539, 221],
  [604, 91],
  [459, 82],
  [316, 65],
];
const nodes = [
  {
    name: 'Linux',
    icon: 'Terminal',
    color: '#51efd2',
    x: 0,
    y: 0,
    z: 100,
    size: 1.92,
    g: -1,
  },
];
groups.forEach(([name, icon, color, items], g) => {
  const sx = g % 2 ? 1 : -1,
    sy = g < 2 ? -1 : 1;
  nodes.push({
    name,
    icon,
    color,
    x: 207 * sx,
    y: 147 * sy,
    z: 55,
    size: 1.35,
    g,
    parent: 'Linux',
  });
  items.forEach(([id, i], k) =>
    nodes.push({
      name: id,
      icon: i,
      color,
      x: slots[k][0] * sx,
      y: slots[k][1] * sy,
      z: [-20, 0, 28, -15, 20, -20, 10][k],
      g,
      parent: name,
      size: 1,
    })
  );
});
const face = 'M-5 -22 Q0 -25 5 -22 L34 -5 Q42 0 34 5 L5 22 Q0 25 -5 22 L-34 5 Q-42 0 -34 -5Z';
function Block({ node: n, light, hot, choose, setHover }) {
  const Icon = Icons[n.icon],
    big = n.size > 1,
    root = n.g === -1;
  const ink = light
    ? ['#7542ce', '#1574c7', '#ba5c00', '#c62c77', '#008d7a'][root ? 4 : n.g]
    : n.color;
  return (
    <g
      transform={`translate(${n.u} ${n.v})`}
      role="button"
      tabIndex={0}
      aria-label={n.name}
      className="node"
      onPointerEnter={() => setHover(n.name)}
      onPointerLeave={() => setHover('')}
      onClick={() => choose(n)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') choose(n);
      }}
    >
      <g transform={`scale(${n.size * (hot ? 1.1 : 1)})`}>
        <ellipse
          cy="17"
          rx="55"
          ry="34"
          fill={`url(#halo${n.g})`}
          opacity={light ? 0.35 : hot ? 1 : 0.65}
        />
        <g stroke={ink} strokeLinejoin="round">
          <path
            d="M-38 -5V7Q-38 10 -34 12L-5 29Q0 32 5 29L34 12Q38 10 38 7V-5Z"
            fill={`url(#side${n.g})`}
            strokeWidth="1"
          />
          <path d="M-37 5L-5 24Q0 27 5 24L37 5" fill="none" strokeWidth="1.35" opacity=".83" />
          <path d="M0 16V30" opacity=".45" />
          <path
            d={face}
            transform="translate(0 -6)"
            fill={`url(#top${n.g})`}
            strokeWidth={hot ? 2.5 : 1.45}
          />
          <path
            d={face}
            transform="translate(0 -6) scale(.89)"
            fill="none"
            opacity=".25"
            strokeWidth=".8"
          />
        </g>
        <Icon
          x="-13"
          y="-13"
          width="26"
          height="26"
          transform="translate(0 -6) scale(1 .83)"
          color={big && !light ? '#fff' : ink}
          strokeWidth="2.2"
        />
      </g>
      <text
        y={n.size * 32 + (root ? 30 : big ? 24 : 21)}
        textAnchor="middle"
        fill={big && !root ? ink : 'var(--text)'}
        fontSize={root ? 26 : big ? 19 : 17}
        fontWeight={big ? 700 : 600}
        fontFamily={big ? 'inherit' : 'ui-monospace, monospace'}
        stroke="var(--bg)"
        strokeWidth="6"
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        {n.name}
      </text>
    </g>
  );
}
const initial = { a: 0, b: 0, x: 0, y: 0, s: 1 };
export default function Graph({ light, filter, choose, selected }) {
  const [view, V] = useState(initial),
    [hover, H] = useState(''),
    [dim, D] = useState([1400, 800]);
  const svg = useRef(),
    pts = useRef(new Map()),
    moved = useRef(false);
  const [w, h] = dim,
    portrait = w / (h - 115) < 0.92,
    fit = Math.max(
      0.1,
      portrait ? Math.min(w / 720, (h - 158) / 1340) : Math.min(w / 1350, (h - 112) / 751)
    ),
    scale = fit * view.s;
  function zoom(k, x = 0, y = 0) {
    V((v) => {
      const s = Math.min(6, Math.max(0.45, v.s * k));
      return {
        ...v,
        s,
        x: x + ((v.x - x) * s) / v.s,
        y: y + ((v.y - y) * s) / v.s,
      };
    });
  }
  useEffect(() => {
    const el = svg.current,
      obs = new ResizeObserver(() => D([el.clientWidth, el.clientHeight]));
    obs.observe(el);
    function wheel(e) {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoom(
        Math.exp(-e.deltaY * 0.0015),
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2
      );
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      obs.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, []);
  useEffect(() => {
    if (filter === -1) V(initial);
    else {
      const s =
        (portrait ? Math.min(w / 435, (h - 150) / 750) : Math.min(w / 760, (h - 120) / 420)) / fit;
      V({
        ...initial,
        s,
        x: (filter % 2 ? -1 : 1) * (portrait ? 178 : 334) * fit * s,
        y: (filter < 2 ? 1 : -1) * (portrait ? 334 : 178) * fit * s,
      });
    }
  }, [filter, fit, w, h, portrait]);
  function move(e) {
    const map = pts.current,
      p = map.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.clientX,
      dy = e.clientY - p.clientY;
    if (!moved.current && Math.hypot(dx, dy) < 3) return;
    moved.current = true;
    map.set(e.pointerId, e);
    if (map.size > 1) {
      const q = [...map.values()].find((t) => t !== e),
        dist = (t) => Math.hypot(t.clientX - q.clientX, t.clientY - q.clientY);
      zoom(dist(e) / Math.max(1, dist(p)));
      return;
    }
    if (e.shiftKey || e.buttons === 2) V((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    else V((v) => ({ ...v, a: v.a + dx * 0.005, b: v.b + dy * 0.006 }));
  }
  const { a, b } = view,
    ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b);
  const all = nodes
    .map((n) => {
      const X = portrait ? Math.sign(n.x) * Math.abs(n.y) : n.x,
        Y = portrait ? Math.sign(n.y) * Math.abs(n.x) : n.y,
        x = X * ca + n.z * sa,
        z = n.z * ca - X * sa,
        y = Y * cb - z * sb,
        d = z * cb + Y * sb,
        f = 1 / (1 - d / 2400);
      return { ...n, u: x * f, v: y * f, d };
    })
    .sort((n1, n2) => n1.d - n2.d);
  const target = hover || selected,
    active = nodes.find((n) => n.name === target)?.g;
  return (
    <>
      <svg
        ref={svg}
        className="world"
        onPointerDown={(e) => {
          moved.current = false;
          pts.current.set(e.pointerId, e);
          e.target.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={(e) => pts.current.delete(e.pointerId)}
        onPointerCancel={(e) => pts.current.delete(e.pointerId)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
          {[...groups.map((g) => g[2]), '#51efd2'].map((c, i) => {
            const id = i === 4 ? -1 : i;
            return (
              <React.Fragment key={id}>
                <radialGradient id={'halo' + id}>
                  <stop stopColor={c} stopOpacity=".65" />
                  <stop offset="1" stopColor={c} stopOpacity="0" />
                </radialGradient>
                <linearGradient id={'side' + id}>
                  <stop stopColor={c} />
                  <stop offset=".08" stopColor={light ? '#c5cee0' : '#14203a'} />
                  <stop offset=".5" stopColor={c} />
                  <stop offset=".51" stopColor={light ? '#abbacd' : '#0d172b'} />
                  <stop offset="1" stopColor={c} />
                </linearGradient>
                <linearGradient id={'top' + id} x2=".25" y2="1">
                  <stop stopColor={c} />
                  <stop
                    offset=".16"
                    stopColor={light ? 'white' : id === -1 ? '#149f92' : '#1b2841'}
                  />
                  <stop
                    offset=".75"
                    stopColor={light ? '#f7fcff' : id === -1 ? '#07514f' : '#111b30'}
                  />
                  <stop offset="1" stopColor={c} />
                </linearGradient>
              </React.Fragment>
            );
          })}
        </defs>
        <g transform={`translate(${w / 2 + view.x} ${h / 2 - 4 + view.y}) scale(${scale})`}>
          {all.map((n, i) => {
            if (!n.parent) return null;
            const p = all.find((t) => t.name === n.parent),
              dx = n.u - p.u,
              dy = n.v - p.v,
              vertical = Math.abs(dy) > Math.abs(dx) * 0.85;
            const cx = n.u - (vertical ? dx * 0.1 : dx * 0.46),
              cy = n.v - (vertical ? dy * 0.46 : dy * 0.1),
              len = Math.hypot(n.u - cx, n.v - cy) || 1,
              r = Math.min(len * 0.86, n.size * (vertical ? 40 : 51)),
              x = n.u - ((n.u - cx) * r) / len,
              y = n.v - ((n.v - cy) * r) / len;
            const path = `M${p.u} ${p.v} C${p.u + dx * (vertical ? 0.14 : 0.48)} ${p.v + dy * (vertical ? 0.5 : 0.14)} ${cx} ${cy} ${x} ${y}`;
            return (
              <g
                key={n.name}
                opacity={
                  (filter >= 0 && n.g !== filter) || (active >= 0 && active !== n.g) ? 0.12 : 1
                }
                style={{ color: n.color }}
              >
                <path
                  d={path}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={n.size > 1 ? 2.8 : 1.65}
                  opacity=".75"
                />
                <path
                  d="M-7 -4L2 0L-7 4Z"
                  fill="currentColor"
                  transform={`translate(${x} ${y}) rotate(${(Math.atan2(y - cy, x - cx) * 180) / Math.PI})`}
                />
                <circle r="2.7" fill="currentColor">
                  <animateMotion
                    path={path}
                    dur={`${3 + (i % 4)}s`}
                    begin={`${-i * 0.69}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            );
          })}
          {all.map((n) => (
            <g
              key={n.name}
              opacity={filter >= 0 && n.g !== filter && n.g !== -1 ? 0.13 : 1}
              pointerEvents={filter >= 0 && n.g !== filter && n.g !== -1 ? 'none' : 'auto'}
            >
              <Block
                node={n}
                light={light}
                hot={target === n.name}
                setHover={H}
                choose={(node) => {
                  if (!moved.current) choose(node);
                }}
              />
            </g>
          ))}
        </g>
      </svg>
      <div className="tools panel">
        {[
          [Icons.Minus, 'Zoom out', () => zoom(0.82)],
          [Icons.Plus, 'Zoom in', () => zoom(1.22)],
          [
            Icons.Scan,
            'Fit graph',
            () => {
              choose(nodes[0]);
              V(initial);
            },
          ],
          [Icons.RotateCcw, 'Reset rotation', () => V((v) => ({ ...v, a: 0, b: 0 }))],
        ].map(([I, label, action]) => (
          <button key={label} aria-label={label} title={label} onClick={action}>
            <I size={18} />
          </button>
        ))}
      </div>
    </>
  );
}

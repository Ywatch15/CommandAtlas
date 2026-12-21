'use client';

import { memo } from 'react';
import { darken, lighten, clamp } from '@/lib/unixDag/math.js';

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const FACES = [
  { axis: 1, sign: 1, kind: 'top' },
  { axis: 0, sign: 1, kind: 'side' },
  { axis: 0, sign: -1, kind: 'side' },
  { axis: 2, sign: 1, kind: 'side' },
  { axis: 2, sign: -1, kind: 'side' },
];
// light direction in camera space (up-left, toward the viewer)
const L = (() => {
  const v = [-0.45, 0.75, -0.5];
  const m = Math.hypot(...v);
  return v.map((n) => n / m);
})();

/** <defs> with top/side gradients for one colour (shared by every block of that category). */
export function BlockGradients({ id, color, theme }) {
  const dark = theme === 'dark';
  const topA = dark ? lighten(color, 0.3) : lighten(color, 0.55);
  const topB = dark ? darken(color, 0.28) : color;
  const sideA = dark ? darken(color, 0.32) : darken(color, 0.1);
  const sideB = dark ? darken(color, 0.78) : darken(color, 0.45);
  return (
    <>
      <linearGradient id={`ldag-top-${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={topA} />
        <stop offset="1" stopColor={topB} />
      </linearGradient>
      <linearGradient id={`ldag-bevel-${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop
          offset="0"
          stopColor={dark ? lighten(color, 0.1) : lighten(color, 0.05)}
          stopOpacity={dark ? 0.95 : 1}
        />
        <stop
          offset="1"
          stopColor={dark ? darken(color, 0.5) : darken(color, 0.3)}
          stopOpacity="1"
        />
      </linearGradient>
      <linearGradient id={`ldag-side-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sideA} />
        <stop offset="1" stopColor={sideB} />
      </linearGradient>
    </>
  );
}

function Block3D({ node, gradId, color, theme, camera, dim, active, selected, onHover, onSelect }) {
  const { project, rotate, scale } = camera;
  const dark = theme === 'dark';
  const half = [node.w, node.h, node.d];
  const c = [node.x, node.y, node.z];

  const faceOf = (axis, sign, inset = 0) => {
    const [u, v] = [0, 1, 2].filter((a) => a !== axis);
    return CORNERS.map(([a, b]) => {
      const p = [0, 0, 0];
      p[axis] = c[axis] + sign * half[axis];
      p[u] = c[u] + a * (half[u] - inset);
      p[v] = c[v] + b * (half[v] - inset);
      return project(p[0], p[1], p[2]);
    });
  };
  const pts = (poly) => poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const visible = FACES.map((f) => {
    const n = [0, 0, 0];
    n[f.axis] = f.sign;
    const rn = rotate(n[0], n[1], n[2]);
    return { ...f, rn };
  }).filter((f) => f.rn[2] < -0.001);

  // projected centre of the top face + lowest screen point (for the label)
  const top = project(node.x, node.y + node.h, node.z);
  let maxY = -Infinity;
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        maxY = Math.max(
          maxY,
          project(node.x + sx * node.w, node.y + sy * node.h, node.z + sz * node.d).y
        );
      }

  const rel = scale / 0.9;
  const big = node.kind === 'root' ? 1.35 : node.kind === 'cat' ? 1.12 : 1;
  const iconSize = clamp(26 * rel * big, 15, 40);
  const fontSize = clamp(12 * rel * (node.kind === 'cmd' ? 1 : 1.12), 9, 17);
  const Icon = node.icon;

  const edge = dark ? lighten(color, 0.55) : darken(color, 0.1);
  const iconColor = dark ? '#fff' : '#fff';

  return (
    <g
      className="ldag-node"
      style={{
        opacity: dim ? 0.18 : 1,
        filter:
          active || selected
            ? `drop-shadow(0 0 ${selected ? 16 : 11}px ${color})`
            : dark
              ? `drop-shadow(0 0 5px ${color}55)`
              : 'drop-shadow(0 6px 6px rgba(30,40,80,.18))',
      }}
      onPointerEnter={() => onHover(node.id)}
      onPointerLeave={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      {visible
        .filter((f) => f.kind === 'side')
        .map((f) => {
          const poly = faceOf(f.axis, f.sign);
          const dot = f.rn[0] * L[0] + f.rn[1] * L[1] + f.rn[2] * L[2];
          const shade = clamp(0.42 - dot * 0.5, 0, 0.6) * (dark ? 1 : 0.7);
          return (
            <g key={`${f.axis}${f.sign}`}>
              <polygon points={pts(poly)} fill={`url(#ldag-side-${gradId})`} />
              <polygon points={pts(poly)} fill="#000" opacity={shade} />
              <polygon
                points={pts(poly)}
                fill="none"
                stroke={edge}
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      {visible.some((f) => f.kind === 'top') && (
        <g>
          <polygon
            points={pts(faceOf(1, 1))}
            fill={`url(#ldag-top-${gradId})`}
            stroke={edge}
            strokeOpacity={0.7}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          {/* bevel: inset plate with reversed gradient */}
          <polygon
            points={pts(faceOf(1, 1, 7))}
            fill={`url(#ldag-bevel-${gradId})`}
            stroke={dark ? '#fff' : '#fff'}
            strokeOpacity={dark ? 0.28 : 0.55}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </g>
      )}

      {visible.some((f) => f.kind === 'top') && Icon && (
        <Icon
          x={top.x - iconSize / 2}
          y={top.y - iconSize / 2}
          width={iconSize}
          height={iconSize}
          color={iconColor}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.35))' }}
        />
      )}

      <text
        x={top.x}
        y={maxY + fontSize + 5}
        textAnchor="middle"
        fontSize={fontSize}
        className="ldag-label"
        fill={dark ? lighten(color, 0.62) : darken(color, 0.3)}
        stroke={dark ? '#060a14' : '#eef2f9'}
        strokeWidth={3.5}
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ fontWeight: node.kind === 'cmd' ? 600 : 700, pointerEvents: 'none' }}
      >
        {node.label}
      </text>
    </g>
  );
}

export default memo(Block3D);

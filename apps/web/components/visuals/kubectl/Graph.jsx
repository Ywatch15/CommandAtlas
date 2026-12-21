'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import {
  FileCode2,
  SquareTerminal,
  Database,
  Settings,
  Box,
  Boxes,
  Layers,
  Server,
  CheckCircle2,
  List,
  ShieldCheck,
  FileText,
  Plus,
  Minus,
  Scan,
  RotateCcw,
  Pause,
  Play,
  Maximize,
  Minimize,
  X,
} from 'lucide-react';
import { commands } from '@/lib/kubectlDag/commands.js';
import './kubectlGraph.css';

const colors = ['#aa81ff', '#21dbed', '#418aff', '#ffb440', '#f276c4', '#21dbbf', '#63de84'];
const positions = [
  [-2, 0],
  [-1, -1],
  [0, 0],
  [1, -1],
  [-1, 1],
  [0, 2],
  [1, 1],
];
const diamond =
  'M-67 -5 L-10 -38 Q0 -43 10 -38 L67 -5 Q76 0 67 5 L10 38 Q0 43 -10 38 L-67 5 Q-76 0 -67 -5Z';

function Wheel() {
  return (
    <svg
      x="-25"
      y="-25"
      width="50"
      height="50"
      viewBox="-25 -25 50 50"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
    >
      <circle r="16" />
      <circle r="4" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} transform={`rotate(${(i * 360) / 7})`} d="M0 -5V-22 M-2 -14L0 -9L2 -14" />
      ))}
    </svg>
  );
}

function Tile({ x, y, i, label, active, select, dim, uid, pitch }) {
  const color = colors[i];
  const key = uid + i;
  const Icon = [FileCode2, SquareTerminal, Layers, Database, Settings, Boxes, Box][i];
  const Glyph =
    i === 3 && label !== 'etcd'
      ? ShieldCheck
      : i === 6 && !label.includes('Pod')
        ? CheckCircle2
        : i === 5 && label !== 'ReplicaSet'
          ? List
          : i === 4 && label.includes('Kubelet')
            ? Server
            : i === 0 && label !== 'Manifest'
              ? FileText
              : Icon;
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={'kb-node' + (active ? ' selected' : '')}
      style={{ '--tone': color, opacity: dim ? 0.28 : 1 }}
      role="button"
      aria-label={label}
      tabIndex="0"
      onClick={select}
      onKeyDown={(e) => {
        if (e.key === 'Enter') select();
      }}
    >
      <defs>
        <linearGradient id={key + 't'} x2=".25" y2="1">
          <stop stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity=".42" />
        </linearGradient>
        <linearGradient id={key + 's'}>
          <stop stopColor={color} stopOpacity=".65" />
          <stop offset=".48" stopColor={color} stopOpacity=".24" />
          <stop offset=".52" stopColor={color} stopOpacity=".5" />
          <stop offset="1" stopColor={color} stopOpacity=".22" />
        </linearGradient>
        <radialGradient id={key + 'g'}>
          <stop stopColor={color} stopOpacity=".35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse rx="111" ry="66" cy="26" fill={`url(#${key}g)`} />
      <g transform={`scale(1 ${0.5 + (pitch / 0.57) * 0.5})`}>
        <g className="kb-chip">
          <path
            d="M-71.5 0 V29 Q-72 33 -67 35 L-10 68 Q0 73 10 68 L67 35 Q72 33 71.5 29 V0Z"
            fill="#091326"
          />
          {[30, 23, 15, 8, 0].map((h, k) => (
            <g key={h} transform={`translate(0 ${h})`}>
              <path d={diamond} fill="#081428" />
              <path
                d={diamond}
                fill={`url(#${key + (h ? 's' : 't')})`}
                stroke={color}
                strokeWidth={k === 2 ? 3 : 1.4}
                strokeOpacity={k === 1 ? 0.45 : 1}
              />
            </g>
          ))}
          <path d={diamond} stroke="white" opacity=".45" fill="none" />
          <path
            d="M-57 38l4 2m4 2 4 2m4 2 4 2"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".9"
          />
          <g transform="translate(0 -5)" style={{ filter: 'drop-shadow(0 3px 3px #07163866)' }}>
            {label === 'API Server' ? (
              <Wheel />
            ) : (
              <Glyph x={-20} y={-20} width={40} height={40} stroke="white" strokeWidth={2.1} />
            )}
          </g>
        </g>
      </g>
      <text
        y={96 + 60 * (pitch - 0.57)}
        textAnchor="middle"
        fontSize="17"
        fontWeight="600"
        fill="var(--ink)"
        stroke="var(--ground)"
        strokeWidth="5"
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
}

export default function Graph({ command = 'apply', light = false }) {
  const data = commands.find((d) => d.id === command) || commands[2];
  const uid = 'kb' + useId().replace(/\W/g, '');
  const [view, setView] = useState([0, 0.57, 1]);
  const [angle, pitch, zoom] = view;
  const [selected, choose] = useState(null);
  const [step, setStep] = useState(-1);
  const [expanded, expand] = useState(false);
  const drag = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    choose(null);
    setStep(-1);
  }, [command]);

  useEffect(() => {
    if (step < 0) return;
    const t = setTimeout(() => setStep(step === 6 ? -1 : step + 1), 1050);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    function esc(e) {
      if (e.key === 'Escape') {
        expand(false);
        choose(null);
      }
    }
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const points = positions.map(([px, pz], i) => {
    const ox = px + 0.5;
    const oz = pz - 0.5;
    return {
      i,
      x: 430 + 220 * (ox * Math.cos(angle) - oz * Math.sin(angle)),
      y: 266 + 220 * pitch * (oz * Math.cos(angle) + ox * Math.sin(angle)),
    };
  });

  const scale = (v) => setView(([a, p, s]) => [a, p, Math.min(2.4, Math.max(0.45, s * v))]);
  const flow = data.edges[2][0] === 3 ? [0, 1, 3, 2, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6];

  return (
    <div className={`kb-viz ${light ? 'light' : ''} ${expanded ? 'kb-full' : ''}`}>
      <button type="button" className="kb-play" onClick={() => setStep(step < 0 ? 0 : -1)}>
        {step < 0 ? <Play size={15} fill="currentColor" /> : <Pause size={15} />}{' '}
        {step < 0 ? 'Play flow' : 'Stop flow'}
      </button>
      <div
        className="kb-viz-scene"
        onWheel={(e) => scale(e.deltaY < 0 ? 1.08 : 1 / 1.08)}
        onPointerDown={(e) => {
          moved.current = false;
          drag.current = [e.clientX, e.clientY, angle, pitch];
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const [x, y, a, p] = drag.current;
          if (Math.hypot(x - e.clientX, y - e.clientY) > 4) {
            moved.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setView([
              a + (e.clientX - x) / 210,
              Math.max(0.3, Math.min(0.94, p + (e.clientY - y) / 400)),
              zoom,
            ]);
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClick={(e) => {
          if (!moved.current && !e.target.closest('.kb-node')) choose(null);
        }}
      >
        <svg viewBox="0 0 860 565" width="100%" height="100%" style={{ overflow: 'visible' }}>
          <g transform={`translate(430 280) scale(${zoom}) translate(-430 -280)`}>
            {data.edges.map(([a, b], i) => {
              const A = points[a];
              const B = points[b];
              const id = uid + 'line' + i;
              const d = `M${A.x} ${A.y + 23}L${B.x} ${B.y + 23}`;
              const color = colors[b];
              const on = step < 0 || flow.indexOf(b) <= step;
              return (
                <g key={i} opacity={on ? 1 : 0.2}>
                  <linearGradient
                    id={id}
                    gradientUnits="userSpaceOnUse"
                    x1={A.x}
                    y1={A.y}
                    x2={B.x}
                    y2={B.y}
                  >
                    <stop stopColor={colors[a]} />
                    <stop offset="1" stopColor={color} />
                  </linearGradient>
                  <path
                    d={d}
                    stroke={`url(#${id})`}
                    strokeWidth="7"
                    opacity=".38"
                    style={{ filter: 'blur(4px)' }}
                  />
                  <path d={d} stroke={`url(#${id})`} strokeWidth="2.4" />
                  <path
                    transform={`translate(${(A.x + B.x) / 2} ${(A.y + B.y) / 2 + 23}) rotate(${(Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI})`}
                    d="M-5 -5L4 0L-5 5"
                    stroke={color}
                    fill="none"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle r="3" fill="white" style={{ filter: `drop-shadow(0 0 4px ${color})` }}>
                    <animateMotion dur={step < 0 ? '3s' : '1s'} path={d} repeatCount="indefinite" />
                  </circle>
                </g>
              );
            })}
            {[...points]
              .sort((a, b) => a.y - b.y)
              .map((p) => (
                <Tile
                  {...p}
                  key={p.i}
                  uid={uid}
                  pitch={pitch}
                  label={data.labels[p.i]}
                  active={selected === p.i || flow[step] === p.i}
                  dim={step >= 0 && flow.indexOf(p.i) > step}
                  select={() => {
                    if (!moved.current) choose(p.i);
                  }}
                />
              ))}
          </g>
        </svg>
      </div>
      {selected !== null && (
        <div className="kb-info">
          <button type="button" aria-label="Close node" onClick={() => choose(null)}>
            <X size={16} />
          </button>
          <strong style={{ color: light ? 'var(--ink)' : colors[selected] }}>
            {data.labels[selected]}
          </strong>
          <div>
            {
              [
                'Input',
                'Command',
                'Handler',
                'Related service',
                'Processing',
                'Intermediate result',
                'Outcome',
              ][selected]
            }
          </div>
          {data.edges
            .filter(([a, b]) => a === selected || b === selected)
            .map(([a, b]) => (
              <p key={a + '-' + b}>
                {data.labels[a]} → {data.labels[b]}
              </p>
            ))}
        </div>
      )}
      <div className="kb-tools">
        <button type="button" title="Zoom out" onClick={() => scale(1 / 1.15)}>
          <Minus />
        </button>
        <button
          type="button"
          className="kb-percent"
          title="Actual size"
          onClick={() => setView([angle, pitch, 1])}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" title="Zoom in" onClick={() => scale(1.15)}>
          <Plus />
        </button>
        <i />
        <button
          type="button"
          title="Fit graph"
          onClick={() =>
            setView([
              angle,
              pitch,
              Math.min(
                1,
                405 / Math.max(...points.map((p) => Math.abs(p.x - 430) + 70)),
                272 / Math.max(...points.map((p) => Math.abs(p.y - 266) + 90))
              ),
            ])
          }
        >
          <Scan />
        </button>
        <button type="button" title="Reset view" onClick={() => setView([0, 0.57, 1])}>
          <RotateCcw />
        </button>
        <i />
        <button
          type="button"
          title={expanded ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={() => expand(!expanded)}
        >
          {expanded ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </div>
  );
}

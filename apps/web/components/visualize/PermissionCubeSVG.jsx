'use client';

import React from 'react';
import {
  ROLES,
  BITS,
  SPECIAL_KEYS,
  toOctal,
  toSymbolic,
} from '@/lib/visualize/engines/permissionCube.js';

const BIT_LABELS = { r: 'Read (4)', w: 'Write (2)', x: 'Exec (1)' };
const SPECIAL_LABELS = { setuid: 'setuid (4)', setgid: 'setgid (2)', sticky: 'sticky (1)' };

export default function PermissionCubeSVG({ state, highlight = [], onToggle = null }) {
  const octal = toOctal(state);
  const symbolic = toSymbolic(state);
  const highlightSet = new Set(highlight);

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] font-mono">
        <span className="px-3 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-primary">
          Octal: <strong className="text-accent-primary">{octal}</strong>
        </span>
        <span className="px-3 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-primary">
          Symbolic: <strong className="text-accent-primary">-{symbolic}</strong>
        </span>
        <span className="px-3 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-muted">
          umask: {`0${state.umask.owner}${state.umask.group}${state.umask.other}`}
        </span>
      </div>

      <svg
        viewBox="0 0 540 310"
        className="w-full max-w-[540px] h-auto select-none"
        role="img"
        aria-label={`Permission matrix ${octal} (${symbolic})`}
      >
        {/* Column headers */}
        {BITS.map((bit, bIdx) => (
          <text
            key={bit}
            x={190 + bIdx * 110}
            y={28}
            textAnchor="middle"
            fill="#9ca3af"
            fontSize="12"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {BIT_LABELS[bit]}
          </text>
        ))}

        {/* 3x3 Permission Grid */}
        {ROLES.map((role, rIdx) => {
          const y = 48 + rIdx * 66;
          return (
            <g key={role}>
              <text
                x={24}
                y={y + 30}
                fill="#e5e7eb"
                fontSize="13"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {role.toUpperCase()}
              </text>

              {BITS.map((bit, bIdx) => {
                const x = 144 + bIdx * 110;
                const active = Boolean(state[role][bit]);
                const cellId = `${role}-${bit}`;
                const isHl = highlightSet.has(cellId);

                return (
                  <g
                    key={cellId}
                    onClick={() => onToggle && onToggle(role, bit)}
                    style={{ cursor: onToggle ? 'pointer' : 'default' }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={92}
                      height={50}
                      rx={8}
                      fill={active ? 'rgba(163, 230, 53, 0.16)' : '#0c0c0c'}
                      stroke={isHl ? '#facc15' : active ? '#a3e635' : '#2e2e2e'}
                      strokeWidth={isHl ? 2.5 : 1.5}
                      strokeDasharray={active ? undefined : '4 3'}
                    />
                    <text
                      x={x + 46}
                      y={y + 24}
                      textAnchor="middle"
                      fill={active ? '#a3e635' : '#6b7280'}
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {active ? bit.toUpperCase() : '—'}
                    </text>
                    <text
                      x={x + 46}
                      y={y + 41}
                      textAnchor="middle"
                      fill={active ? '#d9f99d' : '#52525b'}
                      fontSize="10"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {active ? 'ON' : 'OFF'}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Special bits ring row */}
        <line x1={24} y1={250} x2={494} y2={250} stroke="#262626" strokeWidth={1} />
        <text
          x={24}
          y={282}
          fill="#9ca3af"
          fontSize="11"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          SPECIAL
        </text>
        {SPECIAL_KEYS.map((key, idx) => {
          const x = 144 + idx * 110;
          const active = Boolean(state.special[key]);
          return (
            <g
              key={key}
              onClick={() => onToggle && onToggle('special', key)}
              style={{ cursor: onToggle ? 'pointer' : 'default' }}
            >
              <rect
                x={x}
                y={260}
                width={92}
                height={34}
                rx={17}
                fill={active ? 'rgba(250, 204, 21, 0.16)' : '#0c0c0c'}
                stroke={active ? '#facc15' : '#2e2e2e'}
                strokeWidth={1.5}
              />
              <text
                x={x + 46}
                y={281}
                textAnchor="middle"
                fill={active ? '#facc15' : '#71717a'}
                fontSize="11"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {SPECIAL_LABELS[key]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

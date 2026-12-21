'use client';

import React, { useMemo, useState } from 'react';
import { getProcessSceneGraph } from '@/lib/visualize/engines/processTree.js';

const STATE_META = {
  R: { label: 'Running', color: '#a3e635' },
  S: { label: 'Sleeping', color: '#38bdf8' },
  T: { label: 'Stopped', color: '#facc15' },
  Z: { label: 'Zombie', color: '#ef4444' },
  X: { label: 'Exited', color: '#52525b' },
};

export default function ProcessTreeSVG({ state, highlight = [] }) {
  const graph = useMemo(() => getProcessSceneGraph(state), [state]);
  const [selectedPid, setSelectedPid] = useState(null);
  const hlSet = useMemo(() => new Set((highlight || []).map(String)), [highlight]);

  const maxSiblings = Math.max(1, ...graph.nodes.map((n) => n.siblingsAtDepth));
  const width = Math.max(480, maxSiblings * 140 + 80);
  const levelH = 86;
  const padY = 48;
  const height = Math.max(240, padY * 2 + graph.maxDepth * levelH + 36);

  const posMap = useMemo(() => {
    const m = new Map();
    for (const n of graph.nodes) {
      const span = (n.siblingsAtDepth - 1) * 136;
      const x = width / 2 - span / 2 + n.idxInDepth * 136;
      const y = padY + n.depth * levelH;
      m.set(n.pid, { x, y });
    }
    return m;
  }, [graph.nodes, width]);

  const selectedNode =
    graph.nodes.find((n) => n.pid === selectedPid) || graph.nodes[graph.nodes.length - 1];

  const pgids = useMemo(
    () => Array.from(new Set(graph.nodes.filter((n) => n.state !== 'X').map((n) => n.pgid))),
    [graph.nodes]
  );

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-mono">
        {['R', 'S', 'T', 'Z'].map((st) => (
          <span
            key={st}
            className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-secondary flex items-center gap-1.5"
          >
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: STATE_META[st].color }}
            />
            {st}: {STATE_META[st].label}
          </span>
        ))}
        <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-muted">
          PGIDs: {pgids.join(', ') || 'none'}
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-[var(--radius-sm)] bg-[#050505] border border-border-subtle p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[440px] select-none"
          role="img"
          aria-label={`Process tree with ${graph.nodes.filter((n) => n.state !== 'X').length} active processes`}
        >
          {/* Edges */}
          {graph.edges.map((edge) => {
            const p1 = posMap.get(edge.from.pid);
            const p2 = posMap.get(edge.to.pid);
            if (!p1 || !p2) return null;
            const midY = (p1.y + p2.y) / 2;
            const d = `M ${p1.x} ${p1.y + 20} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y - 20}`;
            return (
              <path
                key={edge.id}
                d={d}
                fill="none"
                stroke={edge.isReparented ? '#facc15' : edge.isExited ? '#3f3f46' : '#52525b'}
                strokeWidth={edge.isReparented ? 2 : 2}
                strokeDasharray={edge.isReparented || edge.isExited ? '5 3' : undefined}
                opacity={edge.isExited ? 0.35 : 0.9}
              />
            );
          })}

          {/* Process Nodes */}
          {graph.nodes.map((node) => {
            const pt = posMap.get(node.pid);
            if (!pt) return null;
            const meta = STATE_META[node.state] || STATE_META.S;
            const isHighlighted =
              hlSet.has(String(node.pid)) ||
              hlSet.has(`pid-${node.pid}`) ||
              hlSet.has(`pgid-${node.pgid}`) ||
              hlSet.has(node.name);
            const isSelected = selectedNode?.pid === node.pid;

            return (
              <g
                key={node.pid}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setSelectedPid(node.pid)}
                className="cursor-pointer"
                opacity={node.state === 'X' ? 0.35 : 1}
              >
                {isHighlighted && (
                  <rect
                    x={-58}
                    y={-24}
                    width={116}
                    height={48}
                    rx={10}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                  />
                )}
                <rect
                  x={-52}
                  y={-19}
                  width={104}
                  height={38}
                  rx={8}
                  fill="#0b0b0b"
                  stroke={isSelected ? '#ffffff' : meta.color}
                  strokeWidth={isSelected ? 2.5 : 2}
                />
                <text
                  x={0}
                  y={-2}
                  textAnchor="middle"
                  fill="#f5f5f5"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {node.name.length > 12 ? `${node.name.slice(0, 11)}…` : node.name}
                </text>
                <text
                  x={0}
                  y={12}
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {`PID ${node.pid} · ${node.state} · PG ${node.pgid}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedNode && (
        <div className="w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] font-mono">
          <span className="text-text-primary">
            <strong className="text-accent-primary">{selectedNode.name}</strong> (PID{' '}
            {selectedNode.pid}, PPID {selectedNode.ppid}, PGID {selectedNode.pgid})
          </span>
          <span className="text-text-muted">
            State: {(STATE_META[selectedNode.state] || STATE_META.S).label}
            {selectedNode.reparented ? ' · reparented to PID 1' : ''}
          </span>
        </div>
      )}
    </div>
  );
}

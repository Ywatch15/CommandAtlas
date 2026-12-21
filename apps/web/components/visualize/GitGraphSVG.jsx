'use client';

import React, { useMemo, useState } from 'react';
import { getGitSceneGraph } from '@/lib/visualize/engines/gitGraph.js';

const LANE_COLORS = ['#a3e635', '#38bdf8', '#facc15', '#f472b6'];

export default function GitGraphSVG({ state, highlight = [] }) {
  const graph = useMemo(() => getGitSceneGraph(state), [state]);
  const [selectedId, setSelectedId] = useState(null);
  const hlSet = useMemo(() => new Set(highlight || []), [highlight]);

  const maxLane = Math.max(0, ...graph.nodes.map((n) => n.lane));
  const stepX = 96;
  const padX = 56;
  const padY = 58;
  const laneY = 74;
  const width = Math.max(460, padX * 2 + Math.max(0, graph.nodes.length - 1) * stepX);
  const height = Math.max(210, padY * 2 + maxLane * laneY + 34);

  const posMap = useMemo(() => {
    const m = new Map();
    graph.nodes.forEach((n, idx) => {
      m.set(n.id, {
        x: padX + idx * stepX,
        y: padY + n.lane * laneY,
      });
    });
    return m;
  }, [graph.nodes]);

  const selectedNode =
    graph.nodes.find((n) => n.id === selectedId) ||
    graph.nodes.find((n) => n.isHead) ||
    graph.nodes[graph.nodes.length - 1];

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-[12.5px] font-mono">
        <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-primary">
          HEAD:{' '}
          <strong className="text-accent-primary">
            {graph.head.type === 'branch'
              ? `${graph.head.ref} (${graph.head.commitId})`
              : `detached @ ${graph.head.commitId}`}
          </strong>
        </span>
        {Object.entries(graph.branches).map(([bName, cid], idx) => (
          <span
            key={bName}
            className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-text-secondary"
          >
            <span
              className="inline-block w-2 h-2 rounded-full mr-1.5"
              style={{ backgroundColor: LANE_COLORS[idx % LANE_COLORS.length] }}
            />
            {bName}@{cid}
          </span>
        ))}
      </div>

      <div className="w-full overflow-x-auto rounded-[var(--radius-sm)] bg-[#050505] border border-border-subtle p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[420px] select-none"
          role="img"
          aria-label={`Git commit graph with ${graph.nodes.length} commits, HEAD at ${graph.head.commitId}`}
        >
          {/* Edges */}
          {graph.edges.map((edge) => {
            const p1 = posMap.get(edge.from.id);
            const p2 = posMap.get(edge.to.id);
            if (!p1 || !p2) return null;
            const dx = (p2.x - p1.x) * 0.5;
            const d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
            const color =
              LANE_COLORS[(edge.isMergeEdge ? edge.from.lane : edge.to.lane) % LANE_COLORS.length];
            return (
              <path
                key={edge.id}
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={edge.isMergeEdge ? 2 : 2.5}
                strokeDasharray={edge.isOrphaned ? '4 4' : edge.isMergeEdge ? '6 3' : undefined}
                opacity={edge.isOrphaned ? 0.3 : 0.85}
              />
            );
          })}

          {/* Commit Nodes */}
          {graph.nodes.map((node) => {
            const pt = posMap.get(node.id);
            if (!pt) return null;
            const color = LANE_COLORS[node.lane % LANE_COLORS.length];
            const isHighlighted = hlSet.has(node.id) || node.branchLabels.some((b) => hlSet.has(b));
            const isSelected = selectedNode?.id === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                opacity={node.isOrphaned ? 0.35 : 1}
              >
                {isHighlighted && (
                  <circle
                    r={22}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                  />
                )}
                {node.isHead && (
                  <g transform="translate(0, -34)">
                    <rect x={-22} y={-11} width={44} height={18} rx={4} fill="#a3e635" />
                    <text
                      x={0}
                      y={2}
                      textAnchor="middle"
                      fill="#050505"
                      fontSize="10"
                      fontWeight="800"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      HEAD
                    </text>
                  </g>
                )}
                <circle
                  r={16}
                  fill="#0b0b0b"
                  stroke={isSelected ? '#ffffff' : color}
                  strokeWidth={isSelected ? 3 : 2.5}
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fill="#f5f5f5"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {node.id}
                </text>

                {/* Branch pills below node */}
                {node.branchLabels.map((bName, bIdx) => (
                  <g key={bName} transform={`translate(0, ${28 + bIdx * 19})`}>
                    <rect
                      x={-36}
                      y={-9}
                      width={72}
                      height={16}
                      rx={4}
                      fill="#141414"
                      stroke={color}
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={2}
                      textAnchor="middle"
                      fill={color}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {bName.length > 11 ? `${bName.slice(0, 10)}…` : bName}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      {selectedNode && (
        <div className="w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[12px] font-mono">
          <span className="text-text-primary">
            <strong className="text-accent-primary">{selectedNode.id}</strong>: {selectedNode.msg}
          </span>
          <span className="text-text-muted">
            parents: {selectedNode.parents.length ? selectedNode.parents.join(', ') : 'root'}
            {selectedNode.isOrphaned ? ' · orphaned' : ''}
          </span>
        </div>
      )}
    </div>
  );
}

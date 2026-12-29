'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ROLE_SKILL_TREES } from '@/data/roleSkillTrees';
import './RoleSkillTree.css';

const ROADMAP_STORAGE_KEY = 'commandatlas_roadmap_completed_v1';
const LABS_STORAGE_KEY = 'commandatlas_break_fix_solved_v1';

export default function RoleSkillTree() {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_SKILL_TREES[0].id);
  const [completedIds, setCompletedIds] = useState([]);
  const [solvedLabIds, setSolvedLabIds] = useState([]);

  useEffect(() => {
    try {
      const savedNodes = window.localStorage.getItem(ROADMAP_STORAGE_KEY);
      const savedLabs = window.localStorage.getItem(LABS_STORAGE_KEY);
      if (savedNodes) setCompletedIds(JSON.parse(savedNodes));
      if (savedLabs) setSolvedLabIds(JSON.parse(savedLabs));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const activeTree = useMemo(
    () => ROLE_SKILL_TREES.find((t) => t.id === selectedRoleId) || ROLE_SKILL_TREES[0],
    [selectedRoleId]
  );

  const allNodes = useMemo(() => activeTree.tiers.flatMap((tier) => tier.nodes), [activeTree]);

  const isNodeComplete = useCallback(
    (node) => completedIds.includes(node.id) || (node.labId && solvedLabIds.includes(node.labId)),
    [completedIds, solvedLabIds]
  );

  const toggleNode = (nodeId) => {
    setCompletedIds((prev) => {
      const next = prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId];
      try {
        window.localStorage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const completedCount = allNodes.filter(isNodeComplete).length;
  const pct = allNodes.length ? Math.round((completedCount / allNodes.length) * 100) : 0;

  const nodePositions = useMemo(() => {
    const map = new Map();
    activeTree.tiers.forEach((tier, tIdx) => {
      const x = 140 + tIdx * 280;
      tier.nodes.forEach((node, nIdx) => {
        const y = 76 + nIdx * 116;
        map.set(node.id, { x, y, node });
      });
    });
    return map;
  }, [activeTree]);

  const edges = useMemo(() => {
    const list = [];
    nodePositions.forEach(({ x, y, node }) => {
      node.prereqs.forEach((preId) => {
        const parent = nodePositions.get(preId);
        if (!parent) return;
        const midX = (parent.x + x) / 2;
        list.push({
          id: `${preId}->${node.id}`,
          d: `M ${parent.x + 88} ${parent.y} C ${midX} ${parent.y}, ${midX} ${y}, ${x - 88} ${y}`,
          unlocked: isNodeComplete(parent.node),
        });
      });
    });
    return list;
  }, [nodePositions, isNodeComplete]);

  const svgWidth = Math.max(820, 180 + activeTree.tiers.length * 280);
  const maxNodesInTier = Math.max(...activeTree.tiers.map((t) => t.nodes.length), 2);
  const svgHeight = Math.max(260, 76 + maxNodesInTier * 116);

  return (
    <section className="rst-root" aria-label="Career roadmaps">
      <header className="rst-header">
        <div>
          <p className="rst-eyebrow">Career roadmaps</p>
          <h2 className="rst-title">Career Roadmaps</h2>
          <p className="rst-subtitle">{activeTree.summary}</p>
        </div>
        <div className="rst-meter">
          <span>
            {completedCount}/{allNodes.length} nodes ({pct}%)
          </span>
          <div className="rst-track">
            <div className="rst-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      <div className="rst-role-bar" role="tablist">
        {ROLE_SKILL_TREES.map((tree) => (
          <button
            key={tree.id}
            type="button"
            role="tab"
            aria-selected={tree.id === selectedRoleId}
            className={`rst-role-btn ${tree.id === selectedRoleId ? 'is-active' : ''}`}
            onClick={() => setSelectedRoleId(tree.id)}
          >
            {tree.role}
          </button>
        ))}
      </div>

      {/* SVG Prerequisite Graph */}
      <div className="rst-svg-wrap">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          width={svgWidth}
          height={svgHeight}
          className="rst-svg"
          role="img"
          aria-label={`${activeTree.role} prerequisite graph`}
        >
          {edges.map((edge) => (
            <path
              key={edge.id}
              d={edge.d}
              fill="none"
              className={`rst-edge ${edge.unlocked ? 'is-unlocked' : ''}`}
            />
          ))}

          {Array.from(nodePositions.values()).map(({ x, y, node }) => {
            const done = isNodeComplete(node);
            const prereqsMet = node.prereqs.every((id) => {
              const p = nodePositions.get(id);
              return p ? isNodeComplete(p.node) : true;
            });

            return (
              <g
                key={node.id}
                transform={`translate(${x - 88}, ${y - 34})`}
                className="rst-node-g"
                onClick={() => toggleNode(node.id)}
              >
                <rect
                  width="176"
                  height="68"
                  rx="10"
                  className={`rst-box ${done ? 'is-done' : prereqsMet ? 'is-ready' : 'is-locked'}`}
                />
                <text x="14" y="24" className="rst-tag">
                  {done ? 'DONE' : prereqsMet ? 'READY' : 'LOCKED'}
                </text>
                <text x="14" y="48" className="rst-node-title">
                  {node.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Actionable Node Cards (Verified Links Only) */}
      <div className="rst-cards">
        {allNodes.map((node) => {
          const done = isNodeComplete(node);
          return (
            <article key={node.id} className={`rst-card ${done ? 'is-done' : ''}`}>
              <div className="rst-card-top">
                <h3>{node.title}</h3>
                <button
                  type="button"
                  className="rst-toggle-btn"
                  onClick={() => toggleNode(node.id)}
                >
                  {done ? 'Completed' : 'Mark Done'}
                </button>
              </div>
              <div className="rst-links">
                <Link href={node.href} className="rst-link-primary">
                  Open {node.kind === 'sandbox' ? 'Sandbox' : 'Error'} →
                </Link>
                <Link href={node.errorHref} className="rst-link-secondary">
                  Error Decoder
                </Link>
                <Link href="/build/grep" className="rst-link-secondary">
                  Break &amp; Fix Lab
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

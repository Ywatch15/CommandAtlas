'use client';

import React, { useMemo, useState } from 'react';
import './GitCommitGraph.css';

const INITIAL_STATE = {
  nextNum: 5,
  currentBranch: 'main',
  headId: 'c3',
  branches: {
    main: 'c3',
    'feat/api': 'c4',
  },
  commits: [
    { id: 'c1', label: 'c1', msg: 'init repo', branch: 'main', parents: [], lane: 0 },
    { id: 'c2', label: 'c2', msg: 'add router', branch: 'main', parents: ['c1'], lane: 0 },
    { id: 'c3', label: 'c3', msg: 'auth middleware', branch: 'main', parents: ['c2'], lane: 0 },
    { id: 'c4', label: 'c4', msg: 'rate limiter', branch: 'feat/api', parents: ['c2'], lane: 1 },
  ],
};

function cloneState(state) {
  return {
    nextNum: state.nextNum,
    currentBranch: state.currentBranch,
    headId: state.headId,
    branches: { ...state.branches },
    commits: state.commits.map((c) => ({ ...c, parents: [...c.parents] })),
  };
}

export default function GitCommitGraph() {
  const [history, setHistory] = useState([INITIAL_STATE]);
  const [selectedId, setSelectedId] = useState('c3');
  const [newBranchName, setNewBranchName] = useState('feat/auth');
  const [logLine, setLogLine] = useState('Ready on main -> c3');

  const state = history[history.length - 1];

  const commitState = (next, message) => {
    setHistory((prev) => [...prev, next]);
    setSelectedId(next.headId);
    setLogLine(message);
  };

  const handleCommit = () => {
    const next = cloneState(state);
    const id = `c${next.nextNum}`;
    const lane = next.currentBranch === 'main' ? 0 : 1;
    next.commits.push({
      id,
      label: id,
      msg: `update ${next.currentBranch} #${next.nextNum}`,
      branch: next.currentBranch,
      parents: [next.headId],
      lane,
    });
    next.branches[next.currentBranch] = id;
    next.headId = id;
    next.nextNum += 1;
    commitState(next, `git commit -m "${id}" on ${next.currentBranch}`);
  };

  const handleCreateBranch = (e) => {
    e.preventDefault();
    const clean = newBranchName.trim().replace(/\s+/g, '-');
    if (!clean) return;
    const next = cloneState(state);
    next.branches[clean] = next.headId;
    next.currentBranch = clean;
    commitState(next, `git checkout -b ${clean} (from ${next.headId})`);
  };

  const handleSwitchBranch = (branchName) => {
    if (!state.branches[branchName]) return;
    const next = cloneState(state);
    next.currentBranch = branchName;
    next.headId = next.branches[branchName];
    commitState(next, `git switch ${branchName}`);
  };

  const handleMergeNoFf = () => {
    const sourceBranch = state.currentBranch === 'main' ? 'feat/api' : 'main';
    const sourceTip = state.branches[sourceBranch];
    if (!sourceTip || sourceTip === state.headId) {
      setLogLine('Nothing to merge: branches are already aligned.');
      return;
    }
    const next = cloneState(state);
    const id = `c${next.nextNum}`;
    const lane = next.currentBranch === 'main' ? 0 : 1;
    next.commits.push({
      id,
      label: id,
      msg: `merge ${sourceBranch} into ${next.currentBranch}`,
      branch: next.currentBranch,
      parents: [next.headId, sourceTip],
      lane,
    });
    next.branches[next.currentBranch] = id;
    next.headId = id;
    next.nextNum += 1;
    commitState(next, `git merge --no-ff ${sourceBranch} -> ${id}`);
  };

  const handleRebaseOntoMain = () => {
    const mainTip = state.branches.main;
    if (state.currentBranch === 'main' || !mainTip || mainTip === state.headId) {
      setLogLine('Switch to a feature branch to rebase onto main.');
      return;
    }
    const next = cloneState(state);
    const id = `c${next.nextNum}`;
    next.commits.push({
      id,
      label: id,
      msg: `rebased ${state.currentBranch} onto ${mainTip}`,
      branch: next.currentBranch,
      parents: [mainTip],
      lane: 1,
    });
    next.branches[next.currentBranch] = id;
    next.headId = id;
    next.nextNum += 1;
    commitState(next, `git rebase main (${state.currentBranch} -> ${id})`);
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const trimmed = history.slice(0, -1);
    const prev = trimmed[trimmed.length - 1];
    setHistory(trimmed);
    setSelectedId(prev.headId);
    setLogLine('Reverted last simulated Git action.');
  };

  const handleReset = () => {
    setHistory([INITIAL_STATE]);
    setSelectedId(INITIAL_STATE.headId);
    setLogLine('Graph reset to initial state.');
  };

  const layout = useMemo(() => {
    const spacingX = 112;
    const padX = 72;
    const laneY = [88, 178, 250];
    const map = new Map();
    state.commits.forEach((commit, idx) => {
      const laneIdx = Math.min(commit.lane ?? 0, laneY.length - 1);
      map.set(commit.id, {
        ...commit,
        x: padX + idx * spacingX,
        y: laneY[laneIdx],
      });
    });
    return map;
  }, [state.commits]);

  const edges = useMemo(() => {
    const list = [];
    layout.forEach((node) => {
      node.parents.forEach((parentId, pIdx) => {
        const parent = layout.get(parentId);
        if (!parent) return;
        const midX = (parent.x + node.x) / 2;
        const d = `M ${parent.x} ${parent.y} C ${midX} ${parent.y}, ${midX} ${node.y}, ${node.x} ${node.y}`;
        list.push({
          id: `${parent.id}->${node.id}-${pIdx}`,
          d,
          isMerge: pIdx > 0,
        });
      });
    });
    return list;
  }, [layout]);

  const svgWidth = Math.max(760, 140 + state.commits.length * 112);
  const selectedCommit = layout.get(selectedId) || layout.get(state.headId);

  const refsByCommit = useMemo(() => {
    const acc = new Map();
    Object.entries(state.branches).forEach(([name, tipId]) => {
      const arr = acc.get(tipId) || [];
      arr.push(name);
      acc.set(tipId, arr);
    });
    return acc;
  }, [state.branches]);

  return (
    <section className="gcg-root" aria-label="SVG Git Commit Graph">
      <header className="gcg-header">
        <div>
          <p className="gcg-eyebrow">SANDBOX 03 / DAG TOPOLOGY</p>
          <h2 className="gcg-title">SVG Git Commit Graph</h2>
        </div>
        <div className="gcg-head-pill">
          HEAD → <strong>{state.currentBranch}</strong> ({state.headId})
        </div>
      </header>

      {/* Action Bar */}
      <div className="gcg-controls">
        <button type="button" className="gcg-btn-lime" onClick={handleCommit}>
          Commit
        </button>
        <button type="button" className="gcg-btn" onClick={handleMergeNoFf}>
          Merge --no-ff
        </button>
        <button type="button" className="gcg-btn" onClick={handleRebaseOntoMain}>
          Rebase onto main
        </button>
        <button
          type="button"
          className="gcg-btn"
          onClick={handleUndo}
          disabled={history.length <= 1}
        >
          Undo
        </button>
        <button type="button" className="gcg-btn" onClick={handleReset}>
          Reset
        </button>

        <form className="gcg-branch-form" onSubmit={handleCreateBranch}>
          <input
            type="text"
            className="gcg-input"
            value={newBranchName}
            onChange={(e) => setNewBranchName(e.target.value)}
            placeholder="feat/auth"
            aria-label="New branch name"
          />
          <button type="submit" className="gcg-btn">
            Branch
          </button>
        </form>
      </div>

      {/* Branch Switcher */}
      <div className="gcg-branches">
        {Object.keys(state.branches).map((branchName) => (
          <button
            key={branchName}
            type="button"
            className={`gcg-branch-pill ${state.currentBranch === branchName ? 'is-active' : ''}`}
            onClick={() => handleSwitchBranch(branchName)}
          >
            {branchName} @ {state.branches[branchName]}
          </button>
        ))}
      </div>

      {/* SVG Commit DAG */}
      <div className="gcg-svg-wrap">
        <svg
          viewBox={`0 0 ${svgWidth} 290`}
          width={svgWidth}
          height="290"
          className="gcg-svg"
          role="img"
          aria-label="Git commit graph diagram"
        >
          <line x1="24" y1="88" x2={svgWidth - 24} y2="88" className="gcg-lane-line" />
          <line x1="24" y1="178" x2={svgWidth - 24} y2="178" className="gcg-lane-line" />

          {edges.map((edge) => (
            <path
              key={edge.id}
              d={edge.d}
              className={`gcg-edge ${edge.isMerge ? 'is-merge' : ''}`}
              fill="none"
            />
          ))}

          {Array.from(layout.values()).map((node) => {
            const isHead = node.id === state.headId;
            const isSelected = node.id === selectedId;
            const branchRefs = refsByCommit.get(node.id) || [];

            return (
              <g key={node.id} className="gcg-node-group" onClick={() => setSelectedId(node.id)}>
                {branchRefs.map((refName, idx) => (
                  <g key={refName} transform={`translate(${node.x}, ${node.y - 42 - idx * 24})`}>
                    <rect
                      x={-44}
                      y={-11}
                      width={88}
                      height={20}
                      rx={5}
                      className={refName === state.currentBranch ? 'gcg-ref-active' : 'gcg-ref'}
                    />
                    <text textAnchor="middle" y={3} className="gcg-ref-text">
                      {refName === state.currentBranch ? `* ${refName}` : refName}
                    </text>
                  </g>
                ))}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 22 : 19}
                  className={`gcg-circle ${isHead ? 'is-head' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                />
                <text x={node.x} y={node.y + 4} textAnchor="middle" className="gcg-node-label">
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Inspector & Command Log */}
      <div className="gcg-footer">
        <div className="gcg-log">{logLine}</div>
        {selectedCommit && (
          <div className="gcg-inspector">
            <strong>{selectedCommit.id}</strong> — {selectedCommit.msg}{' '}
            <span className="gcg-muted">
              (branch: {selectedCommit.branch}, parents:{' '}
              {selectedCommit.parents.join(', ') || 'root'})
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

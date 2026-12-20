'use client';

import React, { useMemo, useState } from 'react';
import './LivePipeWorkbench.css';

const PRESETS = {
  logs: {
    label: 'Nginx 5xx Triage',
    input: [
      '200 GET /health 2ms',
      '502 GET /api/orders 410ms',
      '502 GET /api/orders 390ms',
      '404 GET /favicon.ico 4ms',
      '503 GET /api/pay 920ms',
      '502 GET /api/orders 405ms',
    ],
    stages: [
      { id: 'grep', cmd: "grep -E '50[0-9]'", enabled: true, mode: 'filter5xx' },
      { id: 'awk', cmd: "awk '{print $3}'", enabled: true, mode: 'paths' },
      { id: 'sort', cmd: 'sort | uniq -c | sort -nr', enabled: true, mode: 'count' },
    ],
  },
  docker: {
    label: 'Container Port Audit',
    input: [
      'web-api    0.0.0.0:8080->80/tcp',
      'worker     -',
      'postgres   127.0.0.1:5432->5432/tcp',
      'redis      0.0.0.0:6379->6379/tcp',
      'cron-job   -',
    ],
    stages: [
      { id: 'grep', cmd: "grep -- '->'", enabled: true, mode: 'boundOnly' },
      { id: 'awk', cmd: "awk '{print $1, $2}'", enabled: true, mode: 'compact' },
      { id: 'sort', cmd: 'sort', enabled: true, mode: 'sortLines' },
    ],
  },
  git: {
    label: 'Hotfix Author Tally',
    input: [
      'fix: auth token expiry | sundaram',
      'chore: bump deps | ci-bot',
      'fix: race in queue | sundaram',
      'feat: rate limiter | ananya',
      'fix: cors header | sundaram',
    ],
    stages: [
      { id: 'grep', cmd: "grep '^fix:'", enabled: true, mode: 'fixesOnly' },
      { id: 'awk', cmd: "awk -F'| ' '{print $2}'", enabled: true, mode: 'authors' },
      { id: 'sort', cmd: 'sort | uniq -c | sort -nr', enabled: true, mode: 'count' },
    ],
  },
};

function runStage(lines, stage) {
  if (!stage.enabled) return lines;

  switch (stage.mode) {
    case 'filter5xx':
      return lines.filter((l) => /\b5\d\d\b/.test(l));
    case 'boundOnly':
      return lines.filter((l) => l.includes('->'));
    case 'fixesOnly':
      return lines.filter((l) => l.startsWith('fix:'));
    case 'paths':
      return lines.map((l) => l.split(/\s+/)[2] || l);
    case 'compact':
      return lines.map((l) => {
        const parts = l.trim().split(/\s+/);
        return `${parts[0]}  ${parts.slice(1).join(' ')}`;
      });
    case 'authors':
      return lines.map((l) => (l.split('|')[1] || l).trim());
    case 'sortLines':
      return [...lines].sort();
    case 'count': {
      const counts = new Map();
      lines.forEach((l) => counts.set(l, (counts.get(l) || 0) + 1));
      return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([val, n]) => `${String(n).padStart(4, ' ')}  ${val}`);
    }
    default:
      return lines;
  }
}

export default function LivePipeWorkbench() {
  const [presetKey, setPresetKey] = useState('logs');
  const [stages, setStages] = useState(PRESETS.logs.stages);
  const [copied, setCopied] = useState(false);

  const preset = PRESETS[presetKey];

  const handlePresetChange = (key) => {
    setPresetKey(key);
    setStages(PRESETS[key].stages.map((s) => ({ ...s })));
    setCopied(false);
  };

  const toggleStage = (id) => {
    setStages((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const moveStage = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= stages.length) return;
    setStages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const pipelineTrace = useMemo(() => {
    const trace = [{ label: 'stdin', lines: preset.input, cmd: 'cat stream.log' }];
    let current = preset.input;
    stages.forEach((st) => {
      current = runStage(current, st);
      trace.push({
        label: st.id,
        cmd: st.cmd,
        enabled: st.enabled,
        lines: current,
      });
    });
    return trace;
  }, [preset.input, stages]);

  const commandString = useMemo(() => {
    const activeCmds = stages.filter((s) => s.enabled).map((s) => s.cmd);
    return ['cat stream.log', ...activeCmds].join(' |\n  ');
  }, [stages]);

  const handleCopy = async () => {
    const flat = commandString.replace(/\s*\|\s*\n\s*/g, ' | ');
    try {
      await navigator.clipboard.writeText(flat);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const finalLines = pipelineTrace[pipelineTrace.length - 1]?.lines || [];

  return (
    <section className="lpw-root" aria-label="Live Pipe Workbench">
      <header className="lpw-header">
        <div>
          <p className="lpw-eyebrow">SANDBOX 01 / SVG STREAM</p>
          <h2 className="lpw-title">Live Pipe Workbench</h2>
        </div>
        <div className="lpw-presets">
          {Object.entries(PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={`lpw-pill ${presetKey === key ? 'is-active' : ''}`}
              onClick={() => handlePresetChange(key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* SVG Pipeline Flow Diagram */}
      <div className="lpw-svg-wrap">
        <svg
          viewBox="0 0 880 120"
          className="lpw-svg"
          role="img"
          aria-label="Pipe stage flow diagram"
        >
          <defs>
            <marker
              id="lpw-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#a3e635" />
            </marker>
          </defs>

          {pipelineTrace.map((node, idx) => {
            const x = 16 + idx * 218;
            const isBypassed = idx > 0 && !node.enabled;
            const nextX = x + 172;

            return (
              <g key={`${node.label}-${idx}`}>
                <rect
                  x={x}
                  y={22}
                  width={172}
                  height={76}
                  rx={10}
                  className={`lpw-node ${isBypassed ? 'is-bypassed' : 'is-live'}`}
                />
                <text x={x + 14} y={46} className="lpw-node-tag">
                  {node.label.toUpperCase()}
                </text>
                <text x={x + 158} y={46} textAnchor="end" className="lpw-node-count">
                  {node.lines.length}L
                </text>
                <text x={x + 14} y={74} className="lpw-node-cmd">
                  {isBypassed ? 'BYPASSED' : node.cmd.slice(0, 22)}
                </text>

                {idx < pipelineTrace.length - 1 && (
                  <line
                    x1={nextX + 4}
                    y1={60}
                    x2={x + 214}
                    y2={60}
                    className="lpw-edge"
                    markerEnd="url(#lpw-arrow)"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Stage Controls */}
      <div className="lpw-stages">
        {stages.map((stage, idx) => (
          <div key={stage.id} className={`lpw-stage-card ${stage.enabled ? '' : 'is-off'}`}>
            <div className="lpw-stage-top">
              <label className="lpw-check">
                <input
                  type="checkbox"
                  checked={stage.enabled}
                  onChange={() => toggleStage(stage.id)}
                />
                <span>{stage.id}</span>
              </label>
              <div className="lpw-reorder">
                <button
                  type="button"
                  onClick={() => moveStage(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move stage left"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => moveStage(idx, 1)}
                  disabled={idx === stages.length - 1}
                  aria-label="Move stage right"
                >
                  →
                </button>
              </div>
            </div>
            <code className="lpw-stage-cmd">{stage.cmd}</code>
          </div>
        ))}
      </div>

      {/* Input / Output Comparison */}
      <div className="lpw-io-grid">
        <div className="lpw-pane">
          <div className="lpw-pane-head">
            <span>stdin ({preset.input.length} lines)</span>
          </div>
          <pre className="lpw-pre">{preset.input.join('\n')}</pre>
        </div>

        <div className="lpw-pane">
          <div className="lpw-pane-head">
            <span className="lpw-lime">stdout ({finalLines.length} lines)</span>
            <button type="button" className="lpw-copy-btn" onClick={handleCopy}>
              {copied ? 'Copied' : 'Copy Pipe'}
            </button>
          </div>
          <pre className="lpw-pre lpw-pre-out">
            {finalLines.length ? finalLines.join('\n') : '(empty stream)'}
          </pre>
        </div>
      </div>

      <div className="lpw-cmd-bar">
        <code>{commandString}</code>
      </div>
    </section>
  );
}

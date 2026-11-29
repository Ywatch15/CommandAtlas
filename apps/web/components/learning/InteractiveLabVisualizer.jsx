'use client';

/**
 * Pure CSS isometric 3D-perspective + animated SVG topology visualizer for Learning Labs.
 * Uses our stepped-dark CSS tokens and respects prefers-reduced-motion.
 */

const DIAGRAM_CONFIG = {
  'filesystem-permissions': {
    title: 'Filesystem & Permission Topology',
    nodes: [
      {
        id: 'logs',
        x: 60,
        y: 120,
        label: '/var/log',
        sub: 'syslog • auth.log',
        states: ['inspect-inodes'],
      },
      {
        id: 'script',
        x: 250,
        y: 60,
        label: 'deploy.sh',
        sub: 'chmod 0750',
        states: ['lock-permissions'],
      },
      {
        id: 'app',
        x: 430,
        y: 120,
        label: '/opt/app',
        sub: 'deploy:ops',
        states: ['transfer-ownership'],
      },
    ],
    links: [
      { d: 'M 170 140 L 250 96', activeOn: ['inspect-inodes', 'lock-permissions'] },
      { d: 'M 360 96 L 430 140', activeOn: ['lock-permissions', 'transfer-ownership'] },
    ],
  },
  'git-commit-dag': {
    title: 'Git Commit DAG & Branch Graph',
    nodes: [
      {
        id: 'index',
        x: 40,
        y: 125,
        label: 'Staging Index',
        sub: '8f3a1c2',
        states: ['stage-and-commit'],
      },
      {
        id: 'main',
        x: 185,
        y: 125,
        label: 'main',
        sub: 'HEAD',
        states: ['stage-and-commit', 'linear-rebase'],
      },
      {
        id: 'feat',
        x: 330,
        y: 55,
        label: 'feat/rate-limiter',
        sub: 'isolated',
        states: ['branch-split', 'linear-rebase'],
      },
      { id: 'origin', x: 470, y: 125, label: 'origin', sub: 'upstream', states: ['push-remote'] },
    ],
    links: [
      { d: 'M 145 148 L 185 148', activeOn: ['stage-and-commit'] },
      { d: 'M 285 136 L 330 82', activeOn: ['branch-split', 'linear-rebase'] },
      { d: 'M 435 82 L 470 136', activeOn: ['push-remote'] },
    ],
  },
  'docker-runtime': {
    title: 'OCI Image Layers & Container Bridge',
    nodes: [
      {
        id: 'build',
        x: 45,
        y: 125,
        label: 'web-api:v1',
        sub: '8 OCI layers',
        states: ['build-layers'],
      },
      {
        id: 'host',
        x: 195,
        y: 55,
        label: 'Host :8080',
        sub: 'bridge nat',
        states: ['run-port-bridge'],
      },
      {
        id: 'ctn',
        x: 335,
        y: 125,
        label: 'Container api',
        sub: 'PID 1 • :80',
        states: ['run-port-bridge', 'exec-tty'],
      },
      {
        id: 'logs',
        x: 475,
        y: 65,
        label: 'stdout/stderr',
        sub: 'tail stream',
        states: ['stream-logs'],
      },
    ],
    links: [
      { d: 'M 150 135 L 195 82', activeOn: ['build-layers', 'run-port-bridge'] },
      { d: 'M 300 82 L 335 135', activeOn: ['run-port-bridge', 'exec-tty'] },
      { d: 'M 440 135 L 475 90', activeOn: ['stream-logs'] },
    ],
  },
  'network-ssh-tunnel': {
    title: 'Socket Ports & Encrypted SSH Tunnel',
    nodes: [
      {
        id: 'local',
        x: 40,
        y: 125,
        label: 'Local :5432',
        sub: 'ss / dig',
        states: ['scan-ports', 'port-forward', 'dns-resolve'],
      },
      {
        id: 'bastion',
        x: 225,
        y: 60,
        label: 'Bastion :22',
        sub: 'Ed25519',
        states: ['ssh-handshake', 'port-forward'],
      },
      {
        id: 'db',
        x: 430,
        y: 125,
        label: '10.0.2.40:5432',
        sub: 'private VPC',
        states: ['port-forward', 'dns-resolve'],
      },
    ],
    links: [
      { d: 'M 150 140 L 225 88', activeOn: ['scan-ports', 'ssh-handshake', 'port-forward'] },
      { d: 'M 340 88 L 430 140', activeOn: ['port-forward', 'dns-resolve'] },
    ],
  },
  'k8s-cluster-mesh': {
    title: 'Kubernetes Control Plane & Worker Mesh',
    nodes: [
      {
        id: 'ctrl',
        x: 45,
        y: 120,
        label: 'Control Plane',
        sub: 'prod ns',
        states: ['pods-scheduled', 'rollout-undo'],
      },
      {
        id: 'deploy',
        x: 225,
        y: 55,
        label: 'deploy/api',
        sub: 'replicas: 3',
        states: ['scale-replicas', 'rollout-undo'],
      },
      {
        id: 'pods',
        x: 425,
        y: 120,
        label: 'worker-01 Pods',
        sub: 'logs stream',
        states: ['pods-scheduled', 'scale-replicas', 'aggregate-logs'],
      },
    ],
    links: [
      { d: 'M 155 132 L 225 82', activeOn: ['pods-scheduled', 'scale-replicas', 'rollout-undo'] },
      { d: 'M 340 82 L 425 132', activeOn: ['scale-replicas', 'aggregate-logs'] },
    ],
  },
  'shell-pipeline-gate': {
    title: 'Bash Execution Gate & Parallel Workers',
    nodes: [
      {
        id: 'guard',
        x: 40,
        y: 120,
        label: 'set -euo',
        sub: 'strict gate',
        states: ['strict-guards'],
      },
      {
        id: 'xargs',
        x: 200,
        y: 55,
        label: 'xargs -P 4',
        sub: '4 workers',
        states: ['parallel-workers'],
      },
      {
        id: 'gate',
        x: 355,
        y: 125,
        label: '&& / || Branch',
        sub: 'exit code 0',
        states: ['exit-gate-pass'],
      },
      { id: 'cron', x: 480, y: 65, label: 'crontab', sub: '0 2 * * *', states: ['cron-timeline'] },
    ],
    links: [
      { d: 'M 145 132 L 200 80', activeOn: ['strict-guards', 'parallel-workers'] },
      { d: 'M 305 80 L 355 136', activeOn: ['parallel-workers', 'exit-gate-pass'] },
      { d: 'M 455 132 L 480 92', activeOn: ['cron-timeline'] },
    ],
  },
  'log-filter-funnel': {
    title: 'Unix Log Forensics Pipeline',
    nodes: [
      {
        id: 'raw',
        x: 40,
        y: 125,
        label: 'access.log',
        sub: 'HTTP 502/504',
        states: ['grep-filter'],
      },
      {
        id: 'awk',
        x: 195,
        y: 60,
        label: 'awk + grep',
        sub: 'col $1, $7',
        states: ['grep-filter', 'awk-columns'],
      },
      {
        id: 'rank',
        x: 345,
        y: 125,
        label: 'sort | uniq -c',
        sub: 'top IPs',
        states: ['rank-histogram'],
      },
      { id: 'jq', x: 480, y: 65, label: 'jq Filter', sub: '> 500ms', states: ['jq-tree-filter'] },
    ],
    links: [
      { d: 'M 145 136 L 195 86', activeOn: ['grep-filter', 'awk-columns'] },
      { d: 'M 300 86 L 345 136', activeOn: ['awk-columns', 'rank-histogram'] },
      { d: 'M 450 136 L 480 92', activeOn: ['jq-tree-filter'] },
    ],
  },
  'kernel-process-ring': {
    title: 'Kernel Process, FD & Signal Monitor',
    nodes: [
      {
        id: 'mem',
        x: 45,
        y: 120,
        label: 'Memory Rank',
        sub: 'PID 1044 • 28%',
        states: ['mem-rank'],
      },
      { id: 'fd', x: 200, y: 55, label: 'lsof :4400', sub: 'FD 21u LISTEN', states: ['trace-fd'] },
      { id: 'disk', x: 350, y: 125, label: 'nvme0n1p1', sub: '68% ext4', states: ['disk-bars'] },
      {
        id: 'sig',
        x: 480,
        y: 65,
        label: 'SIGTERM 15',
        sub: 'PID 2319',
        states: ['sigterm-graceful'],
      },
    ],
    links: [
      { d: 'M 150 132 L 200 80', activeOn: ['mem-rank', 'trace-fd'] },
      { d: 'M 305 80 L 350 136', activeOn: ['trace-fd', 'disk-bars'] },
      { d: 'M 450 132 L 480 92', activeOn: ['sigterm-graceful'] },
    ],
  },
};

export default function InteractiveLabVisualizer({
  diagramType = 'filesystem-permissions',
  diagramState = '',
  labStatus = 'idle',
}) {
  const spec = DIAGRAM_CONFIG[diagramType] || DIAGRAM_CONFIG['filesystem-permissions'];
  const isRunning = labStatus === 'running';
  const isCompleted = labStatus === 'completed';

  return (
    <div className={`lab-visualizer-shell status-${labStatus}`}>
      <div className="lab-vis-header">
        <div className="lab-vis-title-group">
          <span className="lab-vis-eyebrow">Interactive System Diagram</span>
          <span className="lab-vis-title">{spec.title}</span>
        </div>

        <span className={`lab-status-pill pill-${labStatus}`} role="status">
          <span className="status-dot" aria-hidden="true" />
          {isRunning
            ? `Running • ${diagramState}`
            : isCompleted
              ? `Verified • ${diagramState}`
              : 'Idle • Run command below'}
        </span>
      </div>

      {/* Isometric 3D Perspective Stage */}
      <div className="lab-iso-viewport">
        <div className="lab-iso-plane">
          <svg
            viewBox="0 0 600 210"
            className="lab-svg"
            role="img"
            aria-label={`${spec.title} showing ${diagramState || 'initial'} state`}
          >
            {/* Isometric grid lines */}
            <defs>
              <pattern id="ca-iso-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="600" height="210" fill="url(#ca-iso-grid)" rx="6" />

            {/* Animated Data-Flow Connections */}
            {spec.links.map((lnk, idx) => {
              const isLinkActive =
                isCompleted ||
                (isRunning && lnk.activeOn.includes(diagramState)) ||
                lnk.activeOn.includes(diagramState);
              const strokeColor = isCompleted
                ? 'var(--success)'
                : isRunning || isLinkActive
                  ? 'var(--accent-primary)'
                  : 'var(--border-section)';

              return (
                <g key={idx}>
                  <path
                    d={lnk.d}
                    fill="none"
                    stroke="var(--border-section)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d={lnk.d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isLinkActive ? '2.5' : '1.5'}
                    strokeLinecap="round"
                    className={`flow-path ${isRunning ? 'is-flowing' : isCompleted ? 'is-done' : ''}`}
                  />
                </g>
              );
            })}

            {/* Isometric 3D-Extruded Node Cards */}
            {spec.nodes.map((node) => {
              const isNodeTargeted = node.states.includes(diagramState);
              const nodeStroke =
                isCompleted && isNodeTargeted
                  ? 'var(--success)'
                  : isNodeTargeted
                    ? 'var(--accent-primary)'
                    : 'var(--border-section)';
              const nodeFill =
                isNodeTargeted && (isRunning || isCompleted)
                  ? 'var(--bg-hover)'
                  : 'var(--bg-elevated)';

              return (
                <g key={node.id} className="iso-node">
                  {/* Extruded 3D bottom/side shadow slab */}
                  <rect
                    x={node.x + 4}
                    y={node.y + 6}
                    width="112"
                    height="50"
                    rx="6"
                    fill="var(--bg-recessed)"
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                  />
                  {/* Primary elevated face */}
                  <rect
                    x={node.x}
                    y={node.y}
                    width="112"
                    height="50"
                    rx="6"
                    fill={nodeFill}
                    stroke={nodeStroke}
                    strokeWidth={isNodeTargeted ? '1.8' : '1'}
                  />
                  {/* Node status indicator dot */}
                  <circle
                    cx={node.x + 12}
                    cy={node.y + 16}
                    r="3.5"
                    fill={
                      isCompleted && isNodeTargeted
                        ? 'var(--success)'
                        : isNodeTargeted
                          ? 'var(--accent-primary)'
                          : 'var(--text-muted)'
                    }
                  />
                  <text
                    x={node.x + 21}
                    y={node.y + 19}
                    fill="var(--text-primary)"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x + 10}
                    y={node.y + 37}
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontFamily="var(--font-ui)"
                  >
                    {node.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <style jsx>{`
        .lab-visualizer-shell {
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 14px 16px;
          margin-bottom: 20px;
          transition: border-color 0.2s ease;
        }

        .lab-visualizer-shell.status-running {
          border-color: var(--accent-primary);
        }

        .lab-visualizer-shell.status-completed {
          border-color: rgba(16, 185, 129, 0.45);
        }

        .lab-vis-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
          flex-wrap: wrap;
        }

        .lab-vis-title-group {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .lab-vis-eyebrow {
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--accent-primary);
        }

        .lab-vis-title {
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-primary);
        }

        .lab-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11.5px;
          font-family: var(--font-mono);
          padding: 4px 10px;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-elevated);
          color: var(--text-muted);
        }

        .lab-status-pill.pill-running {
          color: var(--accent-primary);
          border-color: var(--accent-primary);
          background-color: var(--accent-bg);
        }

        .lab-status-pill.pill-completed {
          color: var(--success);
          border-color: rgba(16, 185, 129, 0.4);
          background-color: rgba(16, 185, 129, 0.1);
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background-color: currentColor;
        }

        .lab-iso-viewport {
          overflow: hidden;
          border-radius: 6px;
          padding: 4px 0 10px 0;
        }

        .lab-iso-plane {
          transform: perspective(900px) rotateX(18deg);
          transform-origin: center center;
          transition: transform 0.25s ease;
        }

        .lab-visualizer-shell:hover .lab-iso-plane {
          transform: perspective(900px) rotateX(12deg);
        }

        .lab-svg {
          width: 100%;
          height: auto;
          display: block;
        }

        :global(.flow-path.is-flowing) {
          stroke-dasharray: 7 6;
          animation: labFlow 0.75s linear infinite;
        }

        :global(.flow-path.is-done) {
          stroke-dasharray: none;
        }

        @keyframes labFlow {
          from {
            stroke-dashoffset: 26;
          }
          to {
            stroke-dashoffset: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .lab-iso-plane,
          .lab-visualizer-shell:hover .lab-iso-plane {
            transform: none;
            transition: none;
          }

          :global(.flow-path.is-flowing) {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

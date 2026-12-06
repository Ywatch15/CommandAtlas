export const findWhatUsesAPort = {
  engine: 'decision-tree',
  slug: 'find-what-uses-a-port',
  title: 'Find What Is Using a Port',
  subtitle:
    'Resolve EADDRINUSE safely by checking listeners, owning PIDs, and service supervisors.',
  category: 'networking',
  nodes: [
    {
      id: 'ss-listen',
      level: 0,
      label: 'Find Listening Socket & PID',
      sublabel: 'sudo ss -tulpn',
      risk: 'safe',
      command: "sudo ss -tulpn 'sport = :8080'",
      output:
        'Netid  State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process\ntcp    LISTEN  0       511     127.0.0.1:8080      0.0.0.0:*          users:(("node",pid=18422,fd=21))',
      explanation:
        'Queries the Linux kernel socket table directly with sudo so root-owned services are not hidden (on macOS, use sudo lsof -nP -iTCP:8080 -sTCP:LISTEN).',
      whatToLookFor:
        'Extract the numeric pid=18422 from Process and note whether Local Address is 127.0.0.1 (local only) or 0.0.0.0/* (all interfaces).',
    },
    {
      id: 'ps-inspect',
      level: 1,
      parentId: 'ss-listen',
      branchCondition: 'PID Found',
      label: 'Inspect Full Command & Parent',
      sublabel: 'ps -fp 18422 -ww',
      risk: 'safe',
      command: 'ps -fp 18422 -ww',
      output:
        'UID        PID  PPID  C STIME TTY          TIME CMD\nalex     18422  1410  0 21:40 pts/1    00:00:04 node /home/alex/app/server.js --port 8080',
      explanation:
        'Reveals the owning user, parent PID (PPID), and full untruncated command line so you never accidentally kill a shared database or reverse proxy.',
      whatToLookFor:
        'PPID = 1 or containerd-shim means a supervisor (systemd or Docker) owns it and will immediately respawn the process if you raw-kill the PID.',
    },
    {
      id: 'stop-service',
      level: 2,
      parentId: 'ps-inspect',
      branchCondition: 'Managed by systemd / Docker',
      label: 'Stop via Service Manager',
      sublabel: 'systemctl stop / docker stop',
      risk: 'caution',
      command: "sudo systemctl stop myapp.service && sudo ss -tulpn 'sport = :8080'",
      output:
        'Netid  State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process\n(empty — port 8080 is now free)',
      explanation:
        'Stopping the systemd unit or Docker container prevents automatic restarts from immediately re-binding port 8080.',
      whatToLookFor: 'Re-running ss returns only the header row with zero LISTEN entries on :8080.',
    },
    {
      id: 'kill-graceful',
      level: 2,
      parentId: 'ps-inspect',
      branchCondition: 'Standalone Dev Process',
      label: 'Send Graceful SIGTERM',
      sublabel: 'kill 18422',
      risk: 'caution',
      command: "kill 18422 && sleep 2 && sudo ss -tulpn 'sport = :8080'",
      output:
        'Netid  State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process\n(empty — port 8080 released cleanly)',
      explanation:
        'SIGTERM lets the process close listening sockets and flush open files cleanly instead of leaving stale lockfiles behind.',
      whatToLookFor:
        'Port :8080 disappears from ss within 2 seconds; escalate to kill -9 18422 only if ps -p 18422 confirms it ignored SIGTERM.',
    },
  ],
};

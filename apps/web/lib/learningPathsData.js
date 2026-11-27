export const STATIC_PATHS = {
  'linux-fundamentals': {
    slug: 'linux-fundamentals',
    category: 'Linux',
    difficulty: 'Beginner',
    title: 'Linux Fundamentals for DevOps',
    description:
      'Master essential Linux terminal navigation, file permissions, and process management.',
    diagramType: 'filesystem-permissions',
    steps: [
      {
        id: 'linux-1',
        title: 'Inspecting System & Log Directories',
        description:
          'List hidden files, ownership metadata, and permission bits across system log directories.',
        commandRef: 'ls',
        sandboxCommand: 'ls -la /var/log',
        expectedOutput:
          'drwxr-xr-x  8 root syslog 4096 Nov 27 09:12 .\n-rw-r-----  1 syslog adm  184320 Nov 27 10:50 syslog\n-rw-r-----  1 syslog adm   42190 Nov 27 10:48 auth.log',
        diagramState: 'inspect-inodes',
      },
      {
        id: 'linux-2',
        title: 'Locking Down Deployment Scripts',
        description:
          'Restrict execution permissions on production scripts so only the owner and ops group can execute them.',
        commandRef: 'chmod',
        sandboxCommand: 'chmod 750 deploy.sh',
        expectedOutput: 'Permissions updated: -rwxr-x--- (0750) on deploy.sh',
        diagramState: 'lock-permissions',
      },
      {
        id: 'linux-3',
        title: 'Transferring Service Directory Ownership',
        description:
          'Recursively assign application runtime directories to a dedicated non-root service account.',
        commandRef: 'chown',
        sandboxCommand: 'chown -R deploy:ops /opt/app',
        expectedOutput:
          'Ownership changed recursively to deploy:ops for /opt/app (14 files, 3 directories)',
        diagramState: 'transfer-ownership',
      },
    ],
  },
  'git-mastery': {
    slug: 'git-mastery',
    category: 'Git',
    difficulty: 'Intermediate',
    title: 'Git Version Control Mastery',
    description:
      'Step-by-step guide to repository initialization, branching workflows, and commit history manipulation.',
    diagramType: 'git-commit-dag',
    steps: [
      {
        id: 'git-1',
        title: 'Staging & Atomic Commits',
        description:
          'Stage verified changes into the index and record a clean, self-contained commit.',
        commandRef: 'git-commit',
        sandboxCommand: 'git add src/auth.js && git commit -m "feat: add token verifier"',
        expectedOutput:
          '[main 8f3a1c2] feat: add token verifier\n 1 file changed, 42 insertions(+), 4 deletions(-)',
        diagramState: 'stage-and-commit',
      },
      {
        id: 'git-2',
        title: 'Isolating Feature Branches',
        description: 'Create and switch to an isolated feature branch off the current HEAD.',
        commandRef: 'git-switch',
        sandboxCommand: 'git switch -c feat/rate-limiter',
        expectedOutput: "Switched to a new branch 'feat/rate-limiter'",
        diagramState: 'branch-split',
      },
      {
        id: 'git-3',
        title: 'Replaying History with Rebase',
        description:
          'Rebase your feature branch onto the latest main tip to maintain a linear commit graph.',
        commandRef: 'git-rebase',
        sandboxCommand: 'git rebase main',
        expectedOutput: 'Successfully rebased and updated refs/heads/feat/rate-limiter.',
        diagramState: 'linear-rebase',
      },
      {
        id: 'git-4',
        title: 'Publishing Upstream Branches',
        description: 'Push the local branch to origin and bind upstream tracking in one step.',
        commandRef: 'git-push',
        sandboxCommand: 'git push -u origin feat/rate-limiter',
        expectedOutput:
          "To github.com:org/repo.git\n * [new branch]      feat/rate-limiter -> feat/rate-limiter\nbranch 'feat/rate-limiter' set up to track 'origin/feat/rate-limiter'.",
        diagramState: 'push-remote',
      },
    ],
  },
  'docker-foundations': {
    slug: 'docker-foundations',
    category: 'Docker',
    difficulty: 'Beginner',
    title: 'Docker & Container Foundations',
    description:
      'Learn core containerization principles, image building, and container runtime inspection.',
    diagramType: 'docker-runtime',
    steps: [
      {
        id: 'docker-1',
        title: 'Building Layered Container Images',
        description:
          'Compile a Dockerfile into an immutable, layered OCI image tagged for local runtime.',
        commandRef: 'docker-build',
        sandboxCommand: 'docker build -t web-api:v1 .',
        expectedOutput:
          '[+] Building 4.2s (8/8) FINISHED\n => [internal] load build definition from Dockerfile\n => => naming to docker.io/library/web-api:v1',
        diagramState: 'build-layers',
      },
      {
        id: 'docker-2',
        title: 'Running Containers',
        description:
          'Execute isolated applications in ephemeral containers with host-to-container port mapping.',
        commandRef: 'docker-run',
        sandboxCommand: 'docker run -d --name api -p 8080:80 web-api:v1',
        expectedOutput: '9f84b2c1d0e7a6543210fedcba9876543210fedcba9876543210fedcba987654',
        diagramState: 'run-port-bridge',
      },
      {
        id: 'docker-3',
        title: 'Interactive Container Shell Access',
        description:
          'Attach an interactive shell inside a running container namespace to inspect live state.',
        commandRef: 'docker-exec',
        sandboxCommand: 'docker exec -it api sh',
        expectedOutput:
          '/app # whoami && ps aux\nroot\nPID   USER     TIME  COMMAND\n    1 root      0:00 node server.js',
        diagramState: 'exec-tty',
      },
      {
        id: 'docker-4',
        title: 'Streaming Container Logs',
        description:
          "Tail live stdout and stderr streams emitted by the container's entrypoint process.",
        commandRef: 'docker-logs',
        sandboxCommand: 'docker logs --tail 20 api',
        expectedOutput:
          '[2026-11-27T10:51:02Z] INFO  Server listening on 0.0.0.0:80\n[2026-11-27T10:51:09Z] INFO  GET /health 200 1.4ms',
        diagramState: 'stream-logs',
      },
    ],
  },
  'networking-essentials': {
    slug: 'networking-essentials',
    category: 'Networking',
    difficulty: 'Intermediate',
    title: 'Linux Networking & SSH Security',
    description:
      'Diagnose network connections, socket bindings, remote server access, and DNS queries.',
    diagramType: 'network-ssh-tunnel',
    steps: [
      {
        id: 'net-1',
        title: 'Auditing Listening Sockets',
        description:
          'Inspect active TCP/UDP listening ports and map each bound port to its owning process.',
        commandRef: 'ss',
        sandboxCommand: 'ss -tulnp',
        expectedOutput:
          'Netid State  Local Address:Port  Process\ntcp   LISTEN 0.0.0.0:22          users:(("sshd",pid=812,fd=3))\ntcp   LISTEN 127.0.0.1:5432      users:(("postgres",pid=1044,fd=5))',
        diagramState: 'scan-ports',
      },
      {
        id: 'net-2',
        title: 'Key-Based SSH Authentication',
        description: 'Establish an encrypted shell session using an Ed25519 private key.',
        commandRef: 'ssh',
        sandboxCommand: 'ssh -i ~/.ssh/id_ed25519 deploy@10.0.1.12',
        expectedOutput:
          'Authenticated to 10.0.1.12 ([10.0.1.12]:22) using "publickey".\ndeploy@prod-bastion:~$',
        diagramState: 'ssh-handshake',
      },
      {
        id: 'net-3',
        title: 'Local Port Forwarding Tunnel',
        description:
          'Forward a local workstation port securely through a bastion host to an internal database.',
        commandRef: 'ssh',
        sandboxCommand: 'ssh -fNL 5432:10.0.2.40:5432 deploy@10.0.1.12',
        expectedOutput: 'SSH tunnel established: localhost:5432 -> bastion -> 10.0.2.40:5432',
        diagramState: 'port-forward',
      },
      {
        id: 'net-4',
        title: 'DNS Record Resolution',
        description: 'Query authoritative DNS A records directly to verify domain routing.',
        commandRef: 'dig',
        sandboxCommand: 'dig +short api.commandatlas.dev A',
        expectedOutput: '104.21.48.192\n172.67.180.44',
        diagramState: 'dns-resolve',
      },
    ],
  },
  'kubernetes-operations': {
    slug: 'kubernetes-operations',
    category: 'Kubernetes',
    difficulty: 'Intermediate',
    title: 'Kubernetes & Cluster Operations',
    description:
      'Deploy, scale, inspect, and roll back containerized workloads across Kubernetes cluster nodes.',
    diagramType: 'k8s-cluster-mesh',
    steps: [
      {
        id: 'k8s-1',
        title: 'Inspecting Pod Scheduling',
        description:
          'View running pods, assigned worker nodes, and internal cluster IPs in production.',
        commandRef: 'kubectl-get',
        sandboxCommand: 'kubectl get pods -n prod -o wide',
        expectedOutput:
          'NAME                   READY   STATUS    RESTARTS   AGE   IP           NODE\napi-6d8f9b7c4-k9x2p    1/1     Running   0          4h    10.244.1.8   worker-01',
        diagramState: 'pods-scheduled',
      },
      {
        id: 'k8s-2',
        title: 'Horizontal Replica Scaling',
        description:
          'Scale deployment replicas to distribute traffic across multiple worker nodes.',
        commandRef: 'kubectl-scale',
        sandboxCommand: 'kubectl scale deployment/api -n prod --replicas=3',
        expectedOutput: 'deployment.apps/api scaled (3/3 pods ready)',
        diagramState: 'scale-replicas',
      },
      {
        id: 'k8s-3',
        title: 'Aggregating Multi-Pod Logs',
        description: 'Stream recent logs across all pods matching an application label selector.',
        commandRef: 'kubectl-logs',
        sandboxCommand: 'kubectl logs -n prod -l app=api --tail=15',
        expectedOutput:
          '[api-6d8f9b7c4-k9x2p] Ready on :8080\n[api-6d8f9b7c4-m4n1q] Ready on :8080\n[api-6d8f9b7c4-z7v3w] Ready on :8080',
        diagramState: 'aggregate-logs',
      },
      {
        id: 'k8s-4',
        title: 'Zero-Downtime Rollback',
        description:
          'Revert a faulty deployment rollout immediately to the previous healthy ReplicaSet.',
        commandRef: 'kubectl-rollout',
        sandboxCommand: 'kubectl rollout undo deployment/api -n prod',
        expectedOutput: 'deployment.apps/api rolled back',
        diagramState: 'rollout-undo',
      },
    ],
  },
  'shell-scripting-automation': {
    slug: 'shell-scripting-automation',
    category: 'Shell Scripting',
    difficulty: 'Intermediate',
    title: 'Shell Scripting & Task Automation',
    description:
      'Build fail-safe POSIX/Bash pipelines, parallel batch workers, and scheduled cron jobs.',
    diagramType: 'shell-pipeline-gate',
    steps: [
      {
        id: 'sh-1',
        title: 'Strict Error-Handling Guards',
        description:
          'Enable strict mode so unset variables or mid-pipeline failures abort execution immediately.',
        commandRef: 'set',
        sandboxCommand: 'set -euo pipefail',
        expectedOutput: 'Shell options active: errexit (e), nounset (u), pipefail',
        diagramState: 'strict-guards',
      },
      {
        id: 'sh-2',
        title: 'Parallel Batch Processing with xargs',
        description:
          'Pipe matched log archives across 4 concurrent worker processes for fast compression.',
        commandRef: 'xargs',
        sandboxCommand: 'find ./logs -name "*.log" | xargs -P 4 gzip',
        expectedOutput: 'Compressed 12 files across 4 parallel workers in 0.48s',
        diagramState: 'parallel-workers',
      },
      {
        id: 'sh-3',
        title: 'Exit-Code Conditional Chaining',
        description:
          'Branch execution deterministically based on command exit status (0 vs non-zero).',
        commandRef: 'test',
        sandboxCommand: './verify-backup.sh && echo "BACKUP_OK" || echo "BACKUP_FAILED"',
        expectedOutput: 'Checksum verified (sha256 OK)\nBACKUP_OK',
        diagramState: 'exit-gate-pass',
      },
      {
        id: 'sh-4',
        title: 'Inspecting Scheduled Cron Triggers',
        description:
          "List recurring maintenance schedules configured in the current user's crontab.",
        commandRef: 'crontab',
        sandboxCommand: 'crontab -l',
        expectedOutput:
          '0 2 * * * /opt/scripts/backup.sh >> /var/log/backup.log 2>&1\n*/15 * * * * /opt/scripts/healthcheck.sh',
        diagramState: 'cron-timeline',
      },
    ],
  },
  'log-forensics-text-processing': {
    slug: 'log-forensics-text-processing',
    category: 'Text Processing',
    difficulty: 'Beginner',
    title: 'Log Forensics & Text Processing',
    description:
      'Filter gigabytes of production logs and structured JSON streams using Unix text pipelines.',
    diagramType: 'log-filter-funnel',
    steps: [
      {
        id: 'txt-1',
        title: 'Regex Error Filtering',
        description:
          'Extract HTTP 5xx gateway and upstream failures from raw access logs using extended regex.',
        commandRef: 'grep',
        sandboxCommand: 'grep -E " 50[024] " /var/log/nginx/access.log',
        expectedOutput:
          '203.0.113.42 - - [27/Nov/2026:10:14:02] "POST /api/checkout" 502 532\n198.51.100.19 - - [27/Nov/2026:10:14:05] "POST /api/checkout" 504 128',
        diagramState: 'grep-filter',
      },
      {
        id: 'txt-2',
        title: 'Column Extraction with awk',
        description:
          'Isolate client IP addresses and request paths from whitespace-delimited log lines.',
        commandRef: 'awk',
        sandboxCommand: "awk '{print $1, $7}' access.log | head -n 3",
        expectedOutput:
          '203.0.113.42 /api/checkout\n198.51.100.19 /api/checkout\n203.0.113.42 /api/checkout',
        diagramState: 'awk-columns',
      },
      {
        id: 'txt-3',
        title: 'Frequency Ranking Pipeline',
        description: 'Sort, deduplicate, and rank the top offending client IPs by request count.',
        commandRef: 'uniq',
        sandboxCommand: "awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -n 3",
        expectedOutput: '   142 203.0.113.42\n    38 198.51.100.19\n     9 192.0.2.88',
        diagramState: 'rank-histogram',
      },
      {
        id: 'txt-4',
        title: 'Querying Structured JSON Logs',
        description:
          'Filter structured JSON event streams for requests exceeding a 500ms latency threshold.',
        commandRef: 'jq',
        sandboxCommand: "jq -c 'select(.latency_ms > 500) | {route, latency_ms}' events.json",
        expectedOutput:
          '{"route":"/api/search","latency_ms":842}\n{"route":"/api/report","latency_ms":1290}',
        diagramState: 'jq-tree-filter',
      },
    ],
  },
  'system-processes-performance': {
    slug: 'system-processes-performance',
    category: 'Processes',
    difficulty: 'Advanced',
    title: 'System Processes, Storage & Performance',
    description:
      'Trace memory leaks, open network sockets, disk saturation, and POSIX process signals.',
    diagramType: 'kernel-process-ring',
    steps: [
      {
        id: 'proc-1',
        title: 'Ranking Top Memory Consumers',
        description:
          'Sort active kernel processes by resident memory percentage to pinpoint leaks.',
        commandRef: 'ps',
        sandboxCommand: 'ps aux --sort=-%mem | head -n 4',
        expectedOutput:
          'USER       PID %CPU %MEM    VSZ   RSS COMMAND\npostgres  1044  3.2 28.4 942180 462100 postgres: writer process\nnode      2319 12.1 19.8 812400 321840 node dist/worker.js',
        diagramState: 'mem-rank',
      },
      {
        id: 'proc-2',
        title: 'Tracing Port-Holding Processes',
        description:
          'Identify the exact process ID and file descriptor bound to a conflicting TCP port.',
        commandRef: 'lsof',
        sandboxCommand: 'lsof -i :4400',
        expectedOutput:
          'COMMAND   PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\nnode     2319 deploy   21u  IPv6  48291      0t0  TCP *:4400 (LISTEN)',
        diagramState: 'trace-fd',
      },
      {
        id: 'proc-3',
        title: 'Auditing Filesystem & Directory Usage',
        description:
          'Inspect mounted filesystem capacity alongside top-level directory disk consumption.',
        commandRef: 'df',
        sandboxCommand: 'df -hT / && du -sh /var/log',
        expectedOutput:
          'Filesystem     Type  Size  Used Avail Use% Mounted on\n/dev/nvme0n1p1 ext4   80G   54G   26G  68% /\n1.8G\t/var/log',
        diagramState: 'disk-bars',
      },
      {
        id: 'proc-4',
        title: 'Graceful Termination vs SIGKILL',
        description:
          'Send SIGTERM (15) to allow clean socket teardown before resorting to SIGKILL (9).',
        commandRef: 'kill',
        sandboxCommand: 'kill -15 2319',
        expectedOutput: 'Sent SIGTERM (15) to PID 2319 — process exited cleanly (code 0).',
        diagramState: 'sigterm-graceful',
      },
    ],
  },
};

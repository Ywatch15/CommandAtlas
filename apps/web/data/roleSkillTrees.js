export const ROLE_SKILL_TREES = [
  {
    id: 'sde-backend',
    role: 'Backend / Platform SDE',
    summary:
      'Source control recovery, container port triage, API debugging, and Linux runtime hygiene.',
    tiers: [
      {
        tier: 1,
        title: 'Foundations & Triage',
        nodes: [
          {
            id: 'git-history-dag',
            title: 'Git DAG & Reconcile',
            kind: 'sandbox',
            href: '/sandboxes/git-graph',
            errorHref: '/errors/err-git-divergent-branches',
            labId: 'lab-git-divergent-pull',
            prereqs: [],
          },
          {
            id: 'stream-pipelines',
            title: 'Pipe & Log Triage',
            kind: 'sandbox',
            href: '/sandboxes/pipe-workbench',
            errorHref: '/errors/err-net-connection-refused',
            labId: 'lab-net-check-port-8080',
            prereqs: [],
          },
        ],
      },
      {
        tier: 2,
        title: 'Containers & Access',
        nodes: [
          {
            id: 'docker-runtime',
            title: 'Docker Bind & Logs',
            kind: 'error',
            href: '/errors/err-docker-port-already-allocated',
            errorHref: '/errors/err-docker-port-already-allocated',
            labId: 'lab-docker-port-conflict',
            prereqs: ['git-history-dag', 'stream-pipelines'],
          },
          {
            id: 'linux-perms',
            title: 'Modes, ACLs & Flags',
            kind: 'sandbox',
            href: '/sandboxes/chmod-cron',
            errorHref: '/errors/err-perm-operation-not-permitted',
            labId: 'lab-perm-unlock-immutable',
            prereqs: ['stream-pipelines'],
          },
        ],
      },
      {
        tier: 3,
        title: 'Production Incidents',
        nodes: [
          {
            id: 'k8s-oom',
            title: 'K8s OOMKilled Forensics',
            kind: 'error',
            href: '/errors/err-k8s-oomkilled',
            errorHref: '/errors/err-k8s-oomkilled',
            labId: 'lab-k8s-oomkilled-inspect',
            prereqs: ['docker-runtime'],
          },
          {
            id: 'ssh-access',
            title: 'SSH Keys & Tunnels',
            kind: 'sandbox',
            href: '/sandboxes/ssh-tunnel',
            errorHref: '/errors/err-ssh-unprotected-private-key-file',
            labId: 'lab-ssh-fix-key-perms',
            prereqs: ['linux-perms'],
          },
        ],
      },
    ],
  },
  {
    id: 'devops-sre',
    role: 'DevOps / SRE Track',
    summary: 'Host mounts, encrypted tunnels, scheduled automation, and cluster crash recovery.',
    tiers: [
      {
        tier: 1,
        title: 'Host & Scheduling',
        nodes: [
          {
            id: 'cron-chmod',
            title: 'Cron & Mode Matrix',
            kind: 'sandbox',
            href: '/sandboxes/chmod-cron',
            errorHref: '/errors/err-fs-target-is-busy',
            labId: 'lab-fs-umount-busy',
            prereqs: [],
          },
          {
            id: 'shebang-hygiene',
            title: 'Shell Interpreter Fixes',
            kind: 'error',
            href: '/errors/err-bash-bad-interpreter',
            errorHref: '/errors/err-bash-bad-interpreter',
            labId: 'lab-bash-crlf-shebang',
            prereqs: [],
          },
        ],
      },
      {
        tier: 2,
        title: 'Network & Bastions',
        nodes: [
          {
            id: 'tunnel-ops',
            title: 'SSH -L / -R / -D Tunnels',
            kind: 'sandbox',
            href: '/sandboxes/ssh-tunnel',
            errorHref: '/errors/err-ssh-unprotected-private-key-file',
            labId: 'lab-ssh-fix-key-perms',
            prereqs: ['cron-chmod', 'shebang-hygiene'],
          },
          {
            id: 'socket-triage',
            title: 'Socket & Refusal Checks',
            kind: 'sandbox',
            href: '/sandboxes/pipe-workbench',
            errorHref: '/errors/err-net-connection-refused',
            labId: 'lab-net-check-port-8080',
            prereqs: ['shebang-hygiene'],
          },
        ],
      },
      {
        tier: 3,
        title: 'Workload Resilience',
        nodes: [
          {
            id: 'cluster-recovery',
            title: 'Pod Crash & Memory Limits',
            kind: 'error',
            href: '/errors/err-k8s-oomkilled',
            errorHref: '/errors/err-k8s-oomkilled',
            labId: 'lab-k8s-oomkilled-inspect',
            prereqs: ['tunnel-ops', 'socket-triage'],
          },
        ],
      },
    ],
  },
];

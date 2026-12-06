export const searchAndCopyLogs = {
  engine: 'pipeline-strip',
  slug: 'search-and-copy-logs',
  title: 'Search and Extract Server Log Files',
  subtitle:
    'Isolate matching production logs once, stage copies safely, and confirm the time window.',
  category: 'text-processing',
  stages: [
    {
      id: 'grep-filenames',
      stageNumber: 1,
      label: 'grep -rli',
      sublabel: 'Matching filenames',
      risk: 'safe',
      command: 'grep -rli "error" /var/log/myapp/',
      inputSample:
        '/var/log/myapp/auth.log (0 errors)\n/var/log/myapp/api.log (142 errors)\n/var/log/myapp/worker.log (19 errors)\n/var/log/myapp/metrics.log (0 errors)',
      outputSample: '/var/log/myapp/api.log\n/var/log/myapp/worker.log',
      output: '/var/log/myapp/api.log\n/var/log/myapp/worker.log',
      explanation:
        'Searches recursively (`-r`) and case-insensitively (`-i`), stopping each file scan on the very first match (`-l`) to keep disk I/O low on production hosts.',
      whatToLookFor:
        'Only filenames containing at least one error appear—clean multi-gigabyte logs like `metrics.log` are skipped before copying.',
    },
    {
      id: 'cp-stage',
      stageNumber: 2,
      label: 'cp to staging',
      sublabel: 'Copy off live path',
      risk: 'caution',
      command:
        'mkdir -p /tmp/incident-staging && grep -rliZ "error" /var/log/myapp/ | xargs -0 -r cp -p -t /tmp/incident-staging/',
      inputSample: '/var/log/myapp/api.log\n/var/log/myapp/worker.log',
      outputSample:
        '/tmp/incident-staging/api.log (timestamps preserved)\n/tmp/incident-staging/worker.log (timestamps preserved)',
      output:
        'ls -lh /tmp/incident-staging/\n-rw-r----- 1 app adm 18M Dec  6 22:41 api.log\n-rw-r----- 1 app adm 4.2M Dec  6 22:41 worker.log',
      explanation:
        'Copies (`cp -p`, never `mv`) only matching logs into `/tmp/incident-staging/` with original modification timestamps intact so live production file descriptors stay untouched.',
      whatToLookFor:
        'Check `df -h /tmp` first if logs are multi-gigabyte so staging copies do not fill `/tmp` or `/` during an active outage.',
    },
    {
      id: 'tail-window',
      stageNumber: 3,
      label: 'tail -n 50',
      sublabel: 'Confirm time window',
      risk: 'safe',
      command: 'tail -n 50 /tmp/incident-staging/*.log',
      inputSample: '/tmp/incident-staging/api.log & worker.log',
      outputSample:
        '==> /tmp/incident-staging/api.log <==\n2026-12-06T22:41:09Z ERROR upstream timeout 504 path=/api/checkout\n==> /tmp/incident-staging/worker.log <==\n2026-12-06T22:41:11Z ERROR redis connection reset by peer',
      output:
        '==> /tmp/incident-staging/api.log <==\n2026-12-06T22:41:09Z ERROR upstream timeout 504 path=/api/checkout\n==> /tmp/incident-staging/worker.log <==\n2026-12-06T22:41:11Z ERROR redis connection reset by peer',
      explanation:
        'Confirms the staged copies are non-empty and that the timestamps actually match the current incident window before running heavy offline analysis.',
      whatToLookFor:
        'Verify timestamps match the incident window (minutes ago, not weeks ago)—an old rotated file can match `grep -i error` without being relevant.',
    },
  ],
};

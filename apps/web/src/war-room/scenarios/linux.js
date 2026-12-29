import { buildIncidentScenario } from './factory.js';

export const LINUX_SCENARIOS = [
  buildIncidentScenario({
    id: 'worker-process-storm',
    number: 17,
    title: 'Runaway Parent-Child Worker Storm',
    tagline: 'Forked PDF workers hit 100% CPU and respawn immediately when killed individually.',
    severity: 'SEV-1',
    difficulty: 'Standard',
    host: 'worker-07',
    tags: ['pstree', 'pkill', 'kill', 'uptime'],
    supports: ['pstree', 'ps', 'pkill', 'kill', 'uptime', 'top'],
    intro: [
      '!!🚨 PAGE  SEV-1  worker-07 load average 42.8 (4 cores)',
      'Killing a single child PID only causes parent 3100 to fork a replacement.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Check load with `uptime` or `ps aux`.',
      isolate: 'Inspect the process tree with `pstree -p` to find the parent PGID 3100.',
      fix: 'Terminate the entire process group with `kill -TERM -3100` (or `pkill -P 3100`).',
      verify: 'Confirm load/processes normalized with `uptime`.',
    },
    hints: [
      'Run `uptime` to confirm runaway load.',
      'Run `pstree -p` to locate the parent PID spawning workers.',
      'Run `kill -TERM -3100` (or `pkill -f pdf-storm`) and verify with `uptime`.',
    ],
    links: {
      errors: [{ slug: 'err-k8s-oomkilled', label: 'Process OOM / runaway worker' }],
      commands: [
        { slug: 'pstree', label: 'pstree' },
        { slug: 'kill', label: 'kill' },
        { slug: 'pkill', label: 'pkill' },
      ],
    },
    palette: {
      commands: ['uptime', 'pstree -p', 'kill -TERM -3100', 'ps aux'],
    },
    postmortem: {
      rootCause:
        'Parent supervisor PID 3100 respawned crashed PDF workers in a tight loop without backoff.',
      fix: 'Signaled the entire process group (-3100) cleanly so parent and children exited together.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['uptime', 'ps aux', 'top'],
        out: 'load average: 42.80, 31.14, 14.90 — 16 runnable pdf-storm workers at 99% CPU',
        afterFixOut: 'load average: 0.42, 1.18, 2.05 — system healthy',
      },
      {
        stage: 'isolate',
        match: ['pstree'],
        out: 'systemd(1)───pdf-storm(3100)─┬─worker(3101)\n                             ├─worker(3102)\n                             └─worker(3103) ... (x16)',
        afterFixOut: 'systemd(1)───sshd(701)',
      },
      {
        stage: 'fix',
        match: ['kill -term -3100', 'kill -9 -3100', 'kill -- -3100', 'pkill'],
        out: 'Sent SIGTERM to process group 3100 — all 17 processes exited.',
      },
      {
        stage: 'verify',
        match: ['uptime', 'ps aux'],
        beforeFixOut: 'load average: 42.80 — worker storm still active',
        afterFixOut: 'load average: 0.42 — CPU idle 94%',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'readonly-ext4-volume',
    number: 18,
    title: 'Read-Only Remounted Data Volume',
    tagline: 'Uploads fail because the kernel forced /mnt/data into ro mode after I/O errors.',
    severity: 'SEV-1',
    difficulty: 'Senior',
    host: 'storage-02',
    tags: ['mount', 'dmesg', 'umount', 'fsck'],
    supports: ['mount', 'dmesg', 'lsblk', 'umount', 'fsck', 'sudo', 'touch'],
    intro: [
      '!!🚨 PAGE  SEV-1  /mnt/data remounted Read-only file system',
      'Application writes fail with EROFS.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm the `ro` mount flag with `mount` or `touch /mnt/data/test`.',
      isolate: 'Inspect kernel errors with `dmesg | tail`.',
      fix: 'Unmount `/mnt/data`, run `sudo fsck -y /dev/sdb1`, and remount cleanly.',
      verify: 'Confirm write succeeds with `touch /mnt/data/ok`.',
    },
    hints: [
      'Run `mount` to inspect `/mnt/data` options.',
      'Run `dmesg` to confirm the ext4 remount-ro protection event.',
      'Run `sudo umount /mnt/data && sudo fsck -y /dev/sdb1 && sudo mount /dev/sdb1 /mnt/data`.',
    ],
    links: {
      errors: [{ slug: 'err-fs-read-only-file-system', label: 'Read-only file system' }],
      commands: [
        { slug: 'mount', label: 'mount' },
        { slug: 'umount', label: 'umount' },
        { slug: 'fsck', label: 'fsck' },
      ],
    },
    palette: {
      commands: [
        'mount',
        'dmesg',
        'sudo umount /mnt/data',
        'sudo fsck -y /dev/sdb1',
        'sudo mount /dev/sdb1 /mnt/data',
        'touch /mnt/data/ok',
      ],
    },
    postmortem: {
      rootCause: 'Transient metadata inconsistency triggered ext4 `errors=remount-ro` protection.',
      fix: 'Unmounted `/mnt/data`, repaired metadata offline with `fsck -y /dev/sdb1`, and remounted rw.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['mount', 'touch /mnt/data'],
        out: '/dev/sdb1 on /mnt/data type ext4 (ro,relatime,errors=remount-ro)',
        afterFixOut: '/dev/sdb1 on /mnt/data type ext4 (rw,relatime,errors=remount-ro)',
      },
      {
        stage: 'isolate',
        match: ['dmesg', 'lsblk'],
        out: 'EXT4-fs (sdb1): Remounting filesystem read-only after journal checksum mismatch',
        afterFixOut: 'EXT4-fs (sdb1): mounted filesystem with ordered data mode. Quota mode: none.',
      },
      {
        stage: 'fix',
        match: ['fsck', 'mount -o remount,rw'],
        out: '/dev/sdb1: clean, 14820/655360 files, 184210/2621440 blocks — remounted rw.',
      },
      {
        stage: 'verify',
        match: ['touch /mnt/data/ok', 'mount'],
        beforeFixOut: "touch: cannot touch '/mnt/data/ok': Read-only file system",
        afterFixOut: 'Write succeeded on /mnt/data (rw verified).',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'busy-mount-umount',
    number: 19,
    title: 'Target Is Busy Blocking Maintenance Umount',
    tagline:
      'Cannot detach /mnt/archive before disk snapshot because a process holds an open file.',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'archive-01',
    tags: ['umount', 'lsof', 'fuser', 'kill'],
    supports: ['umount', 'lsof', 'fuser', 'kill', 'sudo'],
    intro: [
      '!!🚨 PAGE  SEV-2  umount /mnt/archive failed: target is busy',
      'Disk snapshot window is closing in 10 minutes.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Reproduce the error with `sudo umount /mnt/archive`.',
      isolate: 'Find the holder PID using `lsof +f -- /mnt/archive` (or `fuser -vm /mnt/archive`).',
      fix: 'Stop PID 4822 cleanly (`kill 4822`).',
      verify: 'Run `sudo umount /mnt/archive` cleanly.',
    },
    hints: [
      'Run `sudo umount /mnt/archive`.',
      'Run `lsof +f -- /mnt/archive` or `fuser -vm /mnt/archive`.',
      'Run `kill 4822` and then `sudo umount /mnt/archive`.',
    ],
    links: {
      errors: [{ slug: 'err-fs-target-is-busy', label: 'umount: target is busy' }],
      commands: [
        { slug: 'umount', label: 'umount' },
        { slug: 'lsof', label: 'lsof' },
        { slug: 'fuser', label: 'fuser' },
      ],
    },
    palette: {
      commands: [
        'sudo umount /mnt/archive',
        'lsof +f -- /mnt/archive',
        'kill 4822',
        'fuser -vm /mnt/archive',
      ],
    },
    postmortem: {
      rootCause:
        'A forgotten `tail -f /mnt/archive/app.log` session (PID 4822) kept an open file descriptor.',
      fix: 'Located PID 4822 with `lsof`, stopped it gracefully, and unmounted `/mnt/archive`.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['umount /mnt/archive'],
        fail: true,
        out: 'umount: /mnt/archive: target is busy.',
        afterFixOut: '/mnt/archive unmounted cleanly.',
      },
      {
        stage: 'isolate',
        match: ['lsof', 'fuser'],
        out: 'COMMAND  PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\ntail    4822  sre    3r   REG   8,17  4829100   12 /mnt/archive/app.log',
        afterFixOut: 'No open file handles on /mnt/archive.',
      },
      {
        stage: 'fix',
        match: ['kill 4822', 'kill -9 4822', 'fuser -k'],
        out: 'Terminated PID 4822 (tail).',
      },
      {
        stage: 'verify',
        match: ['umount /mnt/archive'],
        beforeFixOut: 'umount: /mnt/archive: target is busy.',
        afterFixOut: '/mnt/archive unmounted cleanly — ready for snapshot.',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'symlink-loop-nginx',
    number: 20,
    title: 'Broken Symlink Loop Crashing Nginx',
    tagline: 'Nginx returns 500 due to ELOOP (too many levels of symbolic links).',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'static-01',
    tags: ['ls', 'ln', 'rm', 'curl'],
    supports: ['ls', 'rm', 'ln', 'curl', 'sudo', 'cat'],
    intro: [
      '!!🚨 PAGE  SEV-2  /srv/www/current returning ELOOP on static-01',
      'Bad atomic release swap created a self-referential symlink.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm ELOOP error with `ls /srv/www/current/` or `curl -i localhost/`.',
      isolate: 'Inspect link target with `ls -l /srv/www/current`.',
      fix: 'Remove the loop and point `current` at `/srv/www/releases/v2.4`.',
      verify: 'Confirm `curl -i localhost/` returns HTTP 200.',
    },
    hints: [
      'Run `ls -la /srv/www/`.',
      'Notice `/srv/www/current -> /srv/www/current` (self-loop!).',
      'Run `sudo ln -sfn /srv/www/releases/v2.4 /srv/www/current` then check `curl -i localhost/`.',
    ],
    links: {
      errors: [
        {
          slug: 'err-fs-too-many-levels-of-symbolic-links',
          label: 'Too many levels of symbolic links',
        },
      ],
      commands: [
        { slug: 'ls', label: 'ls' },
        { slug: 'rm', label: 'rm' },
        { slug: 'curl', label: 'curl' },
      ],
    },
    palette: {
      commands: [
        'curl -i localhost/',
        'ls -la /srv/www/',
        'sudo ln -sfn /srv/www/releases/v2.4 /srv/www/current',
      ],
    },
    postmortem: {
      rootCause:
        'Release script ran `ln -s` into an existing directory symlink, creating `/srv/www/current -> /srv/www/current`.',
      fix: 'Replaced atomically with `ln -sfn /srv/www/releases/v2.4 /srv/www/current`.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['curl -i localhost', 'curl localhost'],
        fail: true,
        out: 'HTTP/1.1 500 Internal Server Error — open() "/srv/www/current/index.html" failed (40: Too many levels of symbolic links)',
        afterFixOut: 'HTTP/1.1 200 OK — serving release v2.4',
      },
      {
        stage: 'isolate',
        match: ['ls -la /srv/www', 'ls -l /srv/www'],
        out: 'lrwxrwxrwx 1 root root 16 Mar 14 09:50 current -> /srv/www/current\ndrwxr-xr-x 2 root root 4096 Mar 14 09:40 releases/v2.4',
        afterFixOut: 'lrwxrwxrwx 1 root root 22 Mar 14 10:02 current -> /srv/www/releases/v2.4',
      },
      {
        stage: 'fix',
        match: ['ln -sfn', 'ln -sf'],
        out: 'Updated /srv/www/current -> /srv/www/releases/v2.4',
      },
      {
        stage: 'verify',
        match: ['curl -i localhost', 'curl localhost'],
        beforeFixOut: 'HTTP/1.1 500 Too many levels of symbolic links',
        afterFixOut: 'HTTP/1.1 200 OK',
      },
    ],
  }),
];

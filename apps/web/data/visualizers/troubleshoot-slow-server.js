export const troubleshootSlowServer = {
  engine: 'decision-tree',
  slug: 'troubleshoot-slow-server',
  title: 'Troubleshoot a Slow Server',
  subtitle: 'Isolate CPU saturation, memory thrashing, disk I/O wait, or full disks in order.',
  category: 'processes',
  nodes: [
    {
      id: 'uptime-baseline',
      level: 0,
      label: 'Check Load Averages',
      sublabel: 'uptime && nproc',
      risk: 'safe',
      command: 'uptime && nproc',
      output: ' 22:14:05 up 41 days,  3:12,  1 user,  load average: 8.42, 5.18, 2.04\n4',
      explanation:
        'Compare the 1-minute load average against your CPU core count (nproc) and the 15-minute trend to confirm active, worsening system pressure.',
      whatToLookFor:
        'Load (8.42) > 2x CPU cores (4) with 1m > 5m > 15m confirms active pressure that is getting worse—remember Linux load counts both runnable CPU tasks and uninterruptible disk-wait tasks.',
    },
    {
      id: 'top-cpu-split',
      level: 1,
      parentId: 'uptime-baseline',
      branchCondition: 'High us / sy CPU',
      label: 'Inspect CPU Breakdown',
      sublabel: 'top -b -n 1',
      risk: 'safe',
      command: 'top -b -n 1 -o %CPU | head -n 15',
      output:
        '%Cpu(s): 89.4 us,  4.2 sy,  0.0 ni,  5.1 id,  1.3 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :  15872.0 total,   2410.2 free,   8120.4 used,   5341.4 buff/cache\n\n  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n18422 app       20   0 1842100 412040  38120 R 382.0   2.6  14:22.18 node\n 1104 postgres  20   0  912400 184200  91200 S   4.2   1.1   8:11.04 postgres',
      explanation:
        'High user CPU (us) with a single dominant PID confirms compute saturation rather than disk or memory bottlenecks.',
      whatToLookFor:
        'High us = application code burning CPU; high sy = kernel/syscall overhead; high wa = CPU idle waiting on disk; high st = noisy neighbor CPU steal on a cloud VM.',
    },
    {
      id: 'free-vmstat',
      level: 1,
      parentId: 'uptime-baseline',
      branchCondition: 'Low Available RAM',
      label: 'Check Swap Thrashing',
      sublabel: 'free -h && vmstat 2 4',
      risk: 'safe',
      command: 'free -h && vmstat 2 4',
      output:
        '               total        used        free      shared  buff/cache   available\nMem:            15Gi        14Gi       180Mi       412Mi       1.1Gi       310Mi\nSwap:          4.0Gi       3.8Gi       200Mi\nprocs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st\n 3  4 3981200 184200  12400 982100 4120 6840  8120 11400 4210 9812 18  9 32 41  0\n 4  5 3994100 179100  12100 978400 5280 7110  9040 12100 4580 10420 15  8 29 48  0',
      explanation:
        'Ignore row 1 of vmstat (cumulative boot average). Focus on the available column in free and live si/so swap rates in vmstat.',
      whatToLookFor:
        'available RAM near 0 combined with continuous non-zero si (swap-in) and so (swap-out) proves active memory thrashing is stalling every process.',
    },
    {
      id: 'iostat-disk',
      level: 1,
      parentId: 'uptime-baseline',
      branchCondition: 'High %wa I/O Wait',
      label: 'Measure Disk Latency',
      sublabel: 'iostat -xz 2 3',
      risk: 'safe',
      command: 'iostat -xz 2 3',
      output:
        'Device            r/s     rkB/s   r_await    w/s     wkB/s   w_await  aqu-sz  %util\nnvme0n1         42.00   1680.00     14.20 980.00  48200.00    186.40   24.10  99.80\nvda              1.00     16.00      0.40   4.50     88.00      0.85    0.01   0.30',
      explanation:
        'Measures per-disk throughput, queue depth, and actual read/write latency in milliseconds (skip the first sample block).',
      whatToLookFor:
        'r_await or w_await jumping into tens/hundreds of ms alongside high aqu-sz (queue depth) and %util near 100% confirms storage saturation on that exact device.',
    },
    {
      id: 'df-full-disk',
      level: 2,
      parentId: 'iostat-disk',
      branchCondition: 'Stalled Writes / Errors',
      label: 'Rule Out 100% Disk or Inodes',
      sublabel: 'df -hT && df -ih',
      risk: 'safe',
      command: 'df -hT -x tmpfs -x devtmpfs && df -ih -x tmpfs -x devtmpfs',
      output:
        'Filesystem     Type  Size  Used Avail Use% Mounted on\n/dev/nvme0n1p1 ext4   40G   12G   26G  32% /\n/dev/nvme0n1p2 ext4   50G   50G     0 100% /var\nFilesystem     Inodes IUsed IFree IUse% Mounted on\n/dev/nvme0n1p2   3.2M  3.2M     0  100% /var',
      explanation:
        'A 100% full partition (blocks or inodes) blocks logging, lockfiles, and database writes, freezing apps even when CPU and RAM look healthy.',
      whatToLookFor:
        'Any partition showing Use% = 100% or IUse% = 100% (millions of tiny temp/session files) requires immediate cleanup before restarting daemons.',
    },
    {
      id: 'graceful-stop',
      level: 2,
      parentId: 'top-cpu-split',
      branchCondition: 'Verified Runaway PID',
      label: 'Stop Runaway Process',
      sublabel: 'ps -fp <PID> && kill <PID>',
      risk: 'caution',
      command: 'ps -fp 18422 -ww && kill 18422 && sleep 5 && ps -p 18422',
      output:
        'UID        PID  PPID  C STIME TTY          TIME CMD\napp      18422  1410 99 22:01 ?        00:14:22 node /srv/app/report-worker.js --full-export\n  PID TTY          TIME CMD',
      explanation:
        'Always verify the full command line and PPID with ps before sending SIGTERM so you do not kill a critical database or trigger a systemd respawn loop.',
      whatToLookFor:
        'An empty header-only second ps -p 18422 output confirms the process exited cleanly; escalate to kill -9 only if it remains stuck.',
    },
  ],
};

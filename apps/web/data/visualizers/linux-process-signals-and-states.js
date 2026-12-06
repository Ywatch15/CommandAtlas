export const linuxProcessSignalsAndStates = {
  engine: 'matrix-sim',
  slug: 'linux-process-signals-and-states',
  title: 'Linux Process Signals & States Reference',
  subtitle:
    'Compare graceful reload, clean shutdown, force-kill, and unkillable Z/D process states.',
  category: 'processes',
  presets: [
    {
      id: 'sig-hup',
      label: 'SIGHUP (1) · Reload',
      risk: 'safe',
      summaryMetric: 'Graceful Config Reload (Zero Downtime)',
      command: 'ps -fp 18422 && sudo kill -HUP 18422',
      output:
        'root 18422 1 0 21:00 ? 00:00:01 nginx: master process /usr/sbin/nginx\n(Master re-reads config and spawns fresh workers without dropping active connections)',
      explanation:
        'Well-behaved daemons (`nginx`, `sshd`, `haproxy`) catch `SIGHUP` to reload configs and reopen log files cleanly; interactive shells send `SIGHUP` to foreground jobs on logout.',
      whatToLookFor:
        'Verify the master PID stays unchanged while worker PIDs refresh cleanly, and check `journalctl` to confirm zero config reload errors.',
      cells: [
        { title: 'Signal Number', value: '1 (SIGHUP)', active: true },
        { title: 'Catchable?', value: 'Yes', active: true },
        { title: 'Data Loss Risk', value: 'None', active: true },
        { title: 'Best Use', value: 'Reload config', active: true },
      ],
    },
    {
      id: 'sig-term',
      label: 'SIGTERM (15) · Graceful Stop',
      risk: 'caution',
      summaryMetric: 'Default kill Signal · Clean Shutdown',
      command: 'kill 18422 && sleep 5 && ps -p 18422',
      output:
        '  PID TTY          TIME CMD\n(Empty header confirms PID 18422 flushed buffers, closed sockets, and exited cleanly)',
      explanation:
        'Always send `SIGTERM` first (plain `kill <PID>`). It gives applications and databases time to commit in-flight writes, close TCP connections, and remove PID lockfiles.',
      whatToLookFor:
        'Wait 5–10 seconds for busy databases or workers to flush; if `ps -p 18422` still lists the process and its `STAT` is not `D`, then escalate to `SIGKILL`.',
      cells: [
        { title: 'Signal Number', value: '15 (SIGTERM)', active: true },
        { title: 'Catchable?', value: 'Yes', active: true },
        { title: 'Data Loss Risk', value: 'Minimal', active: true },
        { title: 'Best Use', value: 'First-choice stop', active: true },
      ],
    },
    {
      id: 'sig-kill',
      label: 'SIGKILL (9) · Force Kill',
      risk: 'destructive',
      summaryMetric: 'Immediate Kernel Termination · Last Resort',
      command: 'kill -9 18422 && echo "Exit code observed by parent: 137 (128 + 9)"',
      output: 'Killed\nExit code observed by parent: 137 (128 + 9)',
      explanation:
        'The kernel terminates the process immediately without allowing it to run a single cleanup instruction. Reserve strictly for hung processes that ignored `SIGTERM`.',
      whatToLookFor:
        'After `kill -9`, inspect for stale `.pid` or `.lock` files and check whether a supervisor (`systemd`, Docker) immediately restarted a new PID.',
      warning:
        '`SIGKILL` bypasses shutdown handlers and can leave corrupted files, half-written transactions, or orphan child processes.',
      cells: [
        { title: 'Signal Number', value: '9 (SIGKILL)', active: true },
        { title: 'Catchable?', value: 'No (Kernel enforced)', active: false },
        { title: 'Data Loss Risk', value: 'High', active: false },
        { title: 'Best Use', value: 'Hung after SIGTERM', active: true },
      ],
    },
    {
      id: 'state-zombie',
      label: 'State Z / D · Unkillable States',
      risk: 'safe',
      summaryMetric: 'Already Dead (Z) or Kernel I/O Wait (D) · Ignores kill -9',
      command: "ps -eo pid,ppid,stat,comm | awk 'NR==1 || $3 ~ /[ZD]/'",
      output: '  PID  PPID STAT COMMAND\n19002  4821 Z    worker <defunct>\n20114     1 D    rsync',
      explanation:
        'A Zombie (`Z`) has already exited and uses zero RAM/CPU—it only waits for its parent (`PPID 4821`) to reap its exit code. A `D` process is blocked inside an uninterruptible kernel disk/NFS call.',
      whatToLookFor:
        'Never waste time running `kill -9` on `Z` or `D` PIDs: clear `Z` by signaling/restarting its `PPID` (`4821`), and resolve `D` by fixing the hung NFS mount or failing storage device.',
      cells: [
        { title: 'ps STAT = Z', value: '<defunct> (reap PPID)', active: true },
        { title: 'ps STAT = D', value: 'Blocked kernel I/O', active: true },
        { title: 'kill -9 Works?', value: 'No (ignored)', active: false },
        { title: 'Normal States', value: 'R (run) / S (sleep)', active: true },
      ],
    },
  ],
};

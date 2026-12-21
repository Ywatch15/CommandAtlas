const strace = {
  id: 'strace',
  label: 'strace',
  category: 'debug',
  dependsOn: ['sudo', 'grep', 'man'],
  summary: 'Trace the system calls and signals of a process.',
  syntax: 'strace [OPTIONS] COMMAND | -p PID',
  description:
    'Shows every request a program makes to the kernel: files opened, network connections, reads and writes. The go-to tool when a program fails silently or hangs.',
  flags: [
    { flag: '-p PID', desc: 'Attach to a running process' },
    { flag: '-f', desc: 'Follow child processes' },
    { flag: '-e trace=file', desc: 'Only trace a class of calls' },
    { flag: '-o FILE', desc: 'Write the trace to a file' },
    { flag: '-c', desc: 'Summary of time and counts' },
  ],
  examples: [
    {
      cmd: 'strace ls',
      output: 'execve("/usr/bin/ls", ["ls"], …) = 0\n…',
      note: 'Trace a command',
    },
    {
      cmd: 'strace -e trace=openat cat /etc/hostname',
      output: 'openat(AT_FDCWD, "/etc/hostname", O_RDONLY) = 3',
      note: 'See which files are opened',
    },
    { cmd: 'sudo strace -p 812 -f', output: 'epoll_wait(5, …', note: 'Attach to a live process' },
    { cmd: 'strace -c -o stats.txt ./app', output: '', note: 'Profile syscalls' },
  ],
  tip: 'strace writes to stderr – redirect with 2>&1 | grep to filter.',
};

export default strace;

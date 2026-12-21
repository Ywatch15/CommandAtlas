const dmesg = {
  id: 'dmesg',
  label: 'dmesg',
  category: 'logs',
  dependsOn: ['sudo', 'grep'],
  summary: 'Print or control the kernel ring buffer.',
  syntax: 'dmesg [OPTIONS]',
  description:
    'Shows messages from the Linux kernel: hardware detection, driver loading, USB events, disk errors and out-of-memory kills. Essential when hardware or boot behaves oddly.',
  flags: [
    { flag: '-T', desc: 'Human readable timestamps' },
    { flag: '-w', desc: 'Wait for and follow new messages' },
    { flag: '-l err,warn', desc: 'Filter by level' },
    { flag: '-H', desc: 'Human-friendly output with pager' },
  ],
  examples: [
    {
      cmd: 'sudo dmesg -T | tail',
      output: '[Mon Mar  3 14:01] usb 1-2: new high-speed USB device',
      note: 'Recent kernel events',
    },
    { cmd: 'sudo dmesg -l err,warn', output: '[ 12.4] ACPI: BIOS bug …', note: 'Only problems' },
    {
      cmd: 'sudo dmesg | grep -i "out of memory"',
      output: 'Out of memory: Killed process 4021',
      note: 'Find OOM kills',
    },
  ],
  tip: 'On many systems dmesg needs sudo (kernel.dmesg_restrict=1).',
};

export default dmesg;

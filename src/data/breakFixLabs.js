export const BREAK_FIX_LABS = [
  {
    id: 'lab-bash-crlf-shebang',
    title: 'Deploy script fails with bad interpreter (^M)',
    domain: 'bash',
    difficulty: 'beginner',
    errorSlug: 'err-bash-bad-interpreter',
    errorUrl: '/error/err-bash-bad-interpreter',
    scenario:
      'A teammate edited deploy.sh on Windows and pushed it to main. Running it on Ubuntu fails immediately because of hidden CRLF carriage returns at the end of line 1.',
    terminalOutput: `$ ./deploy.sh
bash: ./deploy.sh: /bin/bash^M: bad interpreter: No such file or directory`,
    prompt: 'Strip trailing carriage return (\\r) characters from deploy.sh in place using sed.',
    acceptedCommands: ["sed -i 's/\\r$//' deploy.sh", 'dos2unix deploy.sh'],
    validationPatterns: [
      '^sed\\s+-i\\s+[\'"]s/\\\\r\\$//[\'"]\\s+deploy\\.sh$',
      '^dos2unix\\s+deploy\\.sh$',
    ],
    tokenBank: ['sed', '-i', "'s/\\r$//'", "'s/\\n$//'", 'deploy.sh', 'chmod', '+x', 'dos2unix'],
    expectedTokens: ['sed', '-i', "'s/\\r$//'", 'deploy.sh'],
    hints: [
      'The ^M character represents a trailing carriage return (\\r) at the end of each line.',
      'Use sed -i to substitute \\r$ with nothing inside deploy.sh.',
      "Use: sed -i 's/\\r$//' deploy.sh",
    ],
    explanation:
      'Windows CRLF line endings add \\r before \\n, making the kernel look for an interpreter literally named /bin/bash\\r. Stripping \\r$ restores Unix LF line endings.',
  },
  {
    id: 'lab-net-check-port-8080',
    title: 'API returns Connection refused on port 8080',
    domain: 'networking',
    difficulty: 'beginner',
    errorSlug: 'err-net-connection-refused',
    errorUrl: '/error/err-net-connection-refused',
    scenario:
      'A frontend container cannot reach your backend API on port 8080. Before changing firewall rules, check whether any process is actually listening on TCP port 8080 on this Linux host.',
    terminalOutput: `$ curl http://127.0.0.1:8080/health
curl: (7) Failed to connect to 127.0.0.1 port 8080: Connection refused`,
    prompt: 'List listening TCP/UDP sockets and process names with numeric ports using ss.',
    acceptedCommands: ['sudo ss -tulpn', 'ss -tulpn'],
    validationPatterns: ['^(sudo\\s+)?ss\\s+-[tulpn]{4,5}(\\s+.*8080.*)?$'],
    tokenBank: ['sudo', 'ss', '-tulpn', '-a', 'curl', '8080', 'ping', 'netstat'],
    expectedTokens: ['sudo', 'ss', '-tulpn'],
    hints: [
      'ss replaces netstat on modern Linux systems for inspecting listening sockets.',
      'Combine -t (TCP), -u (UDP), -l (listening), -p (process), and -n (numeric).',
      'Use: sudo ss -tulpn',
    ],
    explanation:
      'Connection refused means the host actively replied with a TCP RST because no process is bound to that IP and port. Checking ss -tulpn immediately shows whether the app is stopped or bound only to a different interface.',
  },
  {
    id: 'lab-fs-umount-busy',
    title: 'Cannot unmount USB drive (target is busy)',
    domain: 'file-systems',
    difficulty: 'beginner',
    errorSlug: 'err-fs-target-is-busy',
    errorUrl: '/error/err-fs-target-is-busy',
    scenario:
      'You finished copying backups to /mnt/usb and want to unmount it safely, but umount reports target is busy. Identify which process still has an open file handle or working directory on the mount.',
    terminalOutput: `$ sudo umount /mnt/usb
umount: /mnt/usb: target is busy.`,
    prompt: 'List all processes currently holding open files on the /mnt/usb mount using lsof.',
    acceptedCommands: [
      'sudo lsof +f -- /mnt/usb',
      'lsof +f -- /mnt/usb',
      'sudo lsof +D /mnt/usb',
      'lsof +D /mnt/usb',
    ],
    validationPatterns: [
      '^(sudo\\s+)?lsof\\s+\\+f\\s+--\\s+/mnt/usb$',
      '^(sudo\\s+)?lsof\\s+\\+D\\s+/mnt/usb$',
    ],
    tokenBank: ['sudo', 'lsof', '+f', '--', '/mnt/usb', 'umount', '-l', 'df'],
    expectedTokens: ['sudo', 'lsof', '+f', '--', '/mnt/usb'],
    hints: [
      'Never jump straight to lazy unmount on a USB drive that might still have unwritten data.',
      'Use lsof with +f -- followed by the mount point path.',
      'Use: sudo lsof +f -- /mnt/usb',
    ],
    explanation:
      'The kernel blocks umount while any shell or process has its working directory or an open file descriptor inside the mount. Inspecting with lsof reveals the exact PID to close cleanly.',
  },
  {
    id: 'lab-perm-unlock-immutable',
    title: 'Even sudo cannot edit or delete config file',
    domain: 'permissions',
    difficulty: 'intermediate',
    errorSlug: 'err-perm-operation-not-permitted',
    errorUrl: '/error/err-perm-operation-not-permitted',
    scenario:
      'You tried updating /etc/resolv.conf with sudo, but even root got Operation not permitted. Inspecting with lsattr showed ----i---------e-------. Remove the immutable flag so you can edit it safely.',
    terminalOutput: `$ sudo rm /etc/resolv.conf
rm: cannot remove '/etc/resolv.conf': Operation not permitted
$ lsattr /etc/resolv.conf
----i---------e------- /etc/resolv.conf`,
    prompt: 'Clear the immutable attribute (i) on /etc/resolv.conf using chattr with sudo.',
    acceptedCommands: ['sudo chattr -i /etc/resolv.conf'],
    validationPatterns: ['^sudo\\s+chattr\\s+-i\\s+/etc/resolv\\.conf$'],
    tokenBank: ['sudo', 'chattr', '-i', '+i', 'chmod', '777', '/etc/resolv.conf', 'lsattr'],
    expectedTokens: ['sudo', 'chattr', '-i', '/etc/resolv.conf'],
    hints: [
      'Standard chmod cannot override the Linux immutable attribute (i).',
      'Use chattr with the minus flag to remove an attribute.',
      'Use: sudo chattr -i /etc/resolv.conf',
    ],
    explanation:
      'The immutable bit (+i) blocks edits, renames, and deletion even for root. Clearing it with sudo chattr -i restores normal write access.',
  },
  {
    id: 'lab-ssh-fix-key-perms',
    title: 'SSH rejects private key as too open',
    domain: 'ssh',
    difficulty: 'beginner',
    errorSlug: 'err-ssh-unprotected-private-key-file',
    errorUrl: '/error/err-ssh-unprotected-private-key-file',
    scenario:
      'You copied your SSH private key to a new laptop and tried connecting to production, but OpenSSH ignored the key because group and others can read it.',
    terminalOutput: `$ ssh -i ~/.ssh/id_ed25519 deploy@203.0.113.10
@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @
@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
Permissions 0644 for '/home/dev/.ssh/id_ed25519' are too open.`,
    prompt: 'Restrict ~/.ssh/id_ed25519 so only the owner can read and write it (mode 600).',
    acceptedCommands: ['chmod 600 ~/.ssh/id_ed25519', 'chmod 0600 ~/.ssh/id_ed25519'],
    validationPatterns: ['^chmod\\s+0?600\\s+~/.ssh/id_ed25519$'],
    tokenBank: [
      'chmod',
      '600',
      '644',
      '755',
      '~/.ssh/id_ed25519',
      'chown',
      'ssh-add',
      '~/.ssh/id_ed25519.pub',
    ],
    expectedTokens: ['chmod', '600', '~/.ssh/id_ed25519'],
    hints: [
      'Private keys should be readable and writable only by your own user account.',
      'In octal permissions, owner read/write with no group/other access is 600.',
      'Use: chmod 600 ~/.ssh/id_ed25519',
    ],
    explanation:
      'OpenSSH refuses to load a private key readable by group or other users. Setting mode 600 (rw-------) restricts access strictly to the file owner.',
  },
];

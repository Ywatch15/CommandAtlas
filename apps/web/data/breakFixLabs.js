export const BREAK_FIX_LABS = [
  {
    id: 'lab-git-divergent-pull',
    domain: 'git',
    difficulty: 'intermediate',
    title: 'Reconcile Divergent Branches on Pull',
    errorUrl: '/errors/err-git-divergent-branches',
    scenario:
      'Your local main branch has unpushed commits while origin/main moved ahead, causing git pull to abort.',
    terminalOutput:
      'hint: You have divergent branches and need to specify how to reconcile them.\nfatal: Need to specify how to reconcile divergent branches.',
    prompt: 'Pull and replay your local commits cleanly on top of origin/main.',
    acceptedCommands: ['git pull --rebase', 'git pull --ff-only', 'git pull --no-rebase'],
    tokenBank: ['git', 'pull', '--rebase', '--no-rebase', 'origin', 'main'],
    hints: [
      'Pass a reconciliation flag directly to git pull.',
      'Use --rebase to replay local commits on top of upstream cleanly.',
    ],
    explanation:
      'git pull --rebase avoids an unnecessary merge commit by reapplying your local commits on top of the fetched upstream tip.',
  },
  {
    id: 'lab-docker-port-conflict',
    domain: 'docker',
    difficulty: 'beginner',
    title: 'Free Host Port 8080 Before Container Start',
    errorUrl: '/errors/err-docker-port-already-allocated',
    scenario:
      'Starting the web container fails because another process is already bound to host port 8080.',
    terminalOutput:
      'docker: Error response from daemon: driver failed programming external connectivity: Bind for 0.0.0.0:8080 failed: port is already allocated.',
    prompt: 'Inspect which socket is listening on port 8080 on Linux.',
    acceptedCommands: [
      "sudo ss -tulpn 'sport = :8080'",
      'ss -tulpn | grep 8080',
      'sudo lsof -nP -iTCP:8080 -sTCP:LISTEN',
    ],
    tokenBank: ['sudo', 'ss', '-tulpn', 'lsof', '-iTCP:8080', '|', 'grep', '8080'],
    hints: [
      'Use ss -tulpn (or lsof) to find the PID bound to port 8080.',
      'Filter by :8080 so only the conflicting listener appears.',
    ],
    explanation:
      'Checking ss -tulpn or lsof reveals the conflicting container or host process holding port 8080 so you can stop it or remap -p 8081:80.',
  },
  {
    id: 'lab-k8s-oomkilled-inspect',
    domain: 'kubernetes',
    difficulty: 'intermediate',
    title: 'Confirm Pod OOMKilled Exit Reason',
    errorUrl: '/errors/err-k8s-oomkilled',
    scenario:
      'The worker pod keeps restarting with CrashLoopBackOff right after processing large payloads.',
    terminalOutput:
      'NAME                     READY   STATUS      RESTARTS   AGE\nworker-6d9f7b8c9-x4k2p   0/1     OOMKilled   4          3m',
    prompt: 'Inspect the pod events and last termination state using kubectl describe.',
    acceptedCommands: [
      'kubectl describe pod worker-6d9f7b8c9-x4k2p',
      'kubectl describe pod/worker-6d9f7b8c9-x4k2p',
    ],
    tokenBank: ['kubectl', 'describe', 'pod', 'worker-6d9f7b8c9-x4k2p', 'logs', '--previous'],
    hints: ['Use kubectl describe pod <pod-name> to see Last State and Exit Code 137.'],
    explanation:
      'kubectl describe pod shows Exit Code 137 (OOMKilled) and the container memory limit that triggered the kernel OOM killer.',
  },
  {
    id: 'lab-net-check-port-8080',
    domain: 'networking',
    difficulty: 'beginner',
    title: 'Diagnose Connection Refused on Local Service',
    errorUrl: '/errors/err-net-connection-refused',
    scenario: 'curl returns Connection refused when calling localhost:8080.',
    terminalOutput: 'curl: (7) Failed to connect to localhost port 8080: Connection refused',
    prompt: 'Check listening TCP/UDP sockets on port 8080 with ss.',
    acceptedCommands: ["sudo ss -tulpn 'sport = :8080'", 'ss -tulpn | grep 8080'],
    tokenBank: ['sudo', 'ss', '-tulpn', '|', 'grep', '8080'],
    hints: ['Use ss -tulpn piped to grep 8080 (or with a sport filter).'],
    explanation:
      'A TCP RST / Connection refused means nothing is listening on that IP:port (or the app bound only to 127.0.0.1 instead of 0.0.0.0).',
  },
  {
    id: 'lab-perm-unlock-immutable',
    domain: 'permissions',
    difficulty: 'intermediate',
    title: 'Clear Immutable Flag Blocking Root Edit',
    errorUrl: '/errors/err-perm-operation-not-permitted',
    scenario:
      'Even with sudo, editing or removing /etc/resolv.conf fails with Operation not permitted.',
    terminalOutput: "rm: cannot remove '/etc/resolv.conf': Operation not permitted",
    prompt: 'Remove the Linux immutable (+i) attribute from /etc/resolv.conf.',
    acceptedCommands: ['sudo chattr -i /etc/resolv.conf', 'chattr -i /etc/resolv.conf'],
    tokenBank: ['sudo', 'chattr', '-i', '+i', '/etc/resolv.conf', 'lsattr'],
    hints: ['Use chattr with -i to clear the immutable inode flag.'],
    explanation:
      'The immutable (i) flag blocks edits and deletions even for root until cleared with sudo chattr -i.',
  },
  {
    id: 'lab-ssh-fix-key-perms',
    domain: 'ssh',
    difficulty: 'beginner',
    title: 'Lock Down Overly Open SSH Private Key',
    errorUrl: '/errors/err-ssh-unprotected-private-key-file',
    scenario: 'SSH refuses to use ~/.ssh/id_ed25519 because group/other users can read it.',
    terminalOutput:
      "Permissions 0644 for '/home/alex/.ssh/id_ed25519' are too open.\nIt is required that your private key files are NOT accessible by others.",
    prompt: 'Set owner-only read/write permissions (600) on ~/.ssh/id_ed25519.',
    acceptedCommands: ['chmod 600 ~/.ssh/id_ed25519', 'chmod 0600 ~/.ssh/id_ed25519'],
    tokenBank: ['chmod', '600', '700', '~/.ssh/id_ed25519'],
    hints: ['Private keys require mode 600 (rw-------) for the owner only.'],
    explanation:
      'chmod 600 removes all group and world permissions so OpenSSH accepts the private key.',
  },
  {
    id: 'lab-fs-umount-busy',
    domain: 'file-systems',
    difficulty: 'beginner',
    title: 'Find Process Blocking Unmount on /mnt/usb',
    errorUrl: '/errors/err-fs-target-is-busy',
    scenario:
      'Unmounting /mnt/usb fails because a shell or program still holds an open handle inside it.',
    terminalOutput: 'umount: /mnt/usb: target is busy.',
    prompt: 'List processes holding open files or working directories on /mnt/usb.',
    acceptedCommands: [
      'sudo lsof +f -- /mnt/usb',
      'lsof +f -- /mnt/usb',
      'sudo fuser -vm /mnt/usb',
    ],
    tokenBank: ['sudo', 'lsof', '+f', '--', '/mnt/usb', 'fuser', '-vm'],
    hints: ['Use lsof +f -- /mnt/usb (or fuser -vm /mnt/usb) to identify the blocking PID.'],
    explanation:
      'Once you see which PID holds a file or cwd inside /mnt/usb, exit that shell or stop the process before re-running umount.',
  },
  {
    id: 'lab-bash-crlf-shebang',
    domain: 'bash',
    difficulty: 'beginner',
    title: 'Strip Windows CRLF Line Endings From Script',
    errorUrl: '/errors/err-bash-bad-interpreter',
    scenario: 'Running ./deploy.sh fails on Linux with /bin/bash^M: bad interpreter.',
    terminalOutput: 'bash: ./deploy.sh: /bin/bash^M: bad interpreter: No such file or directory',
    prompt: 'Convert CRLF line endings in deploy.sh to LF using dos2unix or sed.',
    acceptedCommands: ['dos2unix deploy.sh', "sed -i 's/\\r$//' deploy.sh"],
    tokenBank: ['dos2unix', 'sed', '-i', "'s/\\r$//'", 'deploy.sh'],
    hints: ['Use dos2unix deploy.sh (or sed -i to strip trailing \\r).'],
    explanation:
      'Removing carriage-return (\\r) characters restores a clean #!/bin/bash shebang line.',
  },
];

function normalizeCmd(cmd) {
  return String(cmd || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function validateLabCommand(lab, candidate) {
  if (!lab || !Array.isArray(lab.acceptedCommands)) return false;
  const norm = normalizeCmd(candidate);
  return lab.acceptedCommands.some((acc) => normalizeCmd(acc) === norm);
}

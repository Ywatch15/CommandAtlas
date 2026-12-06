export const chmodAndUmaskBitCalculator = {
  engine: 'matrix-sim',
  slug: 'chmod-and-umask-bit-calculator',
  title: 'chmod & umask Permission Bit Calculator',
  subtitle:
    'Inspect how octal digits (4=r, 2=w, 1=x) and umask masks map to safe real-world permissions.',
  category: 'permissions',
  presets: [
    {
      id: 'mode-644',
      label: '644 (Standard File)',
      risk: 'safe',
      summaryMetric: '-rw-r--r--  ·  Owner RW, Everyone Read',
      command: 'chmod 644 config.yaml && ls -l config.yaml',
      output: '-rw-r--r-- 1 alex alex 1024 Dec  6 22:00 config.yaml',
      explanation:
        'Standard safe default for non-executable text, web assets, and non-secret configuration files (created automatically by `umask 022`).',
      whatToLookFor:
        'Leading `-` = regular file, `rw-` = owner read/write (4+2=6), `r--` = group read (4), `r--` = others read (4). Never put `644` on `.env` or private keys.',
      cells: [
        { title: 'Owner (u = 6)', value: 'r (4) + w (2) = rw-', active: true },
        { title: 'Group (g = 4)', value: 'r (4) = r--', active: true },
        { title: 'Others (o = 4)', value: 'r (4) = r--', active: true },
        { title: 'Directory Safe?', value: 'No (missing x)', active: false },
      ],
    },
    {
      id: 'mode-755',
      label: '755 (Script / Dir)',
      risk: 'safe',
      summaryMetric: 'drwxr-xr-x  ·  Owner RWX, Everyone RX',
      command: 'chmod 755 deploy.sh && ls -ld ./scripts deploy.sh',
      output:
        'drwxr-xr-x 2 alex alex 4096 Dec  6 22:00 ./scripts\n-rwxr-xr-x 1 alex alex 2048 Dec  6 22:00 deploy.sh',
      explanation:
        'Standard mode for shared directories (the `x` bit allows `cd` and traversing files inside) and executable scripts/binaries.',
      whatToLookFor:
        'If a user can `ls` a folder but gets `Permission denied` accessing files inside it, the folder is missing its `x` (traverse) bit.',
      cells: [
        { title: 'Owner (u = 7)', value: 'r(4)+w(2)+x(1) = rwx', active: true },
        { title: 'Group (g = 5)', value: 'r(4)+x(1) = r-x', active: true },
        { title: 'Others (o = 5)', value: 'r(4)+x(1) = r-x', active: true },
        { title: 'Directory Safe?', value: 'Yes (traversable)', active: true },
      ],
    },
    {
      id: 'mode-600',
      label: '600 (SSH Key / .env)',
      risk: 'safe',
      summaryMetric: '-rw-------  ·  Owner Only (Secrets)',
      command: 'chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519 && ls -ld ~/.ssh ~/.ssh/id_ed25519',
      output:
        'drwx------ 2 alex alex 4096 Dec  6 22:00 /home/alex/.ssh\n-rw------- 1 alex alex  411 Dec  6 22:00 /home/alex/.ssh/id_ed25519',
      explanation:
        'Enforced strictly by OpenSSH for private keys and recommended for `.env`, TLS private keys, and database password files. Pair with `umask 077` when creating new secrets.',
      whatToLookFor:
        'Confirm the last 6 mode characters are all dashes (`------`)—any `r` or `w` in group/other positions makes `ssh` reject the key.',
      cells: [
        { title: 'Owner (u = 6)', value: 'r(4)+w(2) = rw-', active: true },
        { title: 'Group (g = 0)', value: '--- (Blocked)', active: false },
        { title: 'Others (o = 0)', value: '--- (Blocked)', active: false },
        { title: 'Matching umask', value: 'umask 077', active: true },
      ],
    },
    {
      id: 'mode-2775',
      label: '2775 (Team Shared Dir)',
      risk: 'caution',
      summaryMetric: 'drwxrwsr-x  ·  setgid Group Inheritance',
      command:
        'sudo chgrp developers /srv/project && sudo chmod 2775 /srv/project && ls -ld /srv/project',
      output: 'drwxrwsr-x 2 alex developers 4096 Dec  6 22:00 /srv/project',
      explanation:
        'Leading `2` enables the `setgid` bit (`g+s`) on the directory so every newly created file automatically inherits group `developers` instead of the creator’s personal group.',
      whatToLookFor:
        'Lowercase `s` in `rws` confirms both `setgid` and `x` are set; uppercase `S` (`rwS`) means `x` is missing and users cannot enter the directory.',
      cells: [
        { title: 'Special Bit (2)', value: 'setgid (g+s)', active: true },
        { title: 'Owner (u = 7)', value: 'rwx', active: true },
        { title: 'Group (g = 7)', value: 'rws (inheriting)', active: true },
        { title: 'Others (o = 5)', value: 'r-x', active: true },
      ],
    },
    {
      id: 'mode-777',
      label: '777 (Avoid / Anti-Pattern)',
      risk: 'destructive',
      summaryMetric: '-rwxrwxrwx  ·  World-Writable Risk',
      command:
        '# NEVER use chmod 777 — fix ownership instead:\nsudo chown "$USER":"$(id -gn)" app.conf && chmod 644 app.conf',
      output:
        'Safe alternatives:\n  755 dirs / 644 files (standard)\n  2770 dirs / 660 files (team shared)\n  700 dirs / 600 files (secrets & SSH keys)',
      explanation:
        'Lets any local user or compromised web process overwrite, tamper with, or execute the file; OpenSSH and many daemons actively refuse world-writable files.',
      whatToLookFor:
        'When fixing `Permission denied`, check `ls -l` ownership and `id` group membership first—99% of cases need `chown` or adding the user to a group, never `777`.',
      warning:
        '`chmod 777` is a critical security anti-pattern and breaks SSH keys, sudoers files, and hardened services.',
      cells: [
        { title: 'Owner (u = 7)', value: 'rwx', active: true },
        { title: 'Group (g = 7)', value: 'rwx', active: true },
        { title: 'Others (o = 7)', value: 'rwx (DANGEROUS)', active: false },
        { title: 'Safe Replacement', value: '755 dirs / 644 files', active: true },
      ],
    },
  ],
};

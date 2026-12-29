import { buildIncidentScenario } from './factory.js';

export const GIT_AND_SSH_SCENARIOS = [
  buildIncidentScenario({
    id: 'git-detached-head-rescue',
    number: 21,
    title: 'Detached HEAD Hotfix Rescue',
    tagline: 'A critical hotfix was committed without a branch and risks garbage collection.',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'dev-shell-01',
    tags: ['git-status', 'git-switch', 'git-log'],
    supports: ['git'],
    intro: [
      '!!🚨 ALERT  SEV-2  prod hotfix commit is sitting on detached HEAD',
      'Switching back to main right now would orphan commit a91c4e2.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm detached HEAD via `git status`.',
      isolate: 'Inspect commit hash with `git log --oneline -n 3`.',
      fix: 'Create a rescue branch with `git switch -c hotfix/rescue` (or `git checkout -b`).',
      verify: 'Confirm `git status` shows you are on a named branch.',
    },
    hints: [
      'Run `git status`.',
      'Run `git log --oneline -n 3`.',
      'Run `git switch -c hotfix/rescue` and verify with `git status`.',
    ],
    links: {
      errors: [{ slug: 'err-git-detached-head', label: 'Git: detached HEAD' }],
      commands: [
        { slug: 'git-status', label: 'git status' },
        { slug: 'git-switch', label: 'git switch' },
        { slug: 'git-log', label: 'git log' },
      ],
    },
    palette: {
      commands: ['git status', 'git log --oneline -n 3', 'git switch -c hotfix/rescue'],
    },
    postmortem: {
      rootCause:
        'Engineer checked out a release tag directly and committed the hotfix while in detached HEAD state.',
      fix: 'Anchored the commit safely onto branch `hotfix/rescue` before switching branches or pushing.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['git status'],
        out: 'HEAD detached at a91c4e2\nnothing to commit, working tree clean',
        afterFixOut: 'On branch hotfix/rescue\nnothing to commit, working tree clean',
      },
      {
        stage: 'isolate',
        match: ['git log'],
        out: 'a91c4e2 (HEAD) fix: guard null payment token\n8f3d110 (tag: v2.4.0) release 2.4.0',
      },
      {
        stage: 'fix',
        match: ['git switch -c', 'git checkout -b', 'git branch hotfix'],
        out: "Switched to a new branch 'hotfix/rescue'",
      },
      {
        stage: 'verify',
        match: ['git status'],
        beforeFixOut: 'HEAD detached at a91c4e2',
        afterFixOut: 'On branch hotfix/rescue — commit a91c4e2 safely anchored!',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'git-stale-index-lock',
    number: 22,
    title: 'Stale .git/index.lock Blocking CI',
    tagline: 'Runner killed mid-commit left an orphaned lockfile stopping all git commands.',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'ci-runner-09',
    tags: ['git-status', 'ps', 'rm', 'ls'],
    supports: ['git', 'ps', 'rm', 'ls'],
    intro: [
      '!!🚨 PAGE  SEV-2  CI pipeline blocked: Unable to create .git/index.lock',
      'Every job on ci-runner-09 aborts before staging.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Reproduce the failure with `git add .` or `git status`.',
      isolate:
        'Verify no live `git` process is running with `ps aux` and inspect `.git/index.lock`.',
      fix: 'Remove only `.git/index.lock` with `rm -f .git/index.lock`.',
      verify: 'Confirm `git add .` succeeds cleanly.',
    },
    hints: [
      'Run `git add .` to see the lock error.',
      'Run `ps aux` to make sure no live git command owns the lock.',
      'Run `rm -f .git/index.lock` and re-run `git add .`.',
    ],
    links: {
      errors: [{ slug: 'err-git-index-lock-exists', label: 'Git: index.lock exists' }],
      commands: [
        { slug: 'git-add', label: 'git add' },
        { slug: 'ps', label: 'ps' },
        { slug: 'rm', label: 'rm' },
      ],
    },
    palette: {
      commands: ['git add .', 'ps aux', 'ls -la .git/index.lock', 'rm -f .git/index.lock'],
    },
    postmortem: {
      rootCause: 'A prior OOM-killed git job left `.git/index.lock` behind.',
      fix: 'Confirmed zero active git processes, deleted the stale lockfile, and verified staging succeeded.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['git add', 'git commit'],
        fail: true,
        out: "fatal: Unable to create '/srv/repo/.git/index.lock': File exists.",
        afterFixOut: 'Changes staged cleanly.',
      },
      {
        stage: 'isolate',
        match: ['ps aux', 'ls -la .git/index.lock'],
        out: 'No active git processes running.\n-rw-r--r-- 1 sre sre 0 Mar 14 08:11 .git/index.lock',
        afterFixOut: 'No index.lock file present.',
      },
      {
        stage: 'fix',
        match: ['rm -f .git/index.lock', 'rm .git/index.lock'],
        out: 'Removed stale .git/index.lock',
      },
      {
        stage: 'verify',
        match: ['git add', 'git status'],
        beforeFixOut: "fatal: Unable to create '.git/index.lock': File exists.",
        afterFixOut: 'Git repository unlocked and healthy.',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'ssh-host-key-changed',
    number: 23,
    title: 'SSH Host Key Verification Failed',
    tagline: 'Bastion rebuild rotated ED25519 host key; automation refuses to connect.',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'ops-laptop-01',
    tags: ['ssh', 'ssh-keygen', 'ssh-keyscan'],
    supports: ['ssh', 'ssh-keygen', 'ssh-keyscan'],
    intro: [
      '!!🚨 PAGE  SEV-2  REMOTE HOST IDENTIFICATION HAS CHANGED (bastion.internal)',
      'On-call engineers cannot jump to prod after scheduled AMI replacement.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Reproduce the error with `ssh bastion.internal`.',
      isolate: 'Verify the new fingerprint out-of-band / via `ssh-keyscan`.',
      fix: 'Remove only the stale entry with `ssh-keygen -R bastion.internal`.',
      verify: 'Connect cleanly with `ssh bastion.internal`.',
    },
    hints: [
      'Run `ssh bastion.internal` to read the offending known_hosts line.',
      'Run `ssh-keyscan bastion.internal` to compare the rebuilt key fingerprint.',
      'Run `ssh-keygen -R bastion.internal` then verify `ssh bastion.internal`.',
    ],
    links: {
      errors: [
        {
          slug: 'err-ssh-remote-host-identification-has-changed',
          label: 'SSH: host identification changed',
        },
      ],
      commands: [
        { slug: 'ssh', label: 'ssh' },
        { slug: 'ssh-keygen', label: 'ssh-keygen' },
        { slug: 'ssh-keyscan', label: 'ssh-keyscan' },
      ],
    },
    palette: {
      commands: [
        'ssh bastion.internal',
        'ssh-keyscan bastion.internal',
        'ssh-keygen -R bastion.internal',
      ],
    },
    postmortem: {
      rootCause:
        'Scheduled Terraform bastion replacement regenerated its host key without updating `known_hosts`.',
      fix: 'Verified the new host key fingerprint, pruned only the stale entry via `ssh-keygen -R`, and reconnected.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['ssh bastion.internal'],
        fail: true,
        out: '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nOffending ED25519 key in ~/.ssh/known_hosts:4',
        afterFixOut: 'Connected to bastion.internal (verified ED25519 host key).',
      },
      {
        stage: 'isolate',
        match: ['ssh-keyscan'],
        out: 'bastion.internal ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMatchedOpsTicketKey (matches rebuild ticket #4819)',
      },
      {
        stage: 'fix',
        match: ['ssh-keygen -r bastion.internal'],
        out: '# Host bastion.internal found: line 4\n~/.ssh/known_hosts updated.',
      },
      {
        stage: 'verify',
        match: ['ssh bastion.internal'],
        beforeFixOut: 'Host key verification failed.',
        afterFixOut: 'Welcome to bastion.internal!',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'sudoers-lockout-triage',
    number: 24,
    title: 'User Not in Sudoers After Hardening',
    tagline: 'Deploy account lost sudo access after a bad /etc/sudoers.d/ snippet.',
    severity: 'SEV-2',
    difficulty: 'Standard',
    host: 'app-05',
    tags: ['sudo', 'visudo', 'id', 'groups'],
    supports: ['sudo', 'visudo', 'id', 'ls', 'cat'],
    intro: [
      '!!🚨 PAGE  SEV-2  deploy is not in the sudoers file',
      'Automated restart hooks fail during blue/green switchover.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Check `id` and attempt `sudo -l`.',
      isolate: 'Inspect `/etc/sudoers.d/deploy` syntax with `visudo -cf /etc/sudoers.d/deploy`.',
      fix: 'Restore the valid sudoers file from backup (`visudo -c` passes).',
      verify: 'Confirm `sudo -l` lists permitted commands.',
    },
    hints: [
      'Run `sudo -l` to see the exact sudoers rejection.',
      'Run `visudo -cf /etc/sudoers.d/deploy` to catch the syntax error.',
      'Run `cp /etc/sudoers.d/deploy.bak /etc/sudoers.d/deploy` then verify with `sudo -l`.',
    ],
    links: {
      errors: [{ slug: 'err-perm-sudo-not-in-sudoers', label: 'sudo: user is not in sudoers' }],
      commands: [
        { slug: 'sudo', label: 'sudo' },
        { slug: 'visudo', label: 'visudo' },
      ],
    },
    palette: {
      commands: [
        'sudo -l',
        'id',
        'visudo -cf /etc/sudoers.d/deploy',
        'cp /etc/sudoers.d/deploy.bak /etc/sudoers.d/deploy',
      ],
    },
    postmortem: {
      rootCause:
        'A direct edit without `visudo` introduced a syntax error in `/etc/sudoers.d/deploy`.',
      fix: 'Validated with `visudo -cf`, restored the clean backup, and verified `sudo -l`.',
    },
    fs: {
      '/etc/sudoers.d/deploy': 'deploy ALL=(ALL) NOPASWD: /bin/systemctl reload nginx\n',
      '/etc/sudoers.d/deploy.bak': 'deploy ALL=(ALL) NOPASSWD: /bin/systemctl reload nginx\n',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['sudo -l', 'id'],
        fail: true,
        out: 'uid=1000(sre) — sre is not in the sudoers file (syntax error in /etc/sudoers.d/deploy).',
        afterFixOut:
          'User sre may run the following commands:\n    (ALL) NOPASSWD: /bin/systemctl reload nginx',
      },
      {
        stage: 'isolate',
        match: ['visudo -cf', 'cat /etc/sudoers.d/deploy'],
        out: '/etc/sudoers.d/deploy:1:18: syntax error ("NOPASWD" typo — should be "NOPASSWD")',
        afterFixOut: '/etc/sudoers.d/deploy: parsed OK',
      },
      {
        stage: 'fix',
        match: ['cp /etc/sudoers.d/deploy.bak', 'nopasswd'],
        out: 'Restored valid /etc/sudoers.d/deploy (0440).',
      },
      {
        stage: 'verify',
        match: ['sudo -l', 'visudo -cf'],
        beforeFixOut: 'syntax error in /etc/sudoers.d/deploy',
        afterFixOut: 'parsed OK — sudo access restored safely!',
      },
    ],
  }),
];

import { buildFs } from '../kit';

const KEY = '/home/sre/.ssh/id_ed25519';
const KEY_BODY =
  '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW\nQyNTUxOQAAACD3x0Y1rJ0m2m0R0v1m4m4mQ5mXk3z1o0G9wC8b1h8c9wAAAJgk5s0yJObN\n-----END OPENSSH PRIVATE KEY-----';

const HOSTS = {
  bastion: { hostname: 'bastion.prod.internal', user: 'deploy', identity: KEY },
  'bastion.prod.internal': { hostname: 'bastion.prod.internal', user: 'deploy', identity: null },
};

function tooOpen(mode) {
  return (parseInt(mode.slice(-3), 8) & 0o077) !== 0;
}

const BANNER = [
  '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
  '@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @',
  '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
];

function runSsh(ctx) {
  const { args, state } = ctx;
  let identity = null;
  let verbose = 0;
  let user = null;
  let target = null;
  const remote = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (target) {
      remote.push(a);
      continue;
    }
    if (a === '-i') {
      identity = args[i + 1];
      i += 1;
      continue;
    }
    if (a === '-p' || a === '-o' || a === '-l' || a === '-F' || a === '-J') {
      if (a === '-l') user = args[i + 1];
      i += 1;
      continue;
    }
    if (/^-v+$/.test(a)) {
      verbose = a.length - 1;
      continue;
    }
    if (a.startsWith('-')) continue;
    target = a;
  }
  if (!target)
    return ctx.fail(
      'usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-i identity_file] [-l login_name] destination [command]',
      255
    );
  let host = target;
  if (target.includes('@')) {
    [user, host] = target.split('@');
  }
  const known = HOSTS[host];
  if (!known)
    return ctx.fail('ssh: Could not resolve hostname ' + host + ': Name or service not known', 255);
  user = user || known.user;
  const idPath = identity ? ctx.abs(identity) : known.identity || KEY;
  const lines = [];
  if (verbose) {
    lines.push(
      'OpenSSH_9.6p1 Ubuntu-3ubuntu13, OpenSSL 3.0.13 30 Jan 2024',
      'debug1: Reading configuration data /home/sre/.ssh/config',
      'debug1: /home/sre/.ssh/config line 1: Applying options for bastion',
      'debug1: Connecting to ' + known.hostname + ' [10.0.0.5] port 22.',
      'debug1: Connection established.'
    );
  }
  const entry = state.fs[idPath];
  if (!entry) {
    ctx.mark('diagnose');
    return {
      out: '',
      err: lines
        .concat([
          'Warning: Identity file ' +
            (identity || idPath) +
            ' not accessible: No such file or directory.',
          user + '@' + known.hostname + ': Permission denied (publickey).',
        ])
        .join('\n'),
      code: 255,
    };
  }
  if (tooOpen(entry.m)) {
    ctx.mark('diagnose');
    const err = lines.concat(BANNER, [
      'Permissions ' + entry.m + " for '" + idPath + "' are too open.",
      'It is required that your private key files are NOT accessible by others.',
      'This private key will be ignored.',
      'Load key "' + idPath + '": bad permissions',
    ]);
    if (verbose) err.push('debug1: No more authentication methods to try.');
    err.push(user + '@' + known.hostname + ': Permission denied (publickey).');
    return { out: '', err: err.join('\n'), code: 255 };
  }
  // success
  ctx.mark('verify');
  const out = lines.concat(
    verbose
      ? [
          'debug1: Offering public key: ' + idPath + ' ED25519',
          'debug1: Server accepts key',
          'Authenticated to ' + known.hostname + ' ([10.0.0.5]:22) using "publickey".',
          'debug1: Authentication succeeded (publickey).',
        ]
      : []
  );
  if (remote.length) {
    const r = remote.join(' ');
    if (/hostname/.test(r)) out.push('bastion-01');
    else if (/whoami/.test(r)) out.push(user);
    else if (/uptime/.test(r))
      out.push(' 10:08:02 up 88 days,  1:04,  1 user,  load average: 0.08, 0.05, 0.01');
    else if (/^(true|:|exit)/.test(r)) {
      /* silent */
    } else out.push('(remote command executed: ' + r + ')');
    return ctx.ok(out.join('\n'));
  }
  out.push(
    'Welcome to Ubuntu 22.04.4 LTS (GNU/Linux 5.15.0-1057-aws x86_64)',
    'Last login: Thu Mar 13 18:44:09 2025 from 10.0.8.21',
    user + '@bastion-01:~$ exit',
    'logout',
    'Connection to ' + known.hostname + ' closed.',
    '(simulated session — handshake OK, deploy pipeline unblocked)'
  );
  return ctx.ok(out.join('\n'));
}

export default {
  id: 'ssh-lockout',
  number: 4,
  title: 'SSH Bastion Lockout Before Deploy',
  tagline: 'The release train leaves in minutes and nobody can reach the bastion.',
  severity: 'SEV-1',
  difficulty: 'Warm-up',
  tags: ['ssh', 'ls -la', 'stat', 'chmod 600'],
  parSeconds: 90,
  parCommands: 5,
  slaSeconds: 420,
  supports: ['ssh', 'stat', 'chmod', 'ls', 'cat'],
  intro: [
    '!!🚨 PAGE  SEV-1  deploy pipeline blocked — cannot reach bastion.prod.internal',
    "Release window closes soon. CI runner ci-runner-07 can't open an SSH session to the bastion since the key was re-synced from the vault.",
    'Objective: diagnose → isolate → fix → verify. Try: ssh bastion',
  ],
  objectives: [
    {
      key: 'diagnose',
      label: 'Diagnose',
      desc: 'Reproduce the failed connection and read what ssh actually says.',
    },
    {
      key: 'isolate',
      label: 'Isolate',
      desc: 'Inspect ~/.ssh and spot what is wrong with the key.',
    },
    { key: 'fix', label: 'Fix', desc: 'Tighten the permissions the way ssh requires.' },
    { key: 'verify', label: 'Verify', desc: 'Complete an SSH handshake to the bastion.' },
  ],
  hints: [
    'Read the very first lines of ssh\'s error, before "Permission denied". It is complaining about a file on THIS machine, not the network.',
    'Permissions 0644 on ~/.ssh/id_ed25519: ssh ignores private keys that group/others can read. Confirm with ls -la ~/.ssh or stat -c %a.',
    'chmod 600 ~/.ssh/id_ed25519 → ssh bastion hostname',
  ],
  links: {
    errors: [
      { slug: 'err-ssh-unprotected-private-key-file', label: 'SSH: unprotected private key file' },
    ],
    commands: [
      { slug: 'ssh', label: 'ssh' },
      { slug: 'chmod', label: 'chmod' },
      { slug: 'ls', label: 'ls' },
      { slug: 'stat', label: 'stat' },
    ],
  },
  palette: {
    commands: [
      'ssh bastion',
      'ssh -v bastion',
      'ls -la ~/.ssh',
      'cat ~/.ssh/config',
      'stat -c "%a %n" ~/.ssh/*',
      'ssh bastion hostname',
    ],
    tokens: [
      'ssh',
      '-v',
      '-T',
      'bastion',
      'hostname',
      'ls -la',
      '~/.ssh',
      '~/.ssh/id_ed25519',
      'stat',
      'chmod',
      '600',
      '400',
      'cat',
      '&&',
    ],
  },
  postmortem: {
    rootCause:
      'The vault re-sync wrote ~/.ssh/id_ed25519 with mode 0644; OpenSSH refuses private keys readable by group/others, so every publickey auth to the bastion failed.',
    fix: 'Read the "UNPROTECTED PRIVATE KEY FILE" banner, confirmed 0644 with ls -la, ran chmod 600 and re-ran ssh to complete the handshake.',
  },
  init() {
    return {
      user: 'sre',
      host: 'ci-runner-07',
      home: '/home/sre',
      cwd: '/home/sre',
      fs: buildFs({
        '/home/sre': { dir: true, o: 'sre' },
        '/home/sre/.ssh': { dir: true, o: 'sre', m: '0700' },
        '/home/sre/.ssh/id_ed25519': { c: KEY_BODY, m: '0644', o: 'sre', mt: 'Mar 14 09:41' },
        '/home/sre/.ssh/id_ed25519.pub': {
          c: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPfHRjWsnSbabTRG+9ZuJkOZl5N89aNBvcCvbWHx ci-runner-07',
          m: '0644',
          o: 'sre',
          mt: 'Mar 14 09:41',
        },
        '/home/sre/.ssh/config': {
          c: 'Host bastion\n  HostName bastion.prod.internal\n  User deploy\n  IdentityFile ~/.ssh/id_ed25519\n  ServerAliveInterval 30',
          m: '0644',
          o: 'sre',
          mt: 'Jan 09 11:20',
        },
        '/home/sre/.ssh/known_hosts': {
          c: 'bastion.prod.internal ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIB0Fh5+exampleHostKey',
          m: '0644',
          o: 'sre',
          mt: 'Jan 09 11:21',
        },
        '/home/sre/deploy.sh': {
          c: '#!/bin/bash\nssh bastion "./release.sh $1"',
          m: '0755',
          o: 'sre',
        },
        '/home/sre/notes.txt': {
          c: 'key re-synced from vault at 09:41 (rotate-keys job #4412)',
          o: 'sre',
        },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' },
        { pid: 3301, user: 'sre', cpu: 0, mem: 0.1, cmd: '-bash', tty: 'pts/0' },
        {
          pid: 3402,
          user: 'sre',
          cpu: 0.4,
          mem: 0.9,
          cmd: 'ci-agent --queue release',
          start: '09:00',
        },
      ],
      s: {},
    };
  },
  metrics(state) {
    const ok = state.progress.fix;
    return { errorRate: ok ? 0 : 100, p99: ok ? 640 : null, cpu: 9, ram: 33, disk: 52 };
  },
  onList(ctx, abs) {
    if (abs.startsWith('/home/sre/.ssh') && tooOpen(ctx.state.fs[KEY].m)) ctx.mark('isolate');
  },
  onRead(ctx, abs) {
    if (abs === KEY) ctx.mark('isolate');
  },
  afterCommand(ctx) {
    const key = ctx.state.fs[KEY];
    if (key && !tooOpen(key.m)) ctx.mark('fix');
    if (ctx.cmd === 'ls' && ctx.args.some((a) => a.includes('.ssh'))) ctx.mark('diagnose');
  },
  handle(ctx) {
    if (ctx.cmd === 'ssh') return runSsh(ctx);
    if (ctx.cmd === 'ssh-keygen' || ctx.cmd === 'ssh-add')
      return ctx.fail(
        ctx.cmd + ': not simulated here. The handshake is what matters — try ssh bastion.'
      );
    return undefined;
  },
};

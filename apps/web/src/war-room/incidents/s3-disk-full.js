import { buildFs, humanMB } from '../kit';

const GIB = 1024 ** 3;

function usedGB(s) {
  return 12 + (s.rotatedRemoved ? 0 : 6) + (s.released ? 0 : 32);
}
function pct(s) {
  return Math.round((usedGB(s) / 50) * 100);
}

// Approximate directory sizes in MB (what `du` can actually see).
const BASE_MB = {
  '/': 12 * 1024,
  '/var': 4.9 * 1024,
  '/var/log': 700,
  '/var/log/app': 240,
  '/var/log/nginx': 180,
  '/var/log/journal': 120,
  '/var/lib': 3.9 * 1024,
  '/var/cache': 300,
  '/usr': 5.6 * 1024,
  '/opt': 1.2 * 1024,
  '/home': 210,
  '/etc': 14,
  '/tmp': 2,
};
const ROTATED = '/var/log/app/debug.log.1';

function duMB(ctx, abs) {
  const { s, state } = ctx;
  const e = state.fs[abs];
  if (!e) return null;
  if (e.t === 'f') return (e.s !== undefined ? e.s : (e.c || '').length) / (1024 * 1024);
  let mb = BASE_MB[abs];
  if (mb === undefined) mb = 0.004;
  if (!s.rotatedRemoved && (ROTATED === abs || ROTATED.startsWith(abs === '/' ? '/' : abs + '/')))
    mb += 6 * 1024;
  return mb;
}

function dfTable(ctx, args) {
  const s = ctx.s;
  const used = usedGB(s);
  const avail = Math.max(0, 50 - used);
  const p = pct(s);
  const inode = args.includes('-i');
  if (inode) {
    return ctx.table([
      ['Filesystem', 'Inodes', 'IUsed', 'IFree', 'IUse%', 'Mounted on'],
      ['/dev/nvme0n1p1', '3.2M', '448K', '2.8M', '14%', '/'],
      ['/dev/nvme1n1', '13M', '1.2M', '12M', '10%', '/data'],
    ]);
  }
  const fmt = (g) => (g === 0 ? '0' : g + 'G');
  return ctx.table([
    ['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'],
    ['/dev/nvme0n1p1', '50G', fmt(used), fmt(avail), p + '%', '/'],
    ['tmpfs', '7.8G', '0', '7.8G', '0%', '/dev/shm'],
    ['/dev/nvme1n1', '200G', '31G', '170G', '16%', '/data'],
  ]);
}

function lsofRows(s) {
  const rows = [
    ['systemd', 1, 'root', 'cwd', 'DIR', '259,1', '4096', '2', '/'],
    ['rsyslogd', 612, 'syslog', '7w', 'REG', '259,1', '40960', '131841', '/var/log/syslog'],
    [
      'nginx',
      812,
      'root',
      '5w',
      'REG',
      '259,1',
      '188743680',
      '262203',
      '/var/log/nginx/access.log',
    ],
    ['sshd', 701, 'root', '3u', 'IPv4', '88112', '0t0', 'TCP', '*:22 (LISTEN)'],
    ['app-serve', s.appPid, 'app', '3u', 'IPv4', '90311', '0t0', 'TCP', '*:9000 (LISTEN)'],
    [
      'app-serve',
      s.appPid,
      'app',
      '5w',
      'REG',
      '259,1',
      '262144000',
      '786511',
      '/var/log/app/app.log',
    ],
  ];
  if (!s.released)
    rows.splice(5, 0, [
      'app-serve',
      s.appPid,
      'app',
      '4w',
      'REG',
      '259,1',
      '34359738368',
      '786510',
      '/var/log/app/access.log (deleted)',
    ]);
  return rows;
}

function release(ctx, how) {
  const { s, state } = ctx;
  if (s.released) return;
  s.released = true;
  if (how === 'restart') {
    s.appPid = 2905;
    const p = state.procs.find((x) => x.pid === 2231);
    if (p) p.pid = 2905;
  }
  ctx.mark('diagnose');
  ctx.mark('isolate');
  ctx.mark('fix');
}

const APP_LOG = [
  '2025-03-14T09:58:12Z ERROR write /var/log/app/access.log: no space left on device',
  '2025-03-14T09:58:12Z ERROR failed to persist order 88121: write /var/lib/app/spool/88121.json: no space left on device',
  '2025-03-14T09:58:13Z WARN  retrying spool write (attempt 5/5)',
  '2025-03-14T09:58:14Z ERROR giving up: HTTP 500 returned to client',
].join('\n');

export default {
  id: 'disk-full',
  number: 3,
  title: 'Production Disk 100% Full',
  tagline: 'df says 100%. du says barely a third. Where did 32 GB go?',
  severity: 'SEV-1',
  difficulty: 'Advanced',
  tags: ['df', 'du', 'lsof +L1', 'truncate'],
  parSeconds: 200,
  parCommands: 8,
  slaSeconds: 720,
  supports: [
    'df',
    'du',
    'find',
    'lsof',
    'truncate',
    'kill',
    'systemctl',
    'journalctl',
    'logrotate',
  ],
  intro: [
    '!!🚨 PAGE  SEV-1  api-prod-03 root filesystem at 100% — writes failing',
    'Orders are returning HTTP 500: "no space left on device". Someone already rotated logs last week.',
    'Objective: diagnose → isolate → fix → verify. Start with: df -h',
  ],
  objectives: [
    {
      key: 'diagnose',
      label: 'Diagnose',
      desc: 'Confirm which filesystem is full and that writes fail.',
    },
    {
      key: 'isolate',
      label: 'Isolate',
      desc: 'Explain the df vs du mismatch: find the file nobody can see.',
    },
    { key: 'fix', label: 'Fix', desc: 'Release the space without a blind reboot.' },
    { key: 'verify', label: 'Verify', desc: 'Show free space is back on /.' },
  ],
  hints: [
    'Compare df -h with du -sh /var/* — the numbers should agree. When they do not, something is holding space that no directory entry points to.',
    'A process keeps a deleted log open; the kernel cannot free it until the file descriptor closes. lsof +L1 reveals it: app-server pid 2231, fd 4.',
    'truncate -s 0 /proc/2231/fd/4   (or systemctl restart app-server), then df -h to verify.',
  ],
  links: {
    errors: [{ slug: 'err-no-space-left-on-device', label: 'No space left on device' }],
    commands: [
      { slug: 'df', label: 'df' },
      { slug: 'du', label: 'du' },
      { slug: 'lsof', label: 'lsof' },
      { slug: 'truncate', label: 'truncate' },
      { slug: 'find', label: 'find' },
    ],
  },
  palette: {
    commands: [
      'df -h',
      'df -i',
      'du -sh /var/*',
      'du -xh --max-depth=1 /',
      'find / -xdev -type f -size +1G',
      'lsof +L1',
      'ps aux',
      'tail /var/log/app/app.log',
    ],
    tokens: [
      'sudo',
      'df -h',
      'du -sh',
      'lsof +L1',
      'truncate -s 0',
      'systemctl restart',
      'app-server',
      '/var/log/*',
      '/proc/',
      '/fd/',
      '|',
      'grep',
      'deleted',
      'sort -h',
      '&&',
    ],
  },
  postmortem: {
    rootCause:
      'logrotate had unlinked access.log but app-server (pid 2231) kept the descriptor open, so 32 GB of "deleted" log stayed allocated and filled the root filesystem.',
    fix: 'Spotted the df/du mismatch, found the deleted-but-open file with lsof +L1, and released it by truncating /proc/2231/fd/4 — no outage, 100% → 36%.',
  },
  init() {
    return {
      user: 'sre',
      host: 'api-prod-03',
      home: '/home/sre',
      cwd: '/home/sre',
      fs: buildFs({
        '/home/sre': { dir: true, o: 'sre' },
        '/var/log/app/debug.log.1': { c: '', s: 6 * GIB, o: 'app', mt: 'Feb 28 03:00' },
        '/var/log/app/app.log': { c: APP_LOG, s: 240 * 1024 * 1024, o: 'app', mt: 'Mar 14 09:58' },
        '/var/log/nginx/access.log': { c: '', s: 180 * 1024 * 1024, o: 'root', mt: 'Mar 14 10:01' },
        '/var/log/syslog': { c: '', s: 40 * 1024 * 1024, o: 'syslog', mt: 'Mar 14 10:01' },
        '/var/log/journal': { dir: true },
        '/var/lib/docker': { dir: true },
        '/var/cache': { dir: true },
        '/usr/bin': { dir: true },
        '/opt/app-server': { dir: true },
        '/etc/logrotate.d/app':
          'daily\nrotate 7\ncompress\n# no copytruncate / postrotate reload configured\n',
        '/tmp': { dir: true, m: '1777' },
        '/home/sre/notes.txt': {
          c: 'app-server writes /var/log/app/access.log (~1GB/day, verbose after the Feb release)',
          o: 'sre',
        },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init', start: 'Feb01' },
        {
          pid: 701,
          user: 'root',
          cpu: 0,
          mem: 0.1,
          cmd: 'sshd: /usr/sbin/sshd -D',
          start: 'Feb01',
        },
        {
          pid: 812,
          user: 'root',
          cpu: 0.1,
          mem: 0.3,
          cmd: 'nginx: master process /usr/sbin/nginx',
          start: 'Feb01',
        },
        {
          pid: 2231,
          user: 'app',
          cpu: 6.4,
          mem: 8.2,
          cmd: '/opt/app-server/bin/app-server --port 9000',
          start: 'Feb26',
          stat: 'Ssl',
        },
        { pid: 3010, user: 'sre', cpu: 0, mem: 0.1, cmd: '-bash', start: '10:01', tty: 'pts/0' },
      ],
      s: { released: false, rotatedRemoved: false, appPid: 2231 },
    };
  },
  metrics(state) {
    const s = state.s;
    return {
      errorRate: s.released ? 0.1 : 73.0,
      p99: s.released ? 96 : 5400,
      cpu: s.released ? 18 : 12,
      ram: 44,
      disk: pct(s),
    };
  },
  onRead(ctx, path) {
    if (path === '/var/log/app/app.log') ctx.mark('diagnose');
  },
  onWrite(ctx, path, data, append) {
    const { s } = ctx;
    const m = path.match(/^\/proc\/(\d+)\/fd\/(\d+)$/);
    if (m) {
      const pid = Number(m[1]);
      const fd = Number(m[2]);
      if (pid !== s.appPid) return 'No such file or directory';
      if (fd === 4 && !s.released) {
        if (data === '' || !append) release(ctx, 'truncate');
        return true;
      }
      if (fd === 4) return true;
      return 'No such device or address';
    }
    if (path.startsWith('/proc/')) return 'No such file or directory';
    if (!s.released && !s.rotatedRemoved && pct(s) >= 100) {
      ctx.mark('diagnose');
      return 'No space left on device';
    }
    return undefined;
  },
  onRemove(ctx, abs) {
    if (abs === ROTATED && !ctx.s.rotatedRemoved) {
      ctx.s.rotatedRemoved = true;
      ctx.mark('diagnose');
    }
    return undefined;
  },
  onList(ctx, abs) {
    if (/^\/proc\/\d+\/fd/.test(abs)) ctx.mark('diagnose');
  },
  afterCommand(ctx) {
    const { s } = ctx;
    if (s.released && ctx.cmd === 'df' && pct(s) < 80) ctx.mark('verify');
  },
  handle(ctx) {
    const { cmd, args, s, state } = ctx;
    switch (cmd) {
      case 'df': {
        ctx.mark('diagnose');
        return ctx.ok(dfTable(ctx, args));
      }
      case 'du': {
        const { flags, vals, pos } = ctx.parse(['d', 'max-depth']);
        const depth =
          vals.d !== undefined
            ? Number(vals.d)
            : vals['max-depth'] !== undefined
              ? Number(vals['max-depth'])
              : flags.has('s')
                ? 0
                : 99;
        const targets = pos.length ? pos : ['.'];
        const out = [];
        ctx.mark('diagnose');
        for (const t of targets) {
          const abs = ctx.abs(t);
          const mb = duMB(ctx, abs);
          if (mb === null) {
            out.push("du: cannot access '" + t + "': No such file or directory");
            continue;
          }
          if (depth >= 1 && state.fs[abs].t === 'd') {
            ctx.children(abs).forEach((n) => {
              const child = (abs === '/' ? '' : abs) + '/' + n;
              if (state.fs[child].t === 'd' || depth >= 1) {
                const cmb = duMB(ctx, child);
                const label = (t === '/' ? '' : t.replace(/\/$/, '')) + '/' + n;
                if (state.fs[child].t === 'd' || depth > 1)
                  out.push((flags.has('h') ? humanMB(cmb) : Math.round(cmb * 1024)) + '\t' + label);
              }
            });
          }
          out.push((flags.has('h') ? humanMB(mb) : Math.round(mb * 1024)) + '\t' + t);
        }
        return ctx.ok(out.join('\n'));
      }
      case 'lsof': {
        const { flags } = ctx.parse();
        const argText = args.join(' ');
        let rows = lsofRows(s);
        if (args.includes('+L1') || flags.has('L1') || argText.includes('+L1'))
          rows = rows.filter((r) => String(r[8]).includes('(deleted)'));
        else if (args.includes('-p'))
          rows = rows.filter((r) => String(r[1]) === args[args.indexOf('-p') + 1]);
        else {
          const file = args.find((a) => a.startsWith('/'));
          if (file) rows = rows.filter((r) => r[8] === file || String(r[8]).startsWith(file));
        }
        if (rows.some((r) => String(r[8]).includes('(deleted)'))) {
          ctx.mark('diagnose');
          ctx.mark('isolate');
        }
        if (!rows.length) return ctx.ok('');
        const head = argText.includes('+L1')
          ? ['COMMAND', 'PID', 'USER', 'FD', 'TYPE', 'DEVICE', 'SIZE/OFF', 'NLINK', 'NODE', 'NAME']
          : ['COMMAND', 'PID', 'USER', 'FD', 'TYPE', 'DEVICE', 'SIZE/OFF', 'NODE', 'NAME'];
        const body = rows.map((r) =>
          argText.includes('+L1') ? [r[0], r[1], r[2], r[3], r[4], r[5], r[6], '0', r[7], r[8]] : r
        );
        return ctx.ok(ctx.table([head, ...body]));
      }
      case 'ls': {
        const t = args.find((a) => /^\/proc\/\d+\/fd\/?$/.test(a));
        if (!t) return undefined;
        const pid = Number(t.split('/')[2]);
        if (pid !== s.appPid)
          return ctx.fail("ls: cannot access '" + t + "': No such file or directory", 2);
        ctx.mark('diagnose');
        const rows = [
          ['lrwx------', 1, 'app', 'app', 64, 'Mar 14 10:03', '0 -> /dev/null'],
          ['l-wx------', 1, 'app', 'app', 64, 'Mar 14 10:03', '1 -> /var/log/app/app.log'],
          ['l-wx------', 1, 'app', 'app', 64, 'Mar 14 10:03', '2 -> /var/log/app/app.log'],
          ['lrwx------', 1, 'app', 'app', 64, 'Mar 14 10:03', '3 -> socket:[90311]'],
        ];
        if (!s.released) {
          rows.push([
            'l-wx------',
            1,
            'app',
            'app',
            64,
            'Mar 14 10:03',
            '4 -> /var/log/app/access.log (deleted)',
          ]);
          ctx.mark('isolate');
        } else
          rows.push([
            'l-wx------',
            1,
            'app',
            'app',
            64,
            'Mar 14 10:07',
            '4 -> /var/log/app/access.log',
          ]);
        if (!args.includes('-l') && !args.some((a) => /^-[a-zA-Z]*l/.test(a)))
          return ctx.ok('0  1  2  3  4');
        return ctx.ok('total 0\n' + ctx.table(rows, 1));
      }
      case 'truncate': {
        const { vals, pos } = ctx.parse(['s', 'size']);
        const size = vals.s !== undefined ? vals.s : vals.size;
        if (size === undefined || !pos.length)
          return ctx.fail("truncate: you must specify either '--size' or '--reference'");
        if (String(size) !== '0') return ctx.fail('truncate: only --size=0 is simulated here');
        const errs = [];
        for (const f of pos) {
          const msg = ctx.write(f, '', false);
          if (msg) errs.push("truncate: cannot open '" + f + "' for writing: " + msg);
        }
        return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
      }
      case 'kill': {
        const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
        const hup = args.some((a) => ['-HUP', '-1', '-SIGHUP', '-s HUP'].includes(a));
        if (!nums.length)
          return ctx.fail(
            'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...',
            2
          );
        for (const pid of nums) {
          if (pid !== s.appPid) return ctx.fail('bash: kill: (' + pid + ') - No such process');
        }
        release(ctx, hup ? 'hup' : 'restart');
        return ctx.ok(hup ? '' : '');
      }
      case 'systemctl': {
        const pos = args.filter((a) => !a.startsWith('-'));
        const unit = (pos[1] || '').replace(/\.service$/, '');
        if (unit !== 'app-server')
          return ctx.fail('Unit ' + (unit || '(none)') + '.service could not be found.', 5);
        if (pos[0] === 'restart' || pos[0] === 'reload') {
          release(ctx, pos[0] === 'restart' ? 'restart' : 'hup');
          return ctx.ok('');
        }
        if (pos[0] === 'status')
          return ctx.ok(
            '● app-server.service - App Server\n     Active: active (running) since Wed 2025-02-26 04:00:11 UTC; 2 weeks 0 days ago\n   Main PID: ' +
              s.appPid +
              ' (app-server)\n\nMar 14 09:58:12 api-prod-03 app-server[' +
              s.appPid +
              ']: ' +
              (s.released
                ? 'reopened log files'
                : 'write /var/log/app/access.log: no space left on device')
          );
        return ctx.ok('');
      }
      case 'journalctl': {
        if (args.includes('--vacuum-size') || args.some((a) => a.startsWith('--vacuum')))
          return ctx.ok('Vacuuming done, freed 0B of archived journals from /var/log/journal.');
        return ctx.ok(
          'Mar 14 09:58:12 api-prod-03 app-server[' +
            s.appPid +
            ']: write /var/log/app/access.log: no space left on device'
        );
      }
      case 'logrotate':
        return ctx.ok(
          'reading config file /etc/logrotate.d/app\nrotating pattern: /var/log/app/*.log  forced from command line (7 rotations)\nnot rotating: log /var/log/app/access.log does not exist'
        );
      default:
        return undefined;
    }
  },
};

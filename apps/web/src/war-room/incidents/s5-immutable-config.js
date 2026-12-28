import { buildFs } from '../kit';

const CONF = '/etc/app/app.conf';

const BAD_CONF = [
  '# /etc/app/app.conf — managed by ops',
  'listen=0.0.0.0:9000',
  'db_pool=20',
  'checkout_v2=true',
  'payments_provider=stripe-eu',
].join('\n');

const GOOD_CONF = BAD_CONF.replace('checkout_v2=true', 'checkout_v2=false');

const APP_LOG = [
  '2025-03-14T10:01:12Z WARN  checkout_v2: duplicate payment intent for order 77120 (retry storm)',
  '2025-03-14T10:01:44Z ERROR checkout_v2: 4,212 customers double charged since 09:40',
  '2025-03-14T10:02:03Z INFO  config watcher: /etc/app/app.conf unchanged (hot-reload enabled)',
  '2025-03-14T10:02:03Z INFO  runbook: set checkout_v2=false in /etc/app/app.conf — app reloads automatically',
].join('\n');

function conf(ctx) {
  const e = ctx.state.fs[CONF];
  return e ? e.c : null;
}
function isFixed(ctx) {
  const c = conf(ctx);
  return c !== null && /checkout_v2\s*=\s*false/.test(c);
}

export default {
  id: 'immutable-config',
  number: 5,
  title: 'Immutable Config Blocking Hotfix',
  tagline: 'Root cannot edit or delete the config. Customers are being double-charged.',
  severity: 'SEV-1',
  difficulty: 'Intermediate',
  tags: ['lsattr', 'chattr -i', 'cp', 'curl'],
  parSeconds: 150,
  parCommands: 7,
  slaSeconds: 600,
  supports: ['lsattr', 'chattr', 'cp', 'mv', 'rm', 'sed', 'curl', 'systemctl', 'journalctl', 'tee'],
  epermDiagnoses: true,
  intro: [
    '!!🚨 PAGE  SEV-1  checkout_v2 double-charging customers on app-prod-02',
    'The hotfix is ready in ~/hotfix/app.conf, but /etc/app/app.conf will not budge — even as root.',
    'Objective: diagnose → isolate → fix → verify. Try: ls -la /etc/app',
  ],
  objectives: [
    {
      key: 'diagnose',
      label: 'Diagnose',
      desc: 'Hit the failure: an edit or delete that returns "Operation not permitted".',
    },
    {
      key: 'isolate',
      label: 'Isolate',
      desc: 'Find out why root cannot modify the file (it is not the mode bits).',
    },
    { key: 'fix', label: 'Fix', desc: 'Remove the blocker and apply the hotfix config.' },
    { key: 'verify', label: 'Verify', desc: 'Prove the fix is live (health endpoint / config).' },
  ],
  hints: [
    "Operation not permitted for root is not about rwx bits — chmod will not help. Check the file's extended attributes: lsattr /etc/app/app.conf.",
    'The `i` (immutable) attribute is set. Clear it with chattr -i, copy in ~/hotfix/app.conf, and consider chattr +i afterwards.',
    'sudo chattr -i /etc/app/app.conf && cp ~/hotfix/app.conf /etc/app/app.conf → curl -i localhost:9000/health',
  ],
  links: {
    errors: [
      { slug: 'err-perm-operation-not-permitted', label: 'Operation not permitted' },
      { slug: 'err-perm-cannot-delete-immutable', label: 'Cannot delete immutable file' },
    ],
    commands: [
      { slug: 'lsattr', label: 'lsattr' },
      { slug: 'chattr', label: 'chattr' },
      { slug: 'cp', label: 'cp' },
      { slug: 'curl', label: 'curl' },
      { slug: 'rm', label: 'rm' },
    ],
  },
  palette: {
    commands: [
      'ls -la /etc/app',
      'cat /etc/app/app.conf',
      'tail /var/log/app/app.log',
      'rm /etc/app/app.conf',
      'curl -i localhost:9000/health',
      'cat ~/hotfix/app.conf',
      'lsattr /etc/app',
    ],
    tokens: [
      'sudo',
      'lsattr',
      'chattr -i',
      'chattr +i',
      'cp',
      'rm -f',
      'sed -i',
      '/etc/app/app.conf',
      '~/hotfix/app.conf',
      'curl -i',
      'localhost:9000/health',
      '&&',
      '|',
      'grep',
      'checkout_v2',
    ],
  },
  postmortem: {
    rootCause:
      'The config had the filesystem immutable attribute (chattr +i) set by an earlier hardening job, so even root got "Operation not permitted" on rm/edit while checkout_v2 kept double-charging.',
    fix: 'lsattr revealed the `i` flag; chattr -i unlocked the file, the hotfix config (checkout_v2=false) was applied and /health returned 200.',
  },
  init() {
    return {
      user: 'sre',
      host: 'app-prod-02',
      home: '/home/sre',
      cwd: '/home/sre',
      fs: buildFs({
        '/home/sre': { dir: true, o: 'sre' },
        '/home/sre/hotfix': { dir: true, o: 'sre' },
        '/home/sre/hotfix/app.conf': { c: GOOD_CONF, o: 'sre' },
        '/home/sre/INCIDENT.md': {
          c: '# INC-4412 double charges\nflag checkout_v2 must be false. Config hot-reloads. Hotfix file: ~/hotfix/app.conf',
          o: 'sre',
        },
        '/etc/app': { dir: true },
        [CONF]: { c: BAD_CONF, m: '0644', o: 'root', imm: true, mt: 'Feb 02 04:00' },
        '/etc/app/app.conf.bak': { c: BAD_CONF, o: 'root' },
        '/etc/app/secrets.env': { c: 'STRIPE_KEY=sk_live_********', m: '0600', o: 'root' },
        '/var/log/app/app.log': { c: APP_LOG, o: 'app' },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' },
        {
          pid: 1822,
          user: 'app',
          cpu: 7.1,
          mem: 4.2,
          cmd: '/opt/app/bin/app --config /etc/app/app.conf',
          start: 'Mar01',
          stat: 'Ssl',
        },
        { pid: 2410, user: 'sre', cpu: 0, mem: 0.1, cmd: '-bash', tty: 'pts/0' },
      ],
      s: {},
    };
  },
  metrics(state) {
    const fixed = state.progress.fix;
    return {
      errorRate: fixed ? 0.3 : 12.4,
      p99: fixed ? 210 : 640,
      cpu: fixed ? 21 : 46,
      ram: 52,
      disk: 37,
    };
  },
  onRead(ctx, abs) {
    if (abs === '/var/log/app/app.log') ctx.mark('diagnose');
  },
  onList(ctx, abs) {
    if (
      ctx.cmd === 'lsattr' &&
      (abs === CONF || abs === '/etc/app') &&
      ctx.state.fs[CONF] &&
      ctx.state.fs[CONF].imm
    )
      ctx.mark('isolate');
  },
  afterCommand(ctx) {
    if (isFixed(ctx)) ctx.mark('fix');
    if (
      ctx.state.progress.fix &&
      ['cat', 'grep', 'tail', 'head'].includes(ctx.cmd) &&
      ctx.args.some((a) => a.includes('app.conf'))
    )
      ctx.mark('verify');
  },
  handle(ctx) {
    const { cmd, args, state } = ctx;
    switch (cmd) {
      case 'chattr': {
        const spec = args.find((a) => /^[+\-=][a-zA-Z]+$/.test(a));
        if (spec === '+i' && !args.some((a) => a.includes('app.conf'))) return undefined;
        return undefined;
      }
      case 'curl': {
        const c = ctx.curl();
        if (c.error) return ctx.fail(c.error, 2);
        if (
          !['localhost', '127.0.0.1', 'app-prod-02', '0.0.0.0'].includes(c.host) ||
          c.port !== 9000
        ) {
          return ctx.fail(
            'curl: (7) Failed to connect to ' +
              c.host +
              ' port ' +
              c.port +
              ' after 0 ms: Connection refused',
            7
          );
        }
        const date = ctx.clock().toUTCString();
        if (!state.fs[CONF]) {
          return ctx.http(c, {
            status: 500,
            text: 'Internal Server Error',
            headers: { Date: date, 'Content-Type': 'application/json' },
            body: '{"status":"error","reason":"config file missing"}',
          });
        }
        if (isFixed(ctx)) {
          ctx.mark('verify');
          return ctx.http(c, {
            status: 200,
            text: 'OK',
            headers: { Date: date, 'Content-Type': 'application/json' },
            body: '{"status":"ok","checkout_v2":"disabled","duplicate_charges":false}',
          });
        }
        ctx.mark('diagnose');
        return ctx.http(c, {
          status: 503,
          text: 'Service Unavailable',
          headers: { Date: date, 'Content-Type': 'application/json' },
          body: '{"status":"degraded","checkout_v2":"enabled","duplicate_charges":true}',
        });
      }
      case 'systemctl': {
        const pos = args.filter((a) => !a.startsWith('-'));
        if ((pos[1] || '').replace(/\.service$/, '') !== 'app')
          return ctx.fail('Unit ' + (pos[1] || '(none)') + ' could not be found.', 5);
        if (pos[0] === 'status') {
          const fixed = isFixed(ctx);
          if (fixed) ctx.mark('verify');
          return ctx.ok(
            '● app.service - Checkout App\n     Active: active (running) since Sat 2025-03-01 02:11:40 UTC; 1 week 6 days ago\n   Main PID: 1822 (app)\n\nMar 14 10:0' +
              (fixed ? '7' : '2') +
              ':03 app-prod-02 app[1822]: ' +
              (fixed
                ? 'config reloaded: checkout_v2=false'
                : 'config watcher: /etc/app/app.conf unchanged')
          );
        }
        if (pos[0] === 'reload' || pos[0] === 'restart') return ctx.ok('');
        return ctx.ok('');
      }
      case 'journalctl':
        return ctx.ok(
          'Mar 14 10:02:03 app-prod-02 app[1822]: ' +
            (isFixed(ctx)
              ? 'config reloaded: checkout_v2=false'
              : 'ERROR checkout_v2: 4,212 customers double charged since 09:40')
        );
      case 'vi':
      case 'vim':
      case 'nano':
        return ctx.fail(
          cmd +
            ' is not available in the war-room terminal.\nEdit non-interactively: sed -i, tee, echo >>, or cp ~/hotfix/app.conf …'
        );
      case 'chown':
        return ctx.fail(
          "chown: changing ownership of '" +
            (args[args.length - 1] || '') +
            "': Operation not permitted"
        );
      default:
        return undefined;
    }
  },
};

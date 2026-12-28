import { buildFs } from '../kit';

const PORT_NAMES = { 80: 'http', 22: 'ssh', 8080: 'http-alt', 9100: 'jetdirect' };

function listeners(s) {
  const rows = [];
  rows.push({ port: 22, bind: '0.0.0.0', name: 'sshd', pid: 701, fd: 3, user: 'root' });
  if (s.nginxUp)
    rows.push({ port: 80, bind: '0.0.0.0', name: 'nginx', pid: 812, fd: 6, user: 'root' });
  if (s.rogueAlive)
    rows.push({ port: 8080, bind: '0.0.0.0', name: 'python3', pid: 4417, fd: 3, user: 'deploy' });
  else if (s.apiUp)
    rows.push({
      port: 8080,
      bind: '0.0.0.0',
      name: 'docker-proxy',
      pid: 5120,
      fd: 4,
      user: 'root',
    });
  rows.push({ port: 9100, bind: '*', name: 'node_exporter', pid: 655, fd: 3, user: 'nodeexp' });
  return rows.sort((a, b) => a.port - b.port);
}

function killPids(ctx, pids) {
  const { s, state } = ctx;
  const errs = [];
  for (const pid of pids) {
    const p = state.procs.find((x) => x.pid === pid);
    if (!p) {
      errs.push('bash: kill: (' + pid + ') - No such process');
      continue;
    }
    if (pid === 1 || pid === 701 || pid === 902) {
      errs.push('bash: kill: (' + pid + ') - Operation not permitted');
      continue;
    }
    if (pid === 4417) {
      s.rogueAlive = false;
      ctx.mark('diagnose');
      ctx.mark('isolate');
    } else if (pid === 812 || pid === 813) {
      s.nginxUp = false;
      state.procs = state.procs.filter((x) => x.pid !== 812 && x.pid !== 813);
      ctx.penalize(150, 'you killed nginx — the edge proxy is now down (connection refused)');
      continue;
    } else if (pid === 5120) {
      s.apiUp = false;
    }
    state.procs = state.procs.filter((x) => x.pid !== pid);
  }
  return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
}

function startApi(ctx, style) {
  const { s, state } = ctx;
  if (s.apiUp) return ctx.ok(style === 'docker' ? 'checkout-api' : '');
  if (s.rogueAlive) {
    ctx.mark('diagnose');
    if (style === 'docker') {
      return ctx.fail(
        'Error response from daemon: driver failed programming external connectivity on endpoint checkout-api (3f9a1c7be2d4): Bind for 0.0.0.0:8080 failed: port is already allocated\nError: failed to start containers: checkout-api'
      );
    }
    if (style === 'compose') {
      return {
        out: '[+] Running 0/1\n ⠋ Container checkout-api  Starting',
        err: 'Error response from daemon: driver failed programming external connectivity on endpoint checkout-api (3f9a1c7be2d4): Bind for 0.0.0.0:8080 failed: port is already allocated',
        code: 1,
      };
    }
    return ctx.fail(
      'Job for checkout-api.service failed because the control process exited with error code.\nSee "systemctl status checkout-api.service" and "journalctl -xeu checkout-api.service" for details.'
    );
  }
  s.apiUp = true;
  state.procs.push({
    pid: 5120,
    ppid: 902,
    user: 'root',
    cpu: 0.1,
    mem: 0.0,
    cmd: '/usr/bin/docker-proxy -proto tcp -host-ip 0.0.0.0 -host-port 8080 -container-ip 172.18.0.2 -container-port 8080',
    start: '10:07',
    time: '0:00',
  });
  if (style === 'docker') return ctx.ok('checkout-api');
  if (style === 'compose') return ctx.ok('[+] Running 1/1\n ✔ Container checkout-api  Started');
  return ctx.ok('');
}

const JOURNAL = [
  'Mar 14 10:05:41 web-prod-01 systemd[1]: Starting Checkout API (docker compose)...',
  'Mar 14 10:05:42 web-prod-01 dockerd[902]: time="2025-03-14T10:05:42Z" level=error msg="failed to bind host port 0.0.0.0:8080/tcp: listen tcp4 0.0.0.0:8080: bind: address already in use"',
  'Mar 14 10:05:42 web-prod-01 docker[5071]: Error response from daemon: driver failed programming external connectivity on endpoint checkout-api: Bind for 0.0.0.0:8080 failed: port is already allocated',
  'Mar 14 10:05:42 web-prod-01 systemd[1]: checkout-api.service: Main process exited, code=exited, status=1/FAILURE',
  "Mar 14 10:05:42 web-prod-01 systemd[1]: checkout-api.service: Failed with result 'exit-code'.",
  'Mar 14 10:05:52 web-prod-01 systemd[1]: checkout-api.service: Scheduled restart job, restart counter is at 37.',
].join('\n');

export default {
  id: 'port-conflict',
  number: 1,
  title: 'Checkout API Returning 502',
  tagline: 'nginx is up. The upstream is not. Someone is squatting on :8080.',
  severity: 'SEV-1',
  difficulty: 'Warm-up',
  tags: ['ss', 'lsof', 'kill', 'docker', 'curl'],
  parSeconds: 150,
  parCommands: 8,
  slaSeconds: 600,
  supports: [
    'ss',
    'netstat',
    'lsof',
    'fuser',
    'kill',
    'pkill',
    'curl',
    'docker',
    'docker-compose',
    'systemctl',
    'journalctl',
  ],
  intro: [
    '!!🚨 PAGE  SEV-1  checkout-api → HTTP 502 on web-prod-01',
    'Customers cannot pay. nginx answers, but the upstream on 127.0.0.1:8080 is dead and crash-looping.',
    'Objective: diagnose → isolate → fix → verify. Type "help" for the shell.',
  ],
  objectives: [
    {
      key: 'diagnose',
      label: 'Diagnose',
      desc: 'Confirm the 502 and read why checkout-api will not start.',
    },
    { key: 'isolate', label: 'Isolate', desc: 'Find exactly which PID owns :8080.' },
    {
      key: 'fix',
      label: 'Fix',
      desc: 'Free the port without collateral damage, then restart the service.',
    },
    {
      key: 'verify',
      label: 'Verify',
      desc: 'Prove the health endpoint returns 200 through nginx.',
    },
  ],
  hints: [
    'The 502 comes from nginx; the failure is upstream. Read why checkout-api cannot start — and ask the kernel who is listening on 8080 (ss -tulpn or lsof -i :8080).',
    'A stale `python3 -m http.server 8080` (pid 4417, user deploy) owns the port. Stop that PID — not nginx.',
    'kill 4417 → docker compose up -d (or systemctl restart checkout-api) → curl -i localhost/health',
  ],
  links: {
    errors: [
      { slug: 'err-docker-port-already-allocated', label: 'Docker: port is already allocated' },
      { slug: 'err-address-already-in-use', label: 'Address already in use' },
    ],
    commands: [
      { slug: 'ss', label: 'ss' },
      { slug: 'lsof', label: 'lsof' },
      { slug: 'kill', label: 'kill' },
      { slug: 'curl', label: 'curl' },
      { slug: 'docker', label: 'docker' },
    ],
  },
  palette: {
    commands: [
      'curl -i localhost/health',
      'ss -tulpn',
      'ps aux',
      'docker ps -a',
      'systemctl status checkout-api',
      'journalctl -u checkout-api -n 20',
      'lsof -i :8080',
      'docker compose up -d',
      'systemctl restart checkout-api',
    ],
    tokens: [
      'sudo',
      'kill',
      'kill -9',
      'docker',
      'systemctl',
      'restart',
      'status',
      'curl -i',
      'localhost',
      'localhost:8080',
      '/health',
      '|',
      'grep',
      '8080',
      'checkout-api',
      '&&',
    ],
  },
  postmortem: {
    rootCause:
      "A stale debug `python3 -m http.server 8080` (pid 4417, left running by a deploy session) held :8080, so checkout-api's container could not bind and nginx served 502.",
    fix: 'Identified the owner with ss/lsof, killed only PID 4417, restarted checkout-api and confirmed 200 on /health through nginx.',
  },
  init() {
    return {
      user: 'sre',
      host: 'web-prod-01',
      home: '/home/sre',
      cwd: '/home/sre',
      fs: buildFs({
        '/home': { dir: true },
        '/home/sre': { dir: true, o: 'sre' },
        '/home/sre/runbook.md': {
          c: '# checkout-api\n- runs as docker container `checkout-api` (compose file: /opt/checkout-api/docker-compose.yml)\n- supervised by systemd unit checkout-api.service\n- nginx proxies :80 -> 127.0.0.1:8080\n- health: GET /health',
          o: 'sre',
        },
        '/opt/checkout-api': { dir: true },
        '/opt/checkout-api/docker-compose.yml':
          'services:\n  checkout-api:\n    image: registry.internal/checkout-api:2.14.1\n    container_name: checkout-api\n    ports:\n      - "8080:8080"\n    restart: unless-stopped',
        '/opt/checkout-api/.env': 'PORT=8080\nDB_HOST=db-prod-01\nLOG_LEVEL=info',
        '/etc/nginx/nginx.conf':
          'http {\n  upstream checkout { server 127.0.0.1:8080; }\n  server {\n    listen 80;\n    location / { proxy_pass http://checkout; }\n  }\n}',
        '/var/log/nginx/error.log':
          '2025/03/14 10:03:02 [error] 813#813: *4211 connect() failed (111: Connection refused) while connecting to upstream, client: 10.0.4.17, server: _, request: "GET /health HTTP/1.1", upstream: "http://127.0.0.1:8080/health"\n2025/03/14 10:03:04 [error] 813#813: *4213 connect() failed (111: Connection refused) while connecting to upstream, client: 10.0.4.22, server: _, request: "POST /api/checkout HTTP/1.1", upstream: "http://127.0.0.1:8080/api/checkout"',
        '/tmp/debug-http.log': {
          c: 'Serving HTTP on 0.0.0.0 port 8080 (http://0.0.0.0:8080/) ...\n10.0.9.3 - - [05/Mar/2025 14:21:09] "GET /debug-dump.sql HTTP/1.1" 200 -',
          o: 'deploy',
        },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0.0, mem: 0.1, cmd: '/sbin/init', start: 'Feb01', stat: 'Ss' },
        {
          pid: 655,
          user: 'nodeexp',
          cpu: 0.1,
          mem: 0.2,
          cmd: '/usr/bin/node_exporter',
          start: 'Feb01',
          stat: 'Ssl',
        },
        {
          pid: 701,
          user: 'root',
          cpu: 0.0,
          mem: 0.1,
          cmd: 'sshd: /usr/sbin/sshd -D',
          start: 'Feb01',
          stat: 'Ss',
        },
        {
          pid: 812,
          user: 'root',
          cpu: 0.0,
          mem: 0.3,
          cmd: 'nginx: master process /usr/sbin/nginx -g daemon on;',
          start: 'Feb01',
          stat: 'Ss',
        },
        {
          pid: 813,
          ppid: 812,
          user: 'www-data',
          cpu: 0.4,
          mem: 0.5,
          cmd: 'nginx: worker process',
          start: 'Feb01',
          stat: 'S',
        },
        {
          pid: 902,
          user: 'root',
          cpu: 0.6,
          mem: 1.4,
          cmd: '/usr/bin/dockerd -H fd://',
          start: 'Feb01',
          stat: 'Ssl',
        },
        {
          pid: 1204,
          user: 'sre',
          cpu: 0.0,
          mem: 0.1,
          cmd: '-bash',
          start: '10:01',
          stat: 'Ss',
          tty: 'pts/0',
        },
        {
          pid: 4417,
          user: 'deploy',
          cpu: 0.2,
          mem: 0.4,
          cmd: 'python3 -m http.server 8080',
          start: 'Mar05',
          stat: 'S',
        },
      ],
      s: { rogueAlive: true, apiUp: false, nginxUp: true },
    };
  },
  metrics(state) {
    const s = state.s;
    const up = s.apiUp && s.nginxUp;
    return {
      errorRate: up ? 0.2 : s.nginxUp ? 98.7 : 100,
      p99: up ? 142 : 30000,
      cpu: up ? 24 : s.rogueAlive ? 38 : 31,
      ram: up ? 58 : 61,
      disk: 48,
    };
  },
  onRead(ctx, path) {
    if (path === '/var/log/nginx/error.log' || path === '/tmp/debug-http.log') ctx.mark('diagnose');
  },
  afterCommand(ctx) {
    const s = ctx.s;
    if (!s.rogueAlive && s.apiUp && s.nginxUp) ctx.mark('fix');
  },
  handle(ctx) {
    const { cmd, args, s, state } = ctx;
    switch (cmd) {
      case 'ss':
      case 'netstat': {
        const { flags } = ctx.parse();
        const withProc = flags.has('p');
        const rows = listeners(s);
        ctx.mark('diagnose');
        if (withProc && rows.some((r) => r.port === 8080)) ctx.mark('isolate');
        if (cmd === 'ss') {
          const head = [
            'Netid',
            'State',
            'Recv-Q',
            'Send-Q',
            'Local Address:Port',
            'Peer Address:Port',
          ];
          if (withProc) head.push('Process');
          const body = rows.map((r) => {
            const base = [
              'tcp',
              'LISTEN',
              0,
              r.port === 80 ? 511 : 128,
              r.bind + ':' + r.port,
              '0.0.0.0:*',
            ];
            if (withProc) base.push('users:(("' + r.name + '",pid=' + r.pid + ',fd=' + r.fd + '))');
            return base;
          });
          return ctx.ok(ctx.table([head, ...body]));
        }
        const head = ['Proto', 'Recv-Q', 'Send-Q', 'Local Address', 'Foreign Address', 'State'];
        if (withProc) head.push('PID/Program name');
        const body = rows.map((r) => {
          const base = ['tcp', 0, 0, r.bind + ':' + r.port, '0.0.0.0:*', 'LISTEN'];
          if (withProc) base.push(r.pid + '/' + r.name);
          return base;
        });
        return ctx.ok('Active Internet connections (only servers)\n' + ctx.table([head, ...body]));
      }
      case 'lsof': {
        const portArg = args.map((a) => a.match(/:(\d+)$/)).find(Boolean);
        const port = portArg ? Number(portArg[1]) : null;
        const { flags } = ctx.parse();
        let rows = listeners(s);
        if (port) rows = rows.filter((r) => r.port === port);
        if (!rows.length) return ctx.ok('');
        if (rows.some((r) => r.port === 8080)) {
          ctx.mark('diagnose');
          ctx.mark('isolate');
        }
        if (flags.has('t')) return ctx.ok(rows.map((r) => r.pid).join('\n'));
        const numeric = flags.has('P');
        const body = rows.map((r) => [
          r.name,
          r.pid,
          r.user,
          r.fd + 'u',
          'IPv4',
          88000 + r.pid,
          '0t0',
          'TCP',
          (r.bind === '*' ? '*' : '*') +
            ':' +
            (numeric ? r.port : PORT_NAMES[r.port] || r.port) +
            ' (LISTEN)',
        ]);
        return ctx.ok(
          ctx.table([
            ['COMMAND', 'PID', 'USER', 'FD', 'TYPE', 'DEVICE', 'SIZE/OFF', 'NODE', 'NAME'],
            ...body,
          ])
        );
      }
      case 'fuser': {
        const target = args.find((a) => /^\d+\/tcp$/.test(a));
        const kill = args.includes('-k');
        if (!target) return ctx.fail('Usage: fuser [-k] PORT/tcp');
        const port = Number(target.split('/')[0]);
        const row = listeners(s).find((r) => r.port === port);
        if (!row) return ctx.ok('');
        if (kill) {
          const res = killPids(ctx, [row.pid]);
          return { out: target + ':             ' + row.pid, err: res.err, code: res.code };
        }
        if (port === 8080) {
          ctx.mark('diagnose');
          ctx.mark('isolate');
        }
        return ctx.ok(target + ':             ' + row.pid);
      }
      case 'kill': {
        const pids = [];
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === '-s') {
            i += 1;
            continue;
          }
          if (/^\d+$/.test(args[i])) pids.push(Number(args[i]));
        }
        if (!pids.length)
          return ctx.fail(
            'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]',
            2
          );
        return killPids(ctx, pids);
      }
      case 'pkill':
      case 'killall': {
        const { flags, pos } = ctx.parse();
        const pat = pos[0];
        if (!pat) return ctx.fail(cmd + ': no process specified', 1);
        const hits = state.procs.filter(
          (p) =>
            (flags.has('f')
              ? p.cmd
              : p.cmd.split(' ')[0].replace(/^.*\//, '').replace(/:$/, '')
            ).includes(pat) && p.pid !== 1204
        );
        if (!hits.length) return ctx.fail(cmd === 'killall' ? pat + ': no process found' : '', 1);
        return killPids(
          ctx,
          hits.map((p) => p.pid)
        );
      }
      case 'curl': {
        const c = ctx.curl();
        if (c.error) return ctx.fail(c.error, 2);
        if (!['localhost', '127.0.0.1', 'web-prod-01', '0.0.0.0'].includes(c.host))
          return ctx.fail('curl: (6) Could not resolve host: ' + c.host, 6);
        const date = ctx.clock().toUTCString();
        if (c.port === 80) {
          if (!s.nginxUp)
            return ctx.fail(
              'curl: (7) Failed to connect to ' +
                c.host +
                ' port 80 after 0 ms: Connection refused',
              7
            );
          if (!s.apiUp) {
            ctx.mark('diagnose');
            return ctx.http(c, {
              status: 502,
              text: 'Bad Gateway',
              headers: {
                Server: 'nginx/1.24.0',
                Date: date,
                'Content-Type': 'text/html',
                'Content-Length': 166,
                Connection: 'keep-alive',
              },
              body: '<html>\n<head><title>502 Bad Gateway</title></head>\n<body>\n<center><h1>502 Bad Gateway</h1></center>\n<hr><center>nginx/1.24.0</center>\n</body>\n</html>',
            });
          }
          ctx.mark('verify');
          return ctx.http(c, {
            status: 200,
            text: 'OK',
            headers: {
              Server: 'nginx/1.24.0',
              Date: date,
              'Content-Type': 'application/json',
              'Content-Length': 71,
              Connection: 'keep-alive',
            },
            body: '{"status":"ok","service":"checkout-api","version":"2.14.1","db":"up"}',
          });
        }
        if (c.port === 8080) {
          if (s.rogueAlive) {
            ctx.mark('diagnose');
            const root = c.path === '/' || c.path === '';
            return ctx.http(
              c,
              root
                ? {
                    status: 200,
                    text: 'OK',
                    headers: {
                      Server: 'SimpleHTTP/0.6 Python/3.10.12',
                      Date: date,
                      'Content-type': 'text/html; charset=utf-8',
                    },
                    body: '<!DOCTYPE HTML>\n<html lang="en">\n<head><title>Directory listing for /</title></head>\n<body>\n<h1>Directory listing for /</h1>\n<hr>\n<ul>\n<li><a href="debug-dump.sql">debug-dump.sql</a></li>\n</ul>\n<hr>\n</body>\n</html>',
                  }
                : {
                    status: 404,
                    text: 'File not found',
                    headers: {
                      Server: 'SimpleHTTP/0.6 Python/3.10.12',
                      Date: date,
                      'Content-Type': 'text/html;charset=utf-8',
                    },
                    body: '<!DOCTYPE HTML>\n<html lang="en">\n<head><title>Error response</title></head>\n<body>\n<h1>Error response</h1>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n</body>\n</html>',
                  }
            );
          }
          if (!s.apiUp)
            return ctx.fail(
              'curl: (7) Failed to connect to ' +
                c.host +
                ' port 8080 after 0 ms: Connection refused',
              7
            );
          if (s.nginxUp) ctx.mark('verify');
          return ctx.http(c, {
            status: 200,
            text: 'OK',
            headers: { 'Content-Type': 'application/json', Date: date },
            body: '{"status":"ok","service":"checkout-api","version":"2.14.1","db":"up"}',
          });
        }
        return ctx.fail(
          'curl: (7) Failed to connect to ' +
            c.host +
            ' port ' +
            c.port +
            ' after 0 ms: Connection refused',
          7
        );
      }
      case 'systemctl': {
        const sub = args.find((a) => !a.startsWith('-'));
        const unit = (args.filter((a) => !a.startsWith('-'))[1] || '').replace(/\.service$/, '');
        if (!sub) return ctx.fail('systemctl: missing command');
        if (unit === 'nginx') {
          if (sub === 'restart' || sub === 'start' || sub === 'reload') {
            if (!s.nginxUp) {
              s.nginxUp = true;
              state.procs.push({
                pid: 5201,
                user: 'root',
                cpu: 0,
                mem: 0.3,
                cmd: 'nginx: master process /usr/sbin/nginx -g daemon on;',
                start: '10:06',
                stat: 'Ss',
              });
            }
            return ctx.ok('');
          }
          if (sub === 'status')
            return ctx.ok(
              '● nginx.service - A high performance web server\n     Active: ' +
                (s.nginxUp ? 'active (running)' : 'inactive (dead)') +
                ' since Sat 2025-02-01 03:12:07 UTC'
            );
          if (sub === 'is-active')
            return { out: s.nginxUp ? 'active' : 'inactive', err: '', code: s.nginxUp ? 0 : 3 };
          return ctx.ok('');
        }
        if (unit === 'checkout-api') {
          if (sub === 'status') {
            ctx.mark('diagnose');
            if (s.apiUp) {
              return ctx.ok(
                '● checkout-api.service - Checkout API (docker compose)\n     Loaded: loaded (/etc/systemd/system/checkout-api.service; enabled)\n     Active: active (running) since Fri 2025-03-14 10:07:12 UTC; 4s ago\n   Main PID: 5090 (docker)\n\nMar 14 10:07:12 web-prod-01 docker[5090]: checkout-api  | listening on :8080'
              );
            }
            return ctx.ok(
              '● checkout-api.service - Checkout API (docker compose)\n     Loaded: loaded (/etc/systemd/system/checkout-api.service; enabled)\n     Active: activating (auto-restart) (Result: exit-code) since Fri 2025-03-14 10:05:42 UTC; 3s ago\n    Process: 5071 ExecStart=/usr/bin/docker compose up (code=exited, status=1/FAILURE)\n   Main PID: 5071 (code=exited, status=1/FAILURE)\n\n' +
                JOURNAL.split('\n').slice(1, 4).join('\n')
            );
          }
          if (sub === 'restart' || sub === 'start') return startApi(ctx, 'systemd');
          if (sub === 'stop') {
            s.apiUp = false;
            state.procs = state.procs.filter((p) => p.pid !== 5120);
            return ctx.ok('');
          }
          if (sub === 'is-active')
            return { out: s.apiUp ? 'active' : 'activating', err: '', code: s.apiUp ? 0 : 3 };
          return ctx.ok('');
        }
        if (sub === 'list-units' || sub === 'list-unit-files')
          return ctx.ok('checkout-api.service  nginx.service  docker.service');
        return ctx.fail('Unit ' + (unit || '(none)') + '.service could not be found.', 5);
      }
      case 'journalctl': {
        if (args.join(' ').includes('checkout-api') || args.length === 0 || args.includes('-xe')) {
          ctx.mark('diagnose');
          return ctx.ok(JOURNAL);
        }
        return ctx.ok('-- No entries --');
      }
      case 'docker':
      case 'docker-compose': {
        const argv = cmd === 'docker-compose' ? ['compose', ...args] : args;
        const sub = argv[0];
        const rest = argv.slice(1);
        if (sub === 'ps') {
          const all = rest.includes('-a') || rest.includes('--all');
          const head = ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'];
          const rows = [
            [
              'b71e0c93a5d2',
              'redis:7-alpine',
              '"docker-entrypoint.s…"',
              '5 weeks ago',
              'Up 5 weeks',
              '6379/tcp',
              'redis-cache',
            ],
          ];
          if (s.apiUp)
            rows.unshift([
              '3f9a1c7be2d4',
              'registry.internal/checkout-api:2.14.1',
              '"node server.js"',
              '2 weeks ago',
              'Up 6 seconds',
              '0.0.0.0:8080->8080/tcp',
              'checkout-api',
            ]);
          else if (all)
            rows.unshift([
              '3f9a1c7be2d4',
              'registry.internal/checkout-api:2.14.1',
              '"node server.js"',
              '2 weeks ago',
              'Exited (128) 12 seconds ago',
              '',
              'checkout-api',
            ]);
          if (!s.apiUp) ctx.mark('diagnose');
          return ctx.ok(ctx.table([head, ...rows], 3));
        }
        if (sub === 'logs') {
          if (!rest.includes('checkout-api'))
            return ctx.fail(
              'Error response from daemon: No such container: ' +
                (rest.find((a) => !a.startsWith('-')) || '')
            );
          if (s.apiUp)
            return ctx.ok(
              '2025-03-14T10:07:12Z INFO  checkout-api 2.14.1 listening on :8080\n2025-03-14T10:07:13Z INFO  db pool ready (20)'
            );
          ctx.mark('diagnose');
          return ctx.ok(
            '2025-03-14T10:05:42Z ERROR failed to start: listen tcp 0.0.0.0:8080: bind: address already in use\n2025-03-14T10:05:42Z FATAL exiting with status 1'
          );
        }
        if (sub === 'start' || sub === 'restart') {
          if (!rest.includes('checkout-api'))
            return ctx.fail('Error response from daemon: No such container: ' + (rest[0] || ''));
          return startApi(ctx, 'docker');
        }
        if (sub === 'stop') {
          s.apiUp = false;
          state.procs = state.procs.filter((p) => p.pid !== 5120);
          return ctx.ok('checkout-api');
        }
        if (sub === 'compose') {
          const csub = rest[0];
          if (csub === 'up') return startApi(ctx, 'compose');
          if (csub === 'restart') return startApi(ctx, 'compose');
          if (csub === 'ps')
            return ctx.ok(
              s.apiUp
                ? 'NAME           IMAGE                                   STATUS\ncheckout-api   registry.internal/checkout-api:2.14.1   Up 6 seconds'
                : 'NAME   IMAGE   COMMAND   SERVICE   CREATED   STATUS   PORTS'
            );
          if (csub === 'logs') return GENERIC_DOCKER_LOGS(ctx);
          return ctx.ok('');
        }
        return ctx.fail(
          "docker: '" +
            (sub || '') +
            "' is not simulated in this sandbox. Try: ps, logs, start, restart, compose up -d"
        );
      }
      default:
        return undefined;
    }
  },
};

function GENERIC_DOCKER_LOGS(ctx) {
  if (ctx.s.apiUp) return ctx.ok('checkout-api  | listening on :8080');
  ctx.mark('diagnose');
  return ctx.ok('checkout-api  | ERROR listen tcp 0.0.0.0:8080: bind: address already in use');
}

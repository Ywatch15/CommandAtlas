import { buildIncidentScenario } from './factory.js';

export const NETWORKING_SCENARIOS = [
  buildIncidentScenario({
    id: 'ssl-cert-mismatch',
    number: 12,
    title: 'TLS Certificate Hostname Mismatch',
    tagline: 'Clients reject https://api.acme.dev because cert SAN only lists *.staging.acme.dev.',
    severity: 'SEV-1',
    difficulty: 'Standard',
    host: 'edge-proxy-01',
    tags: ['openssl', 'curl', 'systemctl'],
    supports: ['openssl', 'curl', 'systemctl', 'ls', 'cp'],
    intro: [
      '!!🚨 PAGE  SEV-1  https://api.acme.dev failing TLS verification',
      'All browsers and API SDKs abort handshake with certificate name mismatch.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm the TLS failure with `curl -I https://api.acme.dev`.',
      isolate: 'Inspect the live certificate SANs using `openssl s_client`.',
      fix: 'Swap in the valid prod certificate and reload nginx.',
      verify: 'Confirm `curl -I https://api.acme.dev` returns HTTP/2 200.',
    },
    hints: [
      'Run `curl -I https://api.acme.dev`.',
      'Run `openssl s_client -connect api.acme.dev:443 -servername api.acme.dev` to see the CN/SAN.',
      'Run `sudo cp /etc/ssl/prod.crt /etc/nginx/tls/active.crt && sudo systemctl reload nginx`.',
    ],
    links: {
      errors: [{ slug: 'err-net-ssl-cert-name-mismatch', label: 'TLS: cert name mismatch' }],
      commands: [
        { slug: 'openssl', label: 'openssl' },
        { slug: 'curl', label: 'curl' },
        { slug: 'systemctl', label: 'systemctl' },
      ],
    },
    palette: {
      commands: [
        'curl -I https://api.acme.dev',
        'openssl s_client -connect api.acme.dev:443 -servername api.acme.dev',
        'ls -la /etc/ssl/',
        'sudo cp /etc/ssl/prod.crt /etc/nginx/tls/active.crt',
        'sudo systemctl reload nginx',
      ],
    },
    postmortem: {
      rootCause:
        'A deployment copied the staging wildcard certificate into `/etc/nginx/tls/active.crt`.',
      fix: 'Restored `/etc/ssl/prod.crt`, reloaded nginx gracefully, and verified TLS handshake returned 200.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['curl -i https://api.acme.dev', 'curl https://api.acme.dev'],
        fail: true,
        out: "curl: (60) SSL: no alternative certificate subject name matches target host name 'api.acme.dev'",
        afterFixOut: 'HTTP/2 200\nserver: nginx\nstrict-transport-security: max-age=31536000',
      },
      {
        stage: 'isolate',
        match: ['openssl s_client', 'openssl x509', 'ls -la /etc/ssl'],
        out: 'subject=CN = *.staging.acme.dev\nX509v3 Subject Alternative Name: DNS:*.staging.acme.dev\nAvailable cert: /etc/ssl/prod.crt (CN=api.acme.dev)',
        afterFixOut: 'subject=CN = api.acme.dev\nVerify return code: 0 (ok)',
      },
      {
        stage: 'fix',
        match: ['cp /etc/ssl/prod.crt', 'systemctl reload nginx', 'systemctl restart nginx'],
        out: 'Installed prod.crt and reloaded nginx cleanly.',
      },
      {
        stage: 'verify',
        match: ['curl -i https://api.acme.dev', 'openssl s_client'],
        beforeFixOut:
          "curl: (60) SSL: no alternative certificate subject name matches target host name 'api.acme.dev'",
        afterFixOut: 'HTTP/2 200 — TLS verified cleanly (return code 0)',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'dns-nxdomain-resolv',
    number: 13,
    title: 'DNS NXDOMAIN Outage (/etc/resolv.conf)',
    tagline: 'App workers fail every external lookup after an invalid nameserver edit.',
    severity: 'SEV-1',
    difficulty: 'Warm-up',
    host: 'app-node-03',
    tags: ['dig', 'cat', 'curl'],
    supports: ['dig', 'nslookup', 'cat', 'curl', 'cp', 'sudo'],
    intro: [
      '!!🚨 PAGE  SEV-1  all outbound DNS returning NXDOMAIN on app-node-03',
      'Payment webhooks and S3 uploads are failing to resolve hostnames.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Test resolution with `dig api.stripe.com`.',
      isolate: 'Read `/etc/resolv.conf` to spot the broken nameserver IP.',
      fix: 'Restore the healthy nameserver config from `/etc/resolv.conf.bak`.',
      verify: 'Confirm `dig api.stripe.com` returns NOERROR with A records.',
    },
    hints: [
      'Run `dig api.stripe.com`.',
      'Run `cat /etc/resolv.conf`.',
      'Run `sudo cp /etc/resolv.conf.bak /etc/resolv.conf` then verify `dig api.stripe.com`.',
    ],
    links: {
      errors: [{ slug: 'err-net-dns-nxdomain', label: 'DNS: NXDOMAIN' }],
      commands: [
        { slug: 'dig', label: 'dig' },
        { slug: 'nslookup', label: 'nslookup' },
        { slug: 'curl', label: 'curl' },
      ],
    },
    palette: {
      commands: [
        'dig api.stripe.com',
        'cat /etc/resolv.conf',
        'sudo cp /etc/resolv.conf.bak /etc/resolv.conf',
        'curl -I https://api.stripe.com',
      ],
    },
    postmortem: {
      rootCause:
        'A typo pointed `/etc/resolv.conf` to retired resolver `10.99.99.99` instead of `10.0.0.2`.',
      fix: 'Restored `/etc/resolv.conf.bak` and confirmed NOERROR responses with `dig`.',
    },
    fs: {
      '/etc/resolv.conf': 'nameserver 10.99.99.99 # retired lab dns\n',
      '/etc/resolv.conf.bak': 'nameserver 10.0.0.2\nsearch prod.internal\n',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['dig ', 'nslookup '],
        fail: true,
        out: ';; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 4821\n;; SERVER: 10.99.99.99#53',
        afterFixOut:
          ';; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 5112\napi.stripe.com.  60  IN  A  54.187.205.235',
      },
      {
        stage: 'isolate',
        match: ['cat /etc/resolv.conf'],
        out: 'nameserver 10.99.99.99 # retired lab dns\nBackup available: /etc/resolv.conf.bak (nameserver 10.0.0.2)',
        afterFixOut: 'nameserver 10.0.0.2\nsearch prod.internal',
      },
      {
        stage: 'fix',
        match: ['cp /etc/resolv.conf.bak', '10.0.0.2'],
        out: 'Restored /etc/resolv.conf -> nameserver 10.0.0.2',
      },
      {
        stage: 'verify',
        match: ['curl -i https://api.stripe.com', 'dig '],
        beforeFixOut: 'curl: (6) Could not resolve host: api.stripe.com',
        afterFixOut: 'HTTP/2 200 (DNS resolved in 4ms)',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'firewall-blocking-5432',
    number: 14,
    title: 'UFW Silently Dropping DB Port 5432',
    tagline: 'App servers time out reaching Postgres primary after security hardening.',
    severity: 'SEV-1',
    difficulty: 'Standard',
    host: 'db-prod-01',
    tags: ['ufw', 'nc', 'ss', 'iptables'],
    supports: ['ufw', 'iptables', 'nc', 'ss', 'curl'],
    intro: [
      '!!🚨 PAGE  SEV-1  connections to db-prod-01:5432 timing out',
      'Postgres itself is healthy locally, but remote app subnets hang until timeout.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm port 5432 is listening on db-prod-01 with `ss -tulpn`.',
      isolate: 'Inspect `sudo ufw status numbered` to find the missing allow rule.',
      fix: 'Allow TCP 5432 from `10.0.1.0/24` via `sudo ufw allow`.',
      verify: 'Confirm `nc -zv 10.0.1.10 5432` succeeds.',
    },
    hints: [
      'Run `ss -tulpn` to confirm Postgres is actually bound on 0.0.0.0:5432.',
      'Run `sudo ufw status numbered`.',
      'Run `sudo ufw allow from 10.0.1.0/24 to any port 5432 proto tcp`.',
    ],
    links: {
      errors: [{ slug: 'err-net-connection-timed-out', label: 'Network: connection timed out' }],
      commands: [
        { slug: 'ufw', label: 'ufw' },
        { slug: 'nc', label: 'nc' },
        { slug: 'ss', label: 'ss' },
      ],
    },
    palette: {
      commands: [
        'ss -tulpn',
        'sudo ufw status numbered',
        'sudo ufw allow from 10.0.1.0/24 to any port 5432 proto tcp',
        'nc -zv 10.0.1.10 5432',
      ],
    },
    postmortem: {
      rootCause:
        'Default-deny UFW policy dropped inbound TCP/5432 packets from app subnet `10.0.1.0/24`.',
      fix: 'Added a scoped UFW allow rule strictly for `10.0.1.0/24` to port 5432/tcp and verified connectivity with `nc`.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['ss -tulpn'],
        out: 'LISTEN 0 244 0.0.0.0:5432 0.0.0.0:* users:(("postgres",pid=1142,fd=6))',
      },
      {
        stage: 'isolate',
        match: ['ufw status', 'iptables -l', 'iptables -nvl'],
        out: 'Status: active\nDefault: deny (incoming), allow (outgoing)\n[ 1] 22/tcp   ALLOW IN   Anywhere\n# 5432/tcp is NOT allowed from 10.0.1.0/24',
        afterFixOut:
          'Status: active\n[ 1] 22/tcp   ALLOW IN   Anywhere\n[ 2] 5432/tcp ALLOW IN   10.0.1.0/24',
      },
      {
        stage: 'fix',
        match: ['ufw allow', 'iptables -a input'],
        out: 'Rule added for 5432/tcp from 10.0.1.0/24',
      },
      {
        stage: 'verify',
        match: ['nc -zv', 'nc '],
        beforeFixOut:
          'nc: connect to 10.0.1.10 port 5432 (tcp) timed out: Operation now in progress',
        afterFixOut: 'Connection to 10.0.1.10 5432 port [tcp/postgresql] succeeded!',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'upstream-reset-by-peer',
    number: 15,
    title: 'Connection Reset by Peer on Upstream',
    tagline:
      'Nginx emits 502 due to mismatched keepalive timeout and saturated worker connections.',
    severity: 'SEV-2',
    difficulty: 'Senior',
    host: 'edge-lb-02',
    tags: ['ss', 'journalctl', 'systemctl', 'curl'],
    supports: ['ss', 'journalctl', 'systemctl', 'curl', 'sed'],
    intro: [
      '!!🚨 PAGE  SEV-2  intermittent TCP RST (ECONNRESET) between nginx and app pool',
      '18% of POST requests return 502 during bursts.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Confirm errors in `journalctl -u nginx`.',
      isolate: 'Inspect socket states with `ss -s` to confirm TIME_WAIT / reset spike.',
      fix: 'Reload tuned worker_connections & keepalive config via `sudo systemctl reload nginx`.',
      verify: 'Run `curl -i http://localhost/api/ping` and confirm 200 OK.',
    },
    hints: [
      'Run `journalctl -u nginx -n 20`.',
      'Run `ss -s` to inspect TCP socket counts.',
      'Run `sudo systemctl reload nginx` after applying the tuned keepalive timeout, then verify with `curl -i http://localhost/api/ping`.',
    ],
    links: {
      errors: [{ slug: 'err-net-reset-by-peer', label: 'Network: connection reset by peer' }],
      commands: [
        { slug: 'ss', label: 'ss' },
        { slug: 'journalctl', label: 'journalctl' },
        { slug: 'systemctl', label: 'systemctl' },
      ],
    },
    palette: {
      commands: [
        'journalctl -u nginx -n 20',
        'ss -s',
        'sudo systemctl reload nginx',
        'curl -i http://localhost/api/ping',
      ],
    },
    postmortem: {
      rootCause:
        'Nginx keepalive timeout (65s) exceeded upstream Node keepAliveTimeout (5s), causing TCP RST races.',
      fix: 'Reloaded nginx with aligned upstream keepalive settings and verified stable 200 responses.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['journalctl'],
        out: 'recv() failed (104: Connection reset by peer) while reading response header from upstream',
        afterFixOut: 'nginx reloaded cleanly — zero upstream RST errors in last 60s',
      },
      {
        stage: 'isolate',
        match: ['ss -s', 'ss -ant'],
        out: 'TCP:   14820 (estab 920, closed 4100, orphaned 38, timewait 9760)',
        afterFixOut: 'TCP:   1840 (estab 910, closed 12, orphaned 0, timewait 918)',
      },
      {
        stage: 'fix',
        match: ['systemctl reload nginx', 'systemctl restart nginx'],
        out: 'Reloaded nginx with aligned upstream keepalive_timeout.',
      },
      {
        stage: 'verify',
        match: ['curl -i', 'curl http'],
        beforeFixOut: 'curl: (56) Recv failure: Connection reset by peer',
        afterFixOut: 'HTTP/1.1 200 OK {"status":"ok"}',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'unreachable-subnet-route',
    number: 16,
    title: 'Missing Route to Private VPC Subnet',
    tagline: 'Backup runner cannot reach 10.20.0.0/16 after network interface restart.',
    severity: 'SEV-2',
    difficulty: 'Standard',
    host: 'backup-01',
    tags: ['ip', 'ping', 'route'],
    supports: ['ip', 'ping', 'route', 'sudo'],
    intro: [
      '!!🚨 PAGE  SEV-2  nightly backups failing: Network is unreachable (10.20.4.8)',
      'Traffic to the backup vault subnet has no kernel route entry.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Test reachability with `ping -c 1 10.20.4.8`.',
      isolate: 'Inspect routing table with `ip route`.',
      fix: 'Restore the static route `sudo ip route add 10.20.0.0/16 via 10.0.1.1`.',
      verify: 'Confirm `ping -c 1 10.20.4.8` succeeds.',
    },
    hints: [
      'Run `ping -c 1 10.20.4.8`.',
      'Run `ip route` to inspect missing subnet route.',
      'Run `sudo ip route add 10.20.0.0/16 via 10.0.1.1` and re-run `ping -c 1 10.20.4.8`.',
    ],
    links: {
      errors: [{ slug: 'err-net-network-is-unreachable', label: 'Network is unreachable' }],
      commands: [
        { slug: 'ip', label: 'ip' },
        { slug: 'ping', label: 'ping' },
        { slug: 'route', label: 'route' },
      ],
    },
    palette: {
      commands: [
        'ping -c 1 10.20.4.8',
        'ip route',
        'sudo ip route add 10.20.0.0/16 via 10.0.1.1',
        'ip route get 10.20.4.8',
      ],
    },
    postmortem: {
      rootCause: 'Interface restart flushed the non-persistent static route for `10.20.0.0/16`.',
      fix: 'Restored `ip route add 10.20.0.0/16 via 10.0.1.1` and verified ICMP reachability.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['ping '],
        fail: true,
        out: 'ping: connect: Network is unreachable',
        afterFixOut: '64 bytes from 10.20.4.8: icmp_seq=1 ttl=63 time=1.24 ms',
      },
      {
        stage: 'isolate',
        match: ['ip route', 'route -n'],
        out: 'default via 10.0.1.254 dev eth0\n10.0.1.0/24 dev eth0 proto kernel scope link src 10.0.1.15\n# missing route for 10.20.0.0/16',
        afterFixOut: 'default via 10.0.1.254 dev eth0\n10.20.0.0/16 via 10.0.1.1 dev eth0',
      },
      {
        stage: 'fix',
        match: ['ip route add 10.20.0.0/16', 'route add -net 10.20.0.0'],
        out: 'Route added: 10.20.0.0/16 via 10.0.1.1 dev eth0',
      },
      {
        stage: 'verify',
        match: ['ip route get', 'ping '],
        beforeFixOut: 'RTNETLINK answers: Network is unreachable',
        afterFixOut: '10.20.4.8 via 10.0.1.1 dev eth0 src 10.0.1.15 — reachable',
      },
    ],
  }),
];

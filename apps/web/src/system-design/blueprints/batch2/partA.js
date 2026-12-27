import { node, edge, steps, preset, mcq, multi, predict, fix, iq } from '../helpers';

// ───────────────────────── #11 L4 / L7 Load Balancer & Drain ─────────────────────────
export const DESIGN_11 = {
  id: 'sd-11-lb-drain',
  number: 11,
  title: 'L4 / L7 Load Balancer & Drain',
  shortTitle: 'VIP · TLS · Drain',
  subtitle:
    'Anycast VIP, ECMP into an L4 tier, TLS-terminating L7 proxies, consistent-hash routing and graceful connection draining.',
  category: 'Networking & Traffic',
  difficulty: 'Senior',
  sloP99Ms: 90,
  availability: '99.99%',
  visualizerKey: 'networking',
  nodes: [
    node('clients', 'Clients', 'client', 0, 220, 20, 20000000, {
      note: 'Browsers and mobile apps. 20ms is the typical WAN round trip to the nearest anycast site.',
      v: ['networking'],
    }),
    node('vip', 'Anycast VIP + ECMP', 'edge', 236, 220, 1, 8000000, {
      note: 'One /32 announced over BGP from three sites. Routers spread 5-tuples with ECMP; withdrawing the route evacuates a site.',
      c: ['tcpdump', 'iptables'],
      e: ['err-net-connection-refused'],
      w: ['trace-a-slow-connection'],
      v: ['networking'],
    }),
    node('l4', 'L4 LB (Maglev / IPVS)', 'lb', 472, 220, 1, 5000000, {
      note: 'Stateless-ish packet forwarder: consistent-hash table plus a small conntrack cache, SYN cookies enabled.',
      c: ['ss', 'iptables', 'ufw'],
      e: ['err-net-connection-refused'],
      t: ['how-check-open-ports'],
      v: ['networking'],
    }),
    node('l7', 'L7 Proxy · TLS Termination', 'gateway', 708, 220, 6, 1200000, {
      note: 'Envoy/NGINX fleet. Terminates TLS (SNI cert selection), enforces timeouts, retries and outlier ejection.',
      c: ['openssl', 'curl'],
      e: ['err-net-ssl-cert-name-mismatch', 'err-address-already-in-use'],
      w: ['trace-a-slow-connection'],
      v: ['networking'],
    }),
    node('ring', 'Consistent-Hash Router', 'service', 944, 220, 1, 3000000, {
      note: 'Bounded-load consistent hashing (c = 1.25) keyed on tenant or session so a pool change moves about 1/N of keys.',
      c: ['curl'],
      v: ['networking'],
    }),
    node('poolA', 'Backend Pool A', 'service', 1180, 130, 18, 300000, {
      share: 0.5,
      note: 'Stateless app pool in AZ-a. Exposes /healthz (liveness) and /readyz (readiness, flips to 503 on drain).',
      c: ['ss', 'curl'],
      e: ['err-address-already-in-use', 'err-net-connection-refused'],
      t: ['how-check-open-ports'],
      v: ['networking'],
    }),
    node('poolB', 'Backend Pool B (draining)', 'service', 1180, 310, 18, 300000, {
      share: 0.5,
      note: 'Pool being rolled. Readiness fails first, then in-flight work finishes before SIGTERM.',
      c: ['ss'],
      e: ['err-address-already-in-use'],
      t: ['how-check-open-ports'],
      v: ['networking'],
    }),
    node('hc', 'Health Checker', 'observer', 472, 390, 2, 100000, {
      share: 0.001,
      note: 'Active probes every 2s plus passive outlier detection (3 consecutive 5xx ejects for 30s).',
      c: ['curl', 'ss'],
      e: ['err-net-connection-refused'],
      v: ['networking'],
    }),
    node('drain', 'Drain Controller', 'control', 708, 390, 3, 50000, {
      share: 0.001,
      note: 'Pushes DRAINING state over xDS, waits for the drain deadline, then permits termination.',
      c: ['ss', 'tcpdump'],
      e: ['err-address-already-in-use'],
      w: ['trace-a-slow-connection'],
      v: ['networking'],
    }),
    node('obs', 'Telemetry (Prometheus)', 'observer', 944, 390, 4, 2000000, {
      share: 0.2,
      note: 'Scrapes proxy stats: active connections, SYN drops, handshake failures, 5xx by pool.',
      c: ['ss', 'openssl'],
      v: ['networking'],
    }),
  ],
  edges: [
    edge('clients', 'vip', 'HTTPS / QUIC', 12, 'none', true),
    edge('vip', 'l4', 'ECMP / GRE', 0.5, 'shed', true),
    edge('l4', 'l7', 'TCP', 0.5, 'shed', true),
    edge('l7', 'ring', 'in-process', 0.3, 'none', true),
    edge('ring', 'poolA', 'HTTP/2', 1, 'block', true),
    edge('ring', 'poolB', 'HTTP/2', 1, 'block', true),
    edge('hc', 'l4', 'gRPC', 2),
    edge('hc', 'poolA', 'HTTP probe', 2),
    edge('hc', 'poolB', 'HTTP probe', 2),
    edge('drain', 'l7', 'xDS', 3),
    edge('l7', 'obs', 'OTLP', 5, 'drop'),
  ],
  buildSteps: steps([
    [
      'Size the VIP tier from QPS and handshakes',
      'Turn 1M rps and 300k new TLS handshakes per second into core counts and N+2 headroom.',
      [
        'Availability 99.99% leaves about 52 minutes of downtime per year, so every tier needs N+2 across three sites.',
        'Handshakes dominate CPU: ECDSA P-256 costs about 0.4ms per core, while keep-alive requests cost far less.',
        'Latency budget (p99 90ms): WAN 20 + L4 1 + L7 6 + pool 18 leaves about 40ms for retries and GC.',
      ],
      '1M rps / 40k rps per core = 25 cores. 300k handshakes/s x 0.4ms = 120 cores-ms/s = 120 cores before session resumption. Resumption at 70% leaves about 36 cores. Plan 36 x 1.5 for burst = 54 cores over 3 AZs.',
      'ss',
      "ss -s    # sockets by state: watch 'synrecv' and 'timewait' totals",
    ],
    [
      'Anycast VIP, L4 then L7',
      'Wire the three layers so each failure domain has one job.',
      [
        'BGP announces the VIP from every site; ECMP hashes the 5-tuple so one flow sticks to one L4 node.',
        'L4 nodes forward packets without terminating TCP (Maglev-style table plus conntrack cache), preserving client IP via PROXY protocol or GRE.',
        'L7 proxies terminate TLS, select certs by SNI, and apply per-route timeouts and retry budgets.',
      ],
      'Maglev table size 65537 per backend set: lookup is O(1) and a node change remaps about 1/N of flows.',
      'tcpdump',
      "tcpdump -ni eth0 'tcp[tcpflags] & tcp-syn != 0 and dst port 443' -c 20",
    ],
    [
      'Consistent hashing and backlog protection',
      'Partition traffic across pools without hot spots and survive SYN bursts.',
      [
        'Bounded-load consistent hashing keeps any backend within 125% of the mean load while preserving affinity.',
        'Raise net.core.somaxconn and net.ipv4.tcp_max_syn_backlog, enable SYN cookies, and use SO_REUSEPORT listeners per core.',
        'Rate limit SYNs per source with hashlimit before they reach the accept queue.',
      ],
      'SYN burst 200k/s x 3s of retransmit window = 600k half-open entries. At 64B each that is about 38MB: size the backlog accordingly or rely on cookies.',
      'iptables',
      'iptables -A INPUT -p tcp --syn --dport 443 -m hashlimit --hashlimit-above 200/sec --hashlimit-mode srcip --hashlimit-name syn -j DROP',
    ],
    [
      'Health checks, draining and blast radius',
      'Define how a node leaves the pool without dropping a single in-flight request.',
      [
        'Drain order: fail readiness, stop new connections, wait for in-flight requests (deadline = max request time + 10%), send GOAWAY / Connection: close, then terminate.',
        'Active checks catch dead processes; passive outlier detection catches half-broken ones returning 5xx.',
        'Blast radius: a VIP withdrawal removes one site, an L7 bad cert removes everything, a drain stall only slows a rollout.',
      ],
      'Drain deadline = p99.9 request time 30s x 1.1 = 33s. Rolling 10% at a time across 100 hosts = 10 waves x 33s = 5.5 minutes.',
      'ss',
      "ss -tn state established '( sport = :8080 )' | wc -l   # connections still pinned to the draining host",
    ],
    [
      'CLI observability and runbook',
      'Reproduce every incident from a terminal in under two minutes.',
      [
        'Probe the VIP directly with --resolve to bypass DNS, then each pool directly to bisect the path.',
        'Inspect the presented certificate chain and SAN list before blaming the proxy config.',
        'Check listener queues (Recv-Q vs Send-Q) and capture a SYN trace when clients see timeouts.',
      ],
      'Runbook SLI: handshake success > 99.95%, accept-queue overflow = 0, drain time p99 < 40s.',
      'openssl',
      'openssl s_client -connect 203.0.113.10:443 -servername api.shop.example </dev/null | openssl x509 -noout -subject -ext subjectAltName',
    ],
  ]),
  failurePresets: [
    preset(
      'vip-blackhole',
      'VIP blackhole',
      ['vip'],
      'BGP keeps announcing the VIP from a site whose L4 tier is dead. Clients get RST or timeouts for 1/3 of flows.',
      'tcpdump',
      'err-net-connection-refused',
      'Withdraw the route at the site, confirm RST/no-SYN-ACK with tcpdump, verify ECMP rebalance via ss on the surviving L4 nodes.'
    ),
    preset(
      'tls-mismatch',
      'TLS cert mismatch',
      ['l7'],
      'A cert rollout shipped the wrong SAN set; every handshake for api.shop.example fails with name mismatch.',
      'openssl',
      'err-net-ssl-cert-name-mismatch',
      'Roll back the SNI map, check SAN with openssl s_client, validate with curl --resolve before re-enabling.'
    ),
    preset(
      'draining-stall',
      'Draining stall',
      ['poolB', 'drain'],
      'Pool B never leaves DRAINING because long-lived connections hold the listener; the rollout hangs and the old build keeps serving.',
      'ss',
      'err-address-already-in-use',
      'List pinned connections with ss, shorten max connection age, force GOAWAY, then restart; confirm the port is released before the new binary binds.'
    ),
  ],
  quiz: [
    mcq(
      'q11-1',
      'What is the correct order to gracefully drain a backend behind an L7 proxy?',
      [
        'Kill the process, then remove it from the pool',
        'Fail readiness so no new requests arrive, wait for in-flight work up to a deadline, send GOAWAY / Connection: close, then terminate',
        'Remove the host from DNS and wait for the TTL to expire',
        'Drop all packets with an iptables RST rule on the service port',
      ],
      1,
      'Draining must stop new work first, let in-flight finish within a bounded deadline, signal long-lived clients to reconnect elsewhere, and only then terminate. DNS TTLs are not honoured reliably.',
      'ss'
    ),
    multi(
      'q11-2',
      'Which signals indicate the SYN / accept backlog is overflowing? Select all that apply.',
      [
        'ss -lnt shows Recv-Q at or near Send-Q on the listening socket',
        'nstat shows TcpExtListenOverflows or ListenDrops increasing',
        'CPU is 90% idle and there are zero retransmits',
        'Clients see SYN retransmits at 1s and 3s before connecting',
      ],
      [0, 1, 3],
      'For a listener, Recv-Q is the current accept-queue depth and Send-Q is its limit. Overflow counters and 1s/3s client SYN retransmits are the classic symptoms.',
      'ss'
    ),
    predict(
      'q11-3',
      'The proxy serves the certificate below. What does `curl https://api.shop.example/` print?',
      '$ openssl s_client -connect 203.0.113.10:443 -servername api.shop.example </dev/null 2>/dev/null \\\n    | openssl x509 -noout -ext subjectAltName\nX509v3 Subject Alternative Name:\n    DNS:www.shop.example, DNS:shop.example',
      [
        'HTTP/2 200 with the API payload',
        "curl: (60) SSL: no alternative certificate subject name matches target host name 'api.shop.example'",
        'curl: (7) Failed to connect to api.shop.example port 443: Connection refused',
        'curl: (28) Operation timed out after 5001 milliseconds',
      ],
      1,
      'The handshake completes, but the SAN list lacks api.shop.example, so the client aborts with error 60 (name mismatch). Not refused, not a timeout.',
      'curl'
    ),
    fix(
      'q11-4',
      'A burst of 200k SYN/s causes clients to see 1s and 3s connect delays while CPU is idle. Pick the fix.',
      'sysctl net.core.somaxconn        = 128\nsysctl net.ipv4.tcp_max_syn_backlog = 128\nlisten(fd, 128);   # in the proxy',
      [
        'Raise somaxconn and tcp_max_syn_backlog, pass a larger backlog to listen(), and enable tcp_syncookies',
        'Increase tcp_fin_timeout to 120 seconds',
        'Disable conntrack on the L7 hosts',
        'Add a second NIC and bond it in round-robin mode',
      ],
      0,
      'The effective accept queue is min(listen backlog, somaxconn). All three values were 128, so bursts overflow. Raise them together and let SYN cookies absorb floods.',
      'iptables'
    ),
  ],
  interviewQuestions: [
    iq(
      'i11-1',
      'Anycast & ECMP',
      'Why can adding one L4 node reset a fraction of long-lived connections with plain ECMP, and how do Maglev-style designs reduce the damage?',
      'Think about how the router maps a 5-tuple hash to a next hop when the next-hop count changes.',
      'Routers use hash modulo the next-hop count, so resizing remaps most flows to different L4 nodes that have no state for them. Maglev-style balancers use a consistent-hash lookup table identical on every node, so even if ECMP lands a flow on a different node it still picks the same backend. A small connection-tracking cache covers table changes. The remaining risk is brief churn while tables converge, mitigated by resilient ECMP groups and staged rollouts.',
      "Candidate answers 'use sticky sessions'.",
      'Where is that state stored, and what happens to those clients when that node dies?',
      'Prefers stateless consistent hashing with a bounded conntrack cache, and accepts a small, measured broken-flow rate.'
    ),
    iq(
      'i11-2',
      'Connection draining',
      'How do you drain a backend that holds WebSockets and 10-minute streaming responses without a visible error budget burn?',
      'Draining is a protocol negotiation, not just a timer.',
      "Flip readiness to fail so new connections stop, keep existing ones, and notify clients: HTTP/2 GOAWAY with last-stream-id, 'Connection: close' on HTTP/1.1, and an application-level 'reconnect in X seconds with jitter' message for WebSockets. Set a hard deadline larger than p99.9 request time, but cap long-lived sockets by forcing max connection age. Expose a drain_remaining_connections gauge and abort the rollout wave if it does not trend to zero.",
      'Candidate suggests a 5-minute sleep before SIGTERM.',
      'What if every client reconnects within the same second and lands on the remaining pool?',
      'Mentions jittered reconnects, connection-rate limits on the receiving pool, and rolling in small waves.'
    ),
    iq(
      'i11-3',
      'TLS termination',
      'A certificate rollout silently serves the wrong SAN set to 5% of proxies. How do you detect it in minutes and bound the blast radius?',
      'Think synthetic probes per SNI, per proxy, plus staged config deploys.',
      'Run external synthetic checks that handshake against every proxy IP with every production SNI and verify chain, SAN and expiry. Alert on handshake failure ratio per proxy and on client-visible SSL error codes. Deploy cert bundles with canary then wave rollouts and automatic rollback keyed on handshake success rate. Keep the previous bundle hot so rollback is a pointer flip, not a reissue.',
      "Candidate says 'we monitor certificate expiry dates'.",
      'Expiry monitoring would not catch this. What would?',
      'Moves to behavioural checks (SNI matrix probes) and to automated rollback gates.'
    ),
    iq(
      'i11-4',
      'SYN flood & backlog',
      'Your L7 tier shows idle CPU yet clients time out on connect during a traffic spike. Walk through diagnosis and fix.',
      'Compare accept-queue depth with its limit, then check kernel overflow counters.',
      'Look at ss -lnt for Recv-Q vs Send-Q on the listener and at nstat for ListenOverflows and TCPReqQFullDrop. If queues are full, application accept() is slow or the backlog is small: raise somaxconn, tcp_max_syn_backlog and the listen() argument, spread accept across cores with SO_REUSEPORT, and enable SYN cookies for floods. Add hashlimit per source at L4 and shed load before L7 where possible.',
      "Candidate says 'scale out the L7 fleet'.",
      'If the queue limit is 128 on every node, how many nodes would you need for a 200k SYN/s burst?',
      'Recognises horizontal scaling does not fix a mis-tuned per-socket limit and that cookies or shedding belong at L4.'
    ),
  ],
};

// ───────────────────────── #12 URL Shortener & Hot-Key Cache ─────────────────────────
export const DESIGN_12 = {
  id: 'sd-12-url-shortener',
  number: 12,
  title: 'URL Shortener & Hot-Key Cache',
  shortTitle: 'Base62 · Hot Key · 302',
  subtitle:
    'Snowflake / Base62 IDs, 301 vs 302 redirects, single-flight Redis reads, viral-link replication and asynchronous click analytics.',
  category: 'Caching & Storage',
  difficulty: 'Senior',
  sloP99Ms: 70,
  availability: '99.95%',
  visualizerKey: 'commandGraph',
  nodes: [
    node('users', 'Users', 'client', 0, 220, 12, 20000000, {
      note: 'Readers following links from chats, ads and QR codes. Read:write ratio is about 100:1.',
      v: ['commandGraph'],
    }),
    node('dns', 'DNS (short TTL)', 'dns', 236, 220, 6, 10000000, {
      note: 'Anycast DNS with a 60s TTL on the redirect hostname so edge failovers propagate quickly.',
      c: ['dig'],
      e: ['err-net-wget-404-not-found', 'err-net-connection-timed-out'],
      w: ['test-an-api-from-the-terminal'],
      v: ['commandGraph'],
    }),
    node('edge', 'Edge / 302 Cache', 'cdn', 472, 220, 3, 6000000, {
      share: 0.9,
      note: 'Caches 302s for 60s (Cache-Control: private/public max-age) so a viral link is mostly absorbed at the edge.',
      c: ['curl', 'dig'],
      e: ['err-net-wget-404-not-found'],
      w: ['test-an-api-from-the-terminal'],
      v: ['commandGraph'],
    }),
    node('api', 'Redirect Service', 'service', 708, 220, 4, 400000, {
      share: 0.8,
      note: 'Stateless Go service: resolve code, look up target, issue 301/302, emit a click event without blocking.',
      c: ['curl', 'docker-run', 'jq'],
      e: ['err-net-empty-reply-from-server', 'err-net-connection-timed-out'],
      w: ['test-an-api-from-the-terminal'],
      v: ['commandGraph', 'docker'],
    }),
    node('l1', 'L1 Hot-Key Cache (single-flight)', 'cache', 944, 90, 1, 2000000, {
      share: 0.6,
      note: 'In-process LRU with 5s TTL + jitter. Coalesces concurrent misses so one request refills a key.',
      c: ['curl'],
      v: ['commandGraph'],
    }),
    node('redis', 'Redis Cluster + Replicas', 'cache', 944, 280, 2, 800000, {
      share: 0.35,
      note: 'Slot-sharded cache. Viral keys are replicated as key#0..key#N and read from a random replica.',
      c: ['jq', 'awk'],
      e: ['err-net-connection-timed-out'],
      v: ['commandGraph'],
    }),
    node('db', 'Sharded KV Store', 'db', 1180, 190, 8, 60000, {
      share: 0.05,
      note: 'Source of truth: code -> {target, owner, expiry}. Partitioned by hash(code); 3 replicas.',
      c: ['jq'],
      e: ['err-net-connection-timed-out'],
      v: ['commandGraph'],
    }),
    node('idgen', 'ID Generator (Snowflake / Base62)', 'service', 708, 400, 2, 200000, {
      share: 0.01,
      note: 'Allocates 64-bit Snowflake IDs (41-bit time, 10-bit worker, 12-bit sequence) and encodes them in Base62.',
      c: ['awk', 'docker-run'],
      v: ['commandGraph'],
    }),
    node('kafka', 'Click Stream (Kafka)', 'queue', 944, 440, 3, 1000000, {
      share: 0.9,
      note: 'Partitioned by code. At-least-once; analytics workers de-duplicate with event IDs.',
      c: ['jq', 'docker-run'],
      v: ['commandGraph'],
    }),
    node('analytics', 'Analytics Workers -> OLAP', 'worker', 1180, 440, 40, 300000, {
      share: 0.9,
      note: 'Batch-aggregates clicks per link per minute into the OLAP store; never on the redirect path.',
      c: ['awk', 'jq'],
      v: ['commandGraph'],
    }),
  ],
  edges: [
    edge('users', 'dns', 'DNS', 2, 'none', true),
    edge('dns', 'edge', 'HTTPS', 6, 'none', true),
    edge('edge', 'api', 'HTTP/2', 1, 'shed', true),
    edge('api', 'l1', 'in-process', 0.2, 'none', true),
    edge('api', 'redis', 'RESP', 0.8, 'retry', true),
    edge('l1', 'redis', 'RESP', 0.8, 'retry', true),
    edge('redis', 'db', 'gRPC', 1.5, 'retry', true),
    edge('l1', 'db', 'gRPC (single-flight)', 1.5, 'retry', true),
    edge('api', 'idgen', 'gRPC', 1.5),
    edge('idgen', 'db', 'write', 3),
    edge('api', 'kafka', 'click event', 2, 'queue'),
    edge('kafka', 'analytics', 'consume', 5, 'queue'),
  ],
  buildSteps: steps([
    [
      'Capacity math: IDs, storage, reads',
      'Derive code length, storage and read QPS before choosing a design.',
      [
        'Assume 100M new links per month and 10B redirects per month (100:1 reads).',
        '7 Base62 characters give 62^7 = 3.5 trillion codes, enough for decades without collision handling.',
        'Redirect p99 target is 70ms including DNS, so cache hit paths must stay under 10ms.',
      ],
      'Writes: 100M / 2.6M s = 40/s. Reads: 10B / 2.6M s = 3.8k avg, 20k peak, 1M+ for a viral key. Storage: 1.2B links/year x 500B = 600GB/year x 3 replicas.',
      'dig',
      'dig +noall +answer sho.rt A    # confirm the TTL you intend to ship',
    ],
    [
      'Core topology: edge, service, cache, store',
      'Keep the redirect path short and the write path separate.',
      [
        'Create path: ID generator (Snowflake -> Base62) writes to the KV store; no read-modify-write on a global counter.',
        'Read path: edge cache -> redirect service -> L1 -> Redis -> KV store, populated by read-through.',
        'Choose 302 (or 307) with a short max-age when you need analytics and editable targets; 301 only for permanent, uncounted links.',
      ],
      'Snowflake: 41 bits time (69 years) + 10 bits worker (1024) + 12 bits sequence = 4096 IDs/ms/worker.',
      'curl',
      "curl -sI https://sho.rt/a1B2c3 | grep -iE '^(HTTP|location|cache-control)'",
    ],
    [
      'Scaling: hot keys, partitioning, coalescing',
      'Survive a single link receiving 1M rps without melting one Redis shard.',
      [
        'Single-flight per key in the L1 so N concurrent misses become 1 backend read.',
        'Detect hot keys (count-min sketch, top-K per second) and replicate to key#0..key#7, picking a random suffix on reads.',
        'Serve stale-while-revalidate for 30s and add TTL jitter (+/-20%) so keys do not expire together.',
      ],
      'One Redis shard handles about 100k ops/s. A 1M rps key needs at least 10 replicas; with L1 hit ratio 95% it needs only 50k/s - the single-flight L1 is the first line of defence.',
      'jq',
      "redis-cli --hotkeys | awk '{print $NF, $0}' | sort -rn | head    # then verify with jq on the stats export",
    ],
    [
      'Failure modes and blast radius',
      'Know what breaks first when the origin, cache or DNS misbehaves.',
      [
        'Cache stampede on expiry: mitigated by coalescing, jitter and stale serving.',
        'Origin 502 or empty replies: edge serves stale redirects for up to 5 minutes (stale-if-error).',
        'DNS lag: low TTLs before migrations, and keep the old endpoint answering with a 307 until the TTL window closes.',
      ],
      'Stale-if-error window 300s x 20k rps = 6M redirects served without touching origin.',
      'curl',
      "curl -sv -o /dev/null https://sho.rt/a1B2c3 2>&1 | grep -E 'Empty reply|HTTP/|< location'",
    ],
    [
      'CLI observability and runbook',
      'Verify behaviour from the terminal before touching dashboards.',
      [
        'Hit the API with curl and parse responses with jq to validate the create path and idempotency.',
        'Use dig to compare resolvers and authoritative answers during a DNS incident.',
        'Aggregate access logs with awk to find the hottest codes and error spikes.',
      ],
      'Runbook SLI: edge hit ratio > 90%, redirect p99 < 70ms, origin error rate < 0.1%.',
      'awk',
      "awk '{print $7}' access.log | sort | uniq -c | sort -rn | head -10    # top 10 hot codes",
    ],
  ]),
  failurePresets: [
    preset(
      'viral-stampede',
      'Viral key stampede',
      ['redis'],
      'A celebrity tweet makes one code 100x hotter; its Redis shard saturates and reads fall through to the KV store.',
      'curl',
      'err-net-connection-timed-out',
      'Replicate the key to key#0..N, enable L1 single-flight, serve stale-while-revalidate, confirm with curl timings and redis hot-key stats.'
    ),
    preset(
      'origin-502',
      'Origin 502/empty',
      ['api'],
      "The redirect service pods crash mid-response. The edge relays 502 and some clients see 'Empty reply from server'.",
      'docker-run',
      'err-net-empty-reply-from-server',
      'Restart the container with the previous image, enable stale-if-error at the edge, verify with curl -v until a Location header returns.'
    ),
    preset(
      'dns-ttl-lag',
      'DNS TTL lag',
      ['dns'],
      'After migrating to a new edge, resolvers keep the old CNAME for an hour; some users hit a decommissioned host that returns 404.',
      'dig',
      'err-net-wget-404-not-found',
      'Compare dig @authoritative and dig @resolver, keep the old host redirecting, wait out the TTL and lower it before the next migration.'
    ),
  ],
  quiz: [
    mcq(
      'q12-1',
      "You must count every click and be able to change a link's destination later. Which redirect strategy fits?",
      [
        '301 Moved Permanently with Cache-Control: max-age=31536000',
        '302 / 307 with a short max-age so clients and CDNs revalidate',
        '200 OK with a meta refresh tag',
        '308 Permanent Redirect with immutable',
      ],
      1,
      'Permanent redirects are cached by browsers and CDNs, so later clicks never reach you and edits are ignored. 302/307 with a short TTL keeps analytics and edits correct.',
      'curl'
    ),
    multi(
      'q12-2',
      'Which techniques mitigate a viral hot key? Select all that apply.',
      [
        'Per-process L1 cache with short TTL and jitter',
        'Single-flight coalescing of concurrent misses',
        'Replicating the key under suffixes key#0..key#N and reading a random one',
        'Only increasing Redis maxmemory',
        'Serving stale content while revalidating in the background',
      ],
      [0, 1, 2, 4],
      'Hot keys are a throughput problem on one shard, not a memory problem. Local caching, coalescing, replication and stale serving all cut load on the hot shard.',
      'curl'
    ),
    predict(
      'q12-3',
      "You lowered the TTL to 60s one hour ago. A user's resolver still shows the output below. What does it mean?",
      '$ dig +noall +answer sho.rt\nsho.rt.   3412  IN  CNAME  old-edge.example.net.',
      [
        'The authoritative server is ignoring the new TTL',
        'The resolver cached the record under the old 3600s TTL and will serve it for about 57 more minutes',
        'dig is querying the wrong record type',
        'DNSSEC validation is failing',
      ],
      1,
      'The remaining TTL (3412) shows a cached answer that predates the change. Lower TTLs only take effect after existing caches expire, so lower them well before a migration.',
      'dig'
    ),
    fix(
      'q12-4',
      'The one-liner meant to list the top 10 hottest codes shows the coldest ones. Pick the fix.',
      "awk '{print $7}' access.log | sort | uniq -c | sort -n | head -10",
      [
        'Replace `sort -n` with `sort -rn`',
        'Replace `uniq -c` with `uniq -d`',
        'Replace `head -10` with `tail -1`',
        "Replace awk's $7 with $0",
      ],
      0,
      '`sort -n` sorts ascending, so head shows the least frequent. Use `sort -rn` (descending) before head.',
      'awk'
    ),
  ],
  interviewQuestions: [
    iq(
      'i12-1',
      'ID generation',
      'Compare a global counter, random 7-char codes and Snowflake + Base62 for generating short codes at multi-region scale.',
      'Consider collisions, coordination, predictability and code length.',
      'A global counter needs coordination (hot row, cross-region latency) and creates enumerable, guessable codes. Random codes need a uniqueness check or conditional insert, and collisions rise as the space fills. Snowflake gives coordination-free, roughly time-ordered 64-bit IDs which Base62 compresses to about 11 chars; to keep codes short, pre-allocate ID ranges per worker or use a permuted counter so codes are 7 chars but non-sequential. Always insert with a conditional write for safety.',
      'Candidate picks hashing the long URL.',
      'What happens when two users shorten the same URL, and when the hash collides?',
      'Discusses per-owner dedupe vs. global dedupe, collision handling with salt+retry, and privacy of shared links.'
    ),
    iq(
      'i12-2',
      'Hot keys',
      'One short link receives 1M reads/s. Design the read path so no single Redis node is above 50% load.',
      'Layer the defences: edge, process, shard.',
      'Edge-cache the 302 for 30-60s to absorb the bulk. In the service, use an L1 in-process cache with single-flight so concurrent misses collapse into one backend read. Detect hot keys with a rolling top-K and replicate them across N suffixed keys on different shards, reading a random replica. Add TTL jitter and stale-while-revalidate to avoid synchronized expiry.',
      "Candidate suggests 'just add more Redis shards'.",
      'A key maps to exactly one slot. How does adding shards help that key?',
      'Recognises key-level skew is not fixed by resharding, and proposes replication or local caching.'
    ),
    iq(
      'i12-3',
      '301 vs 302',
      'Product wants 301 for SEO and also exact click counts. How do you reconcile it?',
      'Who counts the click if the browser never calls you?',
      'Permanent redirects get cached by browsers and CDNs so repeat clicks bypass you. Offer 302/307 by default, and 301 only for links explicitly marked permanent (accepting undercounted clicks). A middle path is 301 with short max-age or a first-party interstitial/beacon for counting. Be explicit that SEO value transfers with either when the link is stable, and document it per link.',
      "Candidate says 'use 301 and count with JavaScript'.",
      'What if the client is curl, a crawler or a mobile app that does not execute JS?',
      'Acknowledges bots and non-browser clients and keeps counts server-side.'
    ),
  ],
};

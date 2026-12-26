// First 10 CommandAtlas system-design blueprints.
// Every ref uses real slugs from the pasted CommandAtlas inventory (see ../slugRegistry.js).
// sandboxRef values are intentionally included: the export had an empty sandboxes bucket,
// so they render as "Unverified Slug" pills (never as broken links).

export const TAGS = {
  CAP: 'CAP & Consistency',
  PART: 'Partitioning & Hot Keys',
  CACHE: 'Caching & Stampedes',
  BP: 'Backpressure & Queues',
  TAIL: 'Tail Latency & SLA',
  SEC: 'Security & Blast Radius',
  OBS: 'Observability & SRE',
};
export const TAG_LIST = Object.values(TAGS);

export const STAGES = [
  'Requirements & SLAs',
  'Core Topology',
  'Caching & Partitioning',
  'Failure & Backpressure',
  'Observability',
];

// N(id, label, kind, stage, baseLatencyMs, capacityQps, extras)
const N = (id, label, kind, stage, lat, cap, r = {}) => ({
  id,
  label,
  kind,
  stage,
  lat,
  cap,
  commandRefs: r.cmd || [],
  errorRefs: r.err || [],
  taskRefs: r.task || [],
  workflowRefs: r.wf || [],
  visualRefs: r.vis || [],
  sandboxRef: r.sbx || null,
  softFail: !!r.soft,
  gain: r.gain,
  in: r.in,
  note: r.note || '',
});
const S = (goal, checks) => ({ goal, checks });
const Z = (q, focus, opts, ans, why) => ({ q, focus, opts, ans, why });
const Q = (tag, q, hints, a, ifSay, ask) => ({ tag, q, hints, a, branch: { ifSay, ask } });

const bp01 = {
  id: 'edge-cache-sharded-pg',
  n: 1,
  title: 'Edge API + Redis Cache + Sharded Postgres',
  short: 'Edge · Redis · Sharded PG',
  blurb:
    'Read/write split with stampede-proof caching, hash-sharded primaries and lagging async replicas.',
  baseQps: 4000,
  sla: { p99: 150, avail: '99.95%' },
  traffic: [
    { label: 'Typical', qps: 4000 },
    { label: 'Launch day', qps: 18000 },
    { label: 'Flash sale', qps: 60000 },
  ],
  failures: [
    {
      label: 'Redis down',
      node: 'cache',
      lesson: 'Soft-fail: misses jump to 100% and the replica pool eats the whole read load.',
    },
    {
      label: 'Shard A dies',
      node: 'pg1',
      lesson:
        'Half of all writes have nowhere to go: blast radius is the write path, reads survive.',
    },
    {
      label: 'Replica down',
      node: 'replica',
      lesson: 'Cache misses cannot be served; fall back to primary reads only for critical paths.',
    },
  ],
  nodes: [
    N('clients', 'Web & Mobile Clients', 'client', 1, 25, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('edge', 'Edge API Gateway', 'edge', 2, 8, 60000, {
      cmd: ['curl', 'openssl'],
      task: ['how-inspect-http-response-headers-and-redirects', 'how-check-ssl-certificate-expiry'],
      err: ['err-net-ssl-certificate-problem'],
      note: 'TLS termination, auth, request coalescing headers.',
    }),
    N('api', 'API Service Pool', 'service', 2, 22, 9000, {
      cmd: ['ss', 'strace'],
      task: ['how-check-which-process-uses-a-port', 'how-fix-too-many-open-files-error'],
      err: ['err-address-already-in-use'],
      wf: ['troubleshoot-slow-server'],
    }),
    N('cache', 'Redis Cache (cluster)', 'cache', 3, 2, 120000, {
      cmd: ['free', 'sysctl'],
      task: ['how-check-if-system-is-swapping-heavily', 'how-check-ram-and-swap-usage'],
      err: ['err-net-connection-refused'],
      sbx: 'redis-stampede-lab',
      soft: true,
      note: 'TTL jitter + single-flight lock per hot key.',
    }),
    N('coal', 'Single-flight Coalescer', 'service', 3, 3, 40000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
      note: 'Collapses N concurrent misses for one key into one DB read.',
    }),
    N('router', 'Shard Router (hash(user_id))', 'service', 3, 3, 20000, {
      cmd: ['nc', 'ss'],
      task: ['how-test-if-specific-tcp-port-is-open'],
      err: ['err-net-connection-timed-out'],
    }),
    N('pg1', 'Postgres Shard A (primary)', 'db', 2, 18, 1500, {
      cmd: ['iostat', 'df'],
      task: ['how-check-disk-io-bottlenecks', 'how-measure-disk-read-write-latency'],
      err: ['err-no-space-left-on-device'],
      wf: ['free-up-disk-space'],
    }),
    N('pg2', 'Postgres Shard B (primary)', 'db', 3, 18, 1500, {
      cmd: ['iostat', 'df'],
      task: ['how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
    }),
    N('replica', 'Read Replica Pool (async)', 'db', 3, 14, 6000, {
      cmd: ['vmstat', 'sar'],
      task: ['how-check-historical-cpu-memory-spikes'],
      err: ['err-net-reset-by-peer'],
      note: 'Replica lag is the consistency tax. Pin read-your-writes to primary for ~2s.',
    }),
    N('obs', 'Metrics, Traces & Lag Alerts', 'obs', 5, 5, 120000, {
      cmd: ['journalctl', 'tail'],
      task: ['how-watch-live-log-file'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'clients>edge',
    'edge>api',
    'api>cache:0.9|reads',
    'cache>coal:0.15|miss',
    'coal>replica',
    'api>router:0.1|writes',
    'router>pg1:0.5',
    'router>pg2:0.5',
    'pg1>replica:1|~WAL',
    'pg2>replica:1|~WAL',
    'api>obs:0.05|~traces',
    'replica>obs:0.1|~lag',
  ],
  steps: [
    S('Pin the SLO before drawing boxes: 150ms p99 reads, 99.95% availability, 90/10 read/write.', [
      'Write down peak QPS and read:write ratio',
      'Define staleness budget for reads (e.g. 2s)',
      'Decide what happens on partial failure: stale, error or degraded',
    ]),
    S('Draw the minimum path: client, edge gateway, stateless API, primary database.', [
      'API pool is stateless and horizontally scalable',
      'Edge terminates TLS and enforces auth',
      'Single primary is acknowledged as the first bottleneck',
    ]),
    S('Add cache-aside Redis with TTL jitter and shard Postgres by hash(user_id).', [
      'Cache-aside with jittered TTLs avoids synchronized expiry',
      'Shard key avoids hot keys (not created_at, not country)',
      'Replicas serve cache misses; writes go to shard primaries',
    ]),
    S('Plan failure: single-flight on misses, circuit-break the DB, shed load at the edge.', [
      'Single-flight lock per hot key prevents stampedes',
      'Redis down means degrade, not meltdown (bulkhead replicas)',
      'Replica lag fallback: read-your-writes pinned to primary',
    ]),
    S('Instrument the golden signals and the lag budget.', [
      'Alert on replica lag seconds, not only CPU',
      'Cache hit ratio per route and per key prefix',
      'Trace ID from edge to shard for tail-latency forensics',
    ]),
  ],
  quiz: [
    Z(
      'Replica lag spikes to 12s after a bulk import. Users cannot see their own new posts. Best immediate fix?',
      'replica',
      [
        'Add more API pods',
        'Pin read-your-writes to the primary for a short window and throttle the import',
        'Increase Redis TTL to 1 hour',
        'Switch replicas to synchronous commit globally',
      ],
      1,
      'The symptom is a consistency gap. Route the writer to the primary for a short window and throttle the write source. Global sync commit would crush write latency.'
    ),
    Z(
      'A celebrity profile key expires and 40k requests hit Postgres at once. What prevents a repeat?',
      'coal',
      [
        'Larger Postgres instance',
        'Single-flight coalescing plus TTL jitter and stale-while-revalidate',
        'Disable caching on hot keys',
        'Shard by created_at',
      ],
      1,
      'Collapse concurrent misses to one fetch, de-synchronize expiry with jitter, and serve stale while refreshing.'
    ),
  ],
  questions: [
    Q(
      TAGS.CACHE,
      'A hot key expires at peak and your DB melts. Walk me through prevention, not mitigation.',
      [
        'Think about N concurrent misses for ONE key.',
        'Who holds the lock, and what do the losers do?',
      ],
      'Per-key single-flight (mutex or request coalescing) so only one caller recomputes; TTL jitter to de-synchronize; stale-while-revalidate so readers never wait; probabilistic early refresh for the top-K keys.',
      'We just increase the TTL',
      'Then what happens to staleness for price or inventory data, and what is the invalidation story on write?'
    ),
    Q(
      TAGS.PART,
      'You sharded by user_id and a single tenant is 30% of traffic. Now what?',
      [
        'Hash sharding does not fix a single hot tenant.',
        'Look at splitting the key space, not the cluster.',
      ],
      'Detect the hot key via per-shard metrics; add a salted sub-shard key for that tenant (tenant_id + bucket), or isolate it onto a dedicated shard with a directory lookup. Keep a shard map so rebalancing is metadata-only.',
      'Use consistent hashing',
      'Consistent hashing moves keys evenly, but one tenant is still one key range. How do you split a key that must stay transactional?'
    ),
    Q(
      TAGS.CAP,
      'Replicas lag by seconds. A user posts then refreshes and the post is gone. Fix it without sync replication.',
      ['Which requests need to see their own writes?', 'Session-scoped, not global.'],
      'Read-your-writes via session stickiness: after a write, stamp the session with the LSN or timestamp; route reads to a replica only if replay LSN >= stamp, else to primary. Everything else stays eventually consistent.',
      'Just read everything from primary',
      'Primary then takes 10x the load. How do you protect it during a read spike?'
    ),
    Q(
      TAGS.TAIL,
      'p50 is 20ms but p99 is 900ms. Where do you look first?',
      ['Averages hide the tail.', 'Fan-out, retries and GC all multiply tail latency.'],
      'Slice p99 by hop using traces; typical causes are cache misses taking the slow path, replica lag retries, connection pool queueing, and cross-AZ hops. Fix with hedged requests, tighter timeouts with budgets, and pool sizing.',
      'It is probably GC',
      'How would you prove that with data, and what would a hedged read cost you at 60k QPS?'
    ),
  ],
};

const bp02 = {
  id: 'event-ingestion-pipeline',
  n: 2,
  title: 'High-Throughput Event Ingestion Pipeline',
  short: 'Kafka · Consumers · DLQ',
  blurb:
    'Partitioned log, consumer groups, idempotent writes, retry topics and a dead-letter queue.',
  baseQps: 20000,
  sla: { p99: 250, avail: '99.9%' },
  traffic: [
    { label: 'Steady', qps: 20000 },
    { label: 'Marketing blast', qps: 90000 },
    { label: 'Backfill', qps: 250000 },
  ],
  failures: [
    {
      label: 'Idempotency store down',
      node: 'dedupe',
      lesson:
        'Soft-fail opens the gate: duplicates flow to the sink. At-least-once without dedupe equals double counting.',
    },
    {
      label: 'Enrich group crashes',
      node: 'enrich',
      lesson:
        'Lag grows on the log (it is durable), but the sink starves. Alert on consumer lag, not CPU.',
    },
    {
      label: 'Warehouse down',
      node: 'olap',
      lesson: 'Sink retries must back off; otherwise the retry topic becomes a second outage.',
    },
  ],
  nodes: [
    N('producers', 'Producers (SDKs, Devices)', 'client', 1, 15, 1e9, {
      cmd: ['curl'],
      task: ['how-test-if-website-or-server-is-reachable'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('gw', 'Ingest Gateway', 'edge', 2, 6, 150000, {
      cmd: ['ss', 'tcpdump'],
      task: ['how-capture-live-network-packets-on-port'],
      err: ['err-net-reset-by-peer'],
      wf: ['capture-and-inspect-traffic'],
    }),
    N('schema', 'Schema Validator', 'service', 2, 4, 80000, {
      cmd: ['jq'],
      task: ['how-extract-columns-from-text-or-csv'],
      note: 'Reject bad payloads early, cheaply.',
    }),
    N('kafka', 'Partitioned Log (Kafka)', 'queue', 2, 6, 300000, {
      cmd: ['df', 'iostat'],
      task: ['how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
      wf: ['free-up-disk-space'],
      sbx: 'kafka-lag-lab',
      note: 'Key by device_id for per-key ordering; partitions cap consumer parallelism.',
    }),
    N('enrich', 'Consumer Group: Enrich', 'worker', 3, 30, 40000, {
      cmd: ['top', 'htop'],
      task: ['how-find-whats-eating-cpu', 'how-limit-cpu-priority-of-heavy-job'],
      wf: ['stop-a-runaway-process'],
    }),
    N('dedupe', 'Idempotency Store (event_id)', 'cache', 3, 2, 200000, {
      cmd: ['free'],
      task: ['how-check-ram-and-swap-usage'],
      err: ['err-net-connection-refused'],
      soft: true,
      note: 'SETNX event_id with TTL. At-least-once delivery + dedupe = effectively-once.',
    }),
    N('sink', 'Consumer Group: Sink', 'worker', 3, 25, 35000, {
      cmd: ['nice', 'renice'],
      task: ['how-lower-priority-of-already-running-program'],
    }),
    N('olap', 'Warehouse / OLAP', 'db', 3, 40, 25000, {
      cmd: ['iostat', 'vmstat'],
      task: ['how-measure-disk-read-write-latency'],
      err: ['err-fs-read-only-file-system'],
    }),
    N('retry', 'Retry Topic (backoff)', 'queue', 4, 6, 20000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
    }),
    N('dlq', 'Dead Letter Queue', 'queue', 4, 6, 20000, {
      cmd: ['grep', 'sort'],
      task: ['how-sort-and-deduplicate-lines', 'how-search-text-in-files'],
      wf: ['analyze-web-server-logs'],
      note: 'Never silently drop. Park with headers: reason, attempts, original offset.',
    }),
    N('lag', 'Lag & DLQ Monitor', 'obs', 5, 5, 100000, {
      cmd: ['journalctl', 'aws-logs-tail'],
      task: ['how-read-systemd-service-logs', 'how-watch-live-log-file'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'producers>gw',
    'gw>schema',
    'schema>kafka:0.98',
    'schema>dlq:0.02|~invalid',
    'kafka>enrich',
    'enrich>dedupe',
    'dedupe>sink:0.97|new',
    'sink>olap',
    'enrich>retry:0.03|~fail',
    'retry>dlq:0.2|~exhausted',
    'kafka>lag:0.01|~lag',
    'dlq>lag:1|~alerts',
  ],
  steps: [
    S(
      'State delivery semantics: at-least-once, 99.9% of events visible in under 5s, zero silent loss.',
      [
        'Peak and sustained events/sec, average payload size',
        'Ordering needed per key or global?',
        'Retention window and replay requirement',
      ]
    ),
    S('Gateway, validator, durable log, consumer groups, sink.', [
      'Gateway returns 202 only after log ack (acks=all)',
      'Log decouples producers from slow sinks',
      'One consumer group per downstream concern',
    ]),
    S('Choose the partition key and size partitions for consumer parallelism.', [
      'Key = entity needing ordering; avoid skewed keys',
      'Partitions >= max consumers; plan for repartition cost',
      'Idempotency store keyed by event_id with TTL',
    ]),
    S('Retry topics with exponential backoff, then a DLQ with context headers.', [
      'Bounded retries, then park (poison pill safe)',
      'Backpressure: pause consumers when sink latency rises',
      'Producer-side buffer with drop/spill policy',
    ]),
    S('Watch lag, DLQ depth and end-to-end freshness.', [
      'Consumer lag per partition and per group',
      'DLQ depth alert and replay tooling',
      'Event age (now - event_time) at the sink',
    ]),
  ],
  quiz: [
    Z(
      'Consumer lag grows steadily, CPU on workers is 20%. The sink DB p99 doubled. Best move?',
      'sink',
      [
        'Add partitions immediately',
        'Apply backpressure and batch writes to the sink; scale the sink or pause non-critical groups',
        'Delete the topic backlog',
        'Raise producer acks to 0',
      ],
      1,
      'Workers are blocked on the sink, so more consumers add contention. Batch, throttle, and fix the real bottleneck.'
    ),
    Z(
      'A single malformed event crashes the consumer on every retry. What design prevents head-of-line blocking?',
      'dlq',
      [
        'Infinite retries',
        'Bounded retries with a retry topic, then DLQ with headers',
        'Skip the offset silently',
        'Increase session timeout',
      ],
      1,
      'Poison pills must be parked with context so the partition keeps moving and operators can replay.'
    ),
  ],
  questions: [
    Q(
      TAGS.CAP,
      'Say "exactly-once" and I will stop you. What do you actually guarantee?',
      ['Delivery vs processing vs effect.', 'Where is the dedupe state?'],
      'Exactly-once effect = at-least-once delivery + idempotent consumers (event_id dedupe, or transactional offsets committed atomically with the sink write). The log never guarantees it end to end across external systems.',
      'Kafka transactions give exactly-once',
      'Only inside Kafka read-process-write. What about the HTTP call to the warehouse?'
    ),
    Q(
      TAGS.BP,
      'The sink slows 5x. What does your system do in the next 60 seconds, and in the next 6 hours?',
      ['Which buffer fills first?', 'Think pause, spill, shed.'],
      '60s: consumers pause/slow via bounded in-flight batches, lag grows on the durable log (the shock absorber). 6h: retention must cover the incident; scale or fix the sink, then drain with controlled concurrency so catch-up does not re-melt it. Producers stay unaffected.',
      'Autoscale consumers',
      'Autoscaling consumers on lag will hammer the already-slow sink. What is your scaling signal instead?'
    ),
    Q(
      TAGS.PART,
      'One device_id sends 40% of events. Your partition key is device_id. Consequences?',
      ['Ordering key vs load key.', 'One partition has one consumer.'],
      'That partition saturates one consumer and lags forever while others idle. Options: sub-key with a bucket suffix if per-key order is not strict, split hot keys into dedicated topics, or batch and parallelize inside the consumer while preserving per-key order with a sequence number.',
      'Add more partitions',
      'Adding partitions does not split a key. Why?'
    ),
    Q(
      TAGS.OBS,
      'How do you prove no events were lost between gateway and warehouse?',
      ['Count at both ends.', 'Think watermarks.'],
      'End-to-end reconciliation: per-minute counts or checksums at gateway ack, log offsets, and the sink; alert on drift beyond a tolerance. Include DLQ and drop counters in the equation: received = delivered + parked + rejected.',
      'We monitor error rates',
      'Error rates cannot detect silent drops. What invariant would you alert on?'
    ),
  ],
};

const bp03 = {
  id: 'bastion-zero-downtime-rollout',
  n: 3,
  title: 'Multi-Region Bastion & Zero-Downtime Rollout',
  short: 'Bastion · Canary · Drain',
  blurb:
    'SSH jump hosts with audited sessions, GSLB failover, health-checked canary and connection draining.',
  baseQps: 8000,
  sla: { p99: 120, avail: '99.99%' },
  traffic: [
    { label: 'Normal', qps: 8000 },
    { label: 'Peak hour', qps: 22000 },
    { label: 'Region A evacuated', qps: 40000 },
  ],
  failures: [
    {
      label: 'Bastion A lost',
      node: 'bastionA',
      lesson:
        'Operators fail over to Bastion B; the data plane is untouched. This is why the control path is isolated.',
    },
    {
      label: 'Canary bad build',
      node: 'canary',
      lesson:
        'Only 5% of the region is exposed; health checks should eject it before the full rollout proceeds.',
    },
    {
      label: 'LB A down',
      node: 'lbA',
      lesson: 'GSLB should drain region A. Check TTLs, since slow DNS TTLs stretch the outage.',
    },
  ],
  nodes: [
    N('users', 'End Users', 'client', 1, 30, 1e9, {
      cmd: ['curl', 'dig'],
      task: ['how-lookup-dns-records'],
      wf: ['debug-a-dns-problem'],
    }),
    N('gslb', 'GSLB / DNS Failover', 'lb', 2, 3, 500000, {
      cmd: ['dig', 'nslookup'],
      task: ['how-lookup-dns-records-for-domain', 'how-flush-local-dns-cache'],
      err: ['err-net-dns-nxdomain'],
    }),
    N('lbA', 'Nginx LB (Region A)', 'lb', 2, 2, 60000, {
      cmd: ['systemctl', 'curl'],
      task: [
        'how-check-and-restart-systemd-service',
        'how-reload-program-config-without-restarting',
      ],
      err: ['err-net-connection-refused'],
      wf: ['investigate-service-failure'],
    }),
    N('lbB', 'Nginx LB (Region B)', 'lb', 2, 2, 60000, {
      cmd: ['systemctl', 'curl'],
      task: ['how-reload-program-config-without-restarting'],
      err: ['err-net-empty-reply-from-server'],
    }),
    N('stableA', 'Stable Pool v1.8 (A)', 'service', 2, 20, 9000, {
      cmd: ['ss', 'journalctl'],
      task: ['how-check-which-process-uses-a-port', 'how-read-systemd-service-logs'],
      err: ['err-address-already-in-use'],
    }),
    N('canary', 'Canary Pool v1.9 (5%)', 'service', 3, 22, 800, {
      cmd: ['journalctl', 'kill'],
      task: ['how-kill-a-process'],
      vis: ['cherry-pick-hotfix'],
      note: 'Promote only after error-rate and latency gates pass.',
    }),
    N('stableB', 'Stable Pool v1.8 (B)', 'service', 3, 20, 5000, {
      cmd: ['ss', 'top'],
      task: ['how-find-whats-eating-cpu'],
    }),
    N('ops', 'Operator Laptop', 'client', 1, 5, 1e9, {
      cmd: ['ssh', 'ssh-add'],
      task: ['how-stop-typing-ssh-key-passphrase-every-time'],
      err: ['err-ssh-permission-denied-publickey'],
      in: 0.001,
    }),
    N('bastionA', 'Bastion Host (A)', 'edge', 2, 8, 500, {
      cmd: ['ssh', 'sshd', 'ssh-keygen'],
      task: ['how-connect-through-jump-host-bastion-ssh', 'how-save-ssh-shortcuts-in-config-file'],
      err: ['err-ssh-connection-timed-out', 'err-ssh-host-key-verification-failed'],
      wf: ['secure-ssh-server'],
      sbx: 'bastion-jump-lab',
    }),
    N('bastionB', 'Bastion Host (B, standby)', 'edge', 3, 15, 500, {
      cmd: ['ssh', 'ssh-copy-id'],
      task: ['how-set-up-passwordless-ssh-login'],
      err: ['err-ssh-no-route-to-host'],
      wf: ['set-up-passwordless-ssh'],
    }),
    N('pipeline', 'Deploy Pipeline (Ansible/Helm)', 'ctrl', 2, 12, 400, {
      cmd: ['ansible-playbook', 'helm-upgrade'],
      task: ['how-run-single-command-on-remote-machine-over-ssh'],
      wf: ['release-with-helm', 'configure-servers-with-ansible'],
    }),
    N('health', 'Health Checker', 'ctrl', 4, 5, 5000, {
      cmd: ['curl', 'nc'],
      task: ['how-test-if-specific-tcp-port-is-open', 'how-check-container-healthcheck-status'],
      in: 0.01,
    }),
    N('audit', 'Session Audit Log', 'obs', 5, 8, 20000, {
      cmd: ['journalctl', 'tee'],
      task: ['how-read-systemd-service-logs', 'how-save-output-and-see-it-on-screen'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'users>gslb',
    'gslb>lbA:0.6',
    'gslb>lbB:0.4',
    'lbA>stableA:0.95',
    'lbA>canary:0.05|canary',
    'lbB>stableB',
    'ops>bastionA|ssh -J',
    'ops>bastionB:0|~standby',
    'bastionA>pipeline',
    'bastionB>pipeline:0|~standby',
    'pipeline>lbA:0.001|~drain',
    'pipeline>lbB:0.001|~drain',
    'health>lbA:1|~probe',
    'health>lbB:1|~probe',
    'health>canary:1|~probe',
    'bastionA>audit:1|~session',
  ],
  steps: [
    S(
      'Separate the data plane from the control plane: 99.99% for users, auditable access for operators.',
      [
        'No inbound SSH from the internet to app hosts',
        'RTO for region loss under 5 minutes',
        'Rollout must never drop in-flight requests',
      ]
    ),
    S('GSLB, regional load balancers, stable pools and a bastion in each region.', [
      'One public entrypoint per plane (HTTPS and SSH jump)',
      'App hosts only accept SSH from bastions',
      'Stateless pools so any region can absorb load',
    ]),
    S('Add a canary slice and standby bastion; keep capacity headroom for region evacuation.', [
      '5% canary weight at the LB',
      'Region B can absorb region A load (N+1)',
      'Short DNS TTL or anycast for fast failover',
    ]),
    S('Health checks, connection draining and automated rollback.', [
      'Drain: stop new connections, let in-flight finish (timeout bounded)',
      'Auto-eject on 5xx or latency gate; rollback is one command',
      'Break-glass access path is tested quarterly',
    ]),
    S('Audit every session and measure the rollout.', [
      'SSH session logging with user, host, command',
      'Per-version error rate and p99 dashboards',
      'Deploy markers on graphs',
    ]),
  ],
  quiz: [
    Z(
      'During rollout, 2% of users see connection resets right after each pool restarts. Cause and fix?',
      'lbA',
      [
        'DNS TTL too low',
        'No connection draining: remove from LB, wait for in-flight completion, then restart',
        'Canary is too small',
        'Bastion is slow',
      ],
      1,
      'Hard restarts kill in-flight connections. Deregister, drain, then stop.'
    ),
    Z(
      'You must patch the bastion fleet. What keeps operators in without opening SSH publicly?',
      'bastionB',
      [
        'Disable host key checks',
        'Rolling patch with a standby bastion and ProxyJump config pointing to both',
        'Open port 22 on app hosts',
        'Share one private key',
      ],
      1,
      'A standby bastion with a client ProxyJump list preserves the audited path during maintenance.'
    ),
  ],
  questions: [
    Q(
      TAGS.SEC,
      'Your bastion is compromised. What is the blast radius and how did you limit it?',
      ['What credentials live on the bastion?', 'Think agent forwarding.'],
      'No long-lived private keys on the bastion; use ProxyJump instead of agent forwarding, short-lived certificates, per-user accounts, and allow-listed destinations with session recording. App hosts accept only certs signed by the CA from the bastion subnet, so compromise yields a logged, time-boxed foothold, not a master key.',
      'We use agent forwarding for convenience',
      'A root user on the bastion can hijack your forwarded agent socket. What do you use instead?'
    ),
    Q(
      TAGS.TAIL,
      'Rollouts keep spiking p99 for 90 seconds. Where does the time go?',
      ['Cold caches, JIT, connection pools.', 'Readiness vs liveness.'],
      'New instances join before warm: empty caches, cold connection pools, JIT. Use a readiness gate that includes warm-up, slow-start weights at the LB, and surge-before-drain so capacity never drops below N.',
      'Add more instances',
      'Capacity is not the issue, since warm-up is. What LB setting changes this?'
    ),
    Q(
      TAGS.OBS,
      'Canary is "fine" on average. How do you decide to promote?',
      ['Compare, do not eyeball.', 'Same traffic, same time window.'],
      'Automated canary analysis: compare canary vs baseline on error rate, p99, saturation and business metrics over equal windows with minimum sample size and statistical thresholds; abort on any guardrail breach. Promotion in steps (5, 25, 50, 100).',
      'We watch the dashboard for 10 minutes',
      'Which traffic share gives statistical power at 8k QPS and 5% canary, and what is your abort condition?'
    ),
  ],
};

const bp04 = {
  id: 'edge-rate-limiter-waf',
  n: 4,
  title: 'Edge Rate Limiter & WAF Engine',
  short: 'Token bucket · WAF · Breaker',
  blurb:
    'WAF rules, distributed token buckets, circuit breakers, and explicit fail-open vs fail-closed policy.',
  baseQps: 30000,
  sla: { p99: 120, avail: '99.99%' },
  traffic: [
    { label: 'Normal', qps: 30000 },
    { label: 'Scraper wave', qps: 120000 },
    { label: 'L7 DDoS', qps: 600000 },
  ],
  failures: [
    {
      label: 'Counter store down (fail-open)',
      node: 'counters',
      lesson:
        'Fail-open keeps users happy but lets everything through. The origin must be protected by its own breaker.',
    },
    {
      label: 'WAF engine down',
      node: 'waf',
      lesson:
        'Fail-closed here means total outage. Decide per route: login fails closed, static content fails open.',
    },
    {
      label: 'Origin API down',
      node: 'api',
      lesson: 'Breaker opens, fallback serves stale content, origin DB stays quiet.',
    },
  ],
  nodes: [
    N('clients', 'Clients + Bots', 'client', 1, 20, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('waf', 'WAF Rules Engine', 'edge', 2, 3, 200000, {
      cmd: ['iptables', 'ufw'],
      task: ['how-check-and-open-firewall-ports'],
      err: ['err-net-connection-refused'],
      wf: ['open-and-verify-a-firewall-port'],
    }),
    N('deny', 'Block Page (403, cheap)', 'service', 3, 1, 50000, {
      cmd: ['grep', 'awk'],
      task: ['how-search-text-in-files'],
      wf: ['analyze-web-server-logs'],
    }),
    N('limiter', 'Token Bucket Limiter', 'service', 2, 2, 250000, {
      cmd: ['ss', 'netstat'],
      task: ['how-see-all-active-network-connections-and-states'],
      note: 'Key = api_key | ip | route. Refill rate = steady QPS; capacity = burst.',
    }),
    N('counters', 'Counter Store (Redis Cluster)', 'cache', 3, 2, 150000, {
      cmd: ['free', 'sysctl'],
      task: ['how-check-ram-and-swap-usage'],
      err: ['err-net-connection-timed-out'],
      sbx: 'token-bucket-lab',
      soft: true,
      note: 'Soft-fail = fail-open. Flip per route to fail-closed for abuse-prone endpoints.',
    }),
    N('breaker', 'Circuit Breaker', 'service', 4, 1, 300000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
      note: 'Closed, open, half-open. Trip on error rate and latency, not only on count.',
    }),
    N('api', 'Protected API', 'service', 2, 30, 40000, {
      cmd: ['strace', 'top'],
      task: ['how-trace-why-program-fails-silently', 'how-find-whats-eating-cpu'],
      err: ['err-k8s-crashloopbackoff'],
      wf: ['troubleshoot-slow-server'],
    }),
    N('fallback', 'Stale Fallback Cache', 'cache', 4, 2, 100000, {
      cmd: ['curl'],
      task: ['how-inspect-http-response-headers-and-redirects'],
    }),
    N('odb', 'Origin Database', 'db', 3, 12, 14000, {
      cmd: ['iostat'],
      task: ['how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
    }),
    N('cfg', 'Rules & Quota Config Push', 'ctrl', 4, 10, 2000, {
      cmd: ['kill', 'systemctl'],
      task: ['how-reload-program-config-without-restarting'],
      in: 0.0001,
    }),
    N('obs', 'Edge Metrics & Alerts', 'obs', 5, 5, 200000, {
      cmd: ['journalctl', 'tail'],
      task: ['how-watch-live-log-file', 'how-read-systemd-service-logs'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'clients>waf',
    'waf>limiter:0.92',
    'waf>deny:0.08|~blocked',
    'limiter>counters',
    'counters>breaker:0.95|allowed',
    'breaker>api',
    'breaker>fallback:0|~open',
    'api>odb:0.35',
    'cfg>waf:0.01|~rules',
    'cfg>limiter:0.01|~quotas',
    'api>obs:0.05|~metrics',
    'deny>obs:0.1|~blocked',
  ],
  steps: [
    S('Define who you protect from whom: abusive clients vs a fragile origin.', [
      'Budget: p99 added latency under 5ms at the edge',
      'Limits per api_key, IP and route, plus global shed',
      'Policy per route: fail-open or fail-closed',
    ]),
    S('WAF first (cheap rejects), then limiter, then the origin.', [
      'Reject bad traffic before spending counter-store capacity',
      'Stateless WAF replicas, consistent rule version',
      'Limiter keyed by identity, not just IP (NAT, CGNAT)',
    ]),
    S('Choose the counter algorithm and where state lives.', [
      'Token bucket (bursty) vs sliding window (strict)',
      'Local pre-check + async sync to Redis to cut round trips',
      'Shard counters by key; guard against hot keys',
    ]),
    S('Add breaker, fallback and load shedding.', [
      'Breaker trips on error and latency, with half-open probes',
      'Serve stale or static fallback while open',
      'Priority shedding: protect login and checkout first',
    ]),
    S('Make policy decisions observable.', [
      'Allowed, limited, blocked and fail-open counters per route',
      'Alert when fail-open is active',
      'Rule rollout canary with auto-rollback',
    ]),
  ],
  quiz: [
    Z(
      'Counter store is unreachable. Payments API is under attack. Policy?',
      'counters',
      [
        'Fail-open everywhere',
        'Fail-closed for sensitive routes with a local conservative limit, fail-open for low risk',
        'Return 500 for everything',
        'Disable the WAF',
      ],
      1,
      'Policy is per route: protect high-risk endpoints with local fallback limits instead of trusting an unavailable shared store.'
    ),
    Z(
      'A downstream is failing 70% of calls and retries are amplifying load. What do you add?',
      'breaker',
      [
        'More retries with no backoff',
        'Circuit breaker + retry budget + jittered backoff',
        'Bigger timeouts',
        'Disable limiter',
      ],
      1,
      'Retry budgets and breakers stop retry storms and give the dependency time to recover.'
    ),
  ],
  questions: [
    Q(
      TAGS.SEC,
      'Fail-open or fail-closed when the limiter store is down? Defend it.',
      ['Not a single answer.', 'Think abuse cost vs outage cost.'],
      'Decide per route by cost of abuse vs cost of outage: login, OTP and payments fail closed with a degraded local limiter; reads and static fail open. Always emit a fail-open metric and page if it lasts more than a few minutes. The origin has its own breaker as the last line.',
      'Always fail-open for availability',
      'Then an attacker only has to take down your Redis. How do you stop that?'
    ),
    Q(
      TAGS.PART,
      'One IP is a corporate NAT with 50k users. Your limiter keys by IP. What breaks?',
      ['Identity granularity.', 'Think about false positives.'],
      'Legit users get 429s. Key by authenticated identity or API key first, IP as a coarse secondary limit with a higher ceiling, add device fingerprints or signed tokens, and allow-list known NAT ranges with elevated quotas.',
      'Whitelist the IP',
      'What about mobile carrier CGNAT where you cannot whitelist?'
    ),
    Q(
      TAGS.TAIL,
      'The limiter adds a Redis round trip per request. At p99 it hurts. Options?',
      ['Avoid the network hop on the hot path.', 'Accept approximate limits.'],
      'Local token buckets with periodic batch sync (lease tokens in chunks), consistent hashing so one key hits one limiter node, and approximate counting (local + gossip). Trade strictness for latency; the global cap is enforced within a small error margin.',
      'Use a faster Redis',
      'What error margin is acceptable for a 100 req/min plan and how do you bound it?'
    ),
  ],
};

const bp05 = {
  id: 'search-indexing-pipeline',
  n: 5,
  title: 'Search & Indexing Pipeline',
  short: 'CDC · Indexers · Eventual',
  blurb:
    'WAL/CDC feeds async indexers into search shards; embrace eventual consistency and measure freshness.',
  baseQps: 12000,
  sla: { p99: 400, avail: '99.9%' },
  traffic: [
    { label: 'Normal', qps: 12000 },
    { label: 'Black Friday', qps: 48000 },
    { label: 'Mass import', qps: 120000 },
  ],
  failures: [
    {
      label: 'CDC connector stalls',
      node: 'cdc',
      lesson:
        'Search stays up but goes stale. Freshness SLO breach is a silent failure unless you alert on lag.',
    },
    {
      label: 'Search replicas down',
      node: 'sreplica',
      lesson:
        'Reads fall to primaries and compete with indexing: separate read and write capacity.',
    },
    {
      label: 'Primary DB down',
      node: 'oltp',
      lesson:
        'Writes stop, but search keeps serving existing data. Decoupling via the log buys read availability.',
    },
  ],
  nodes: [
    N('writers', 'App Writers', 'client', 1, 20, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      in: 0.1,
    }),
    N('searchers', 'Searchers (Users)', 'client', 1, 30, 1e9, {
      cmd: ['curl'],
      task: ['how-test-if-website-or-server-is-reachable'],
      wf: ['test-an-api-from-the-terminal'],
      in: 0.9,
    }),
    N('oltp', 'Primary DB (source of truth)', 'db', 2, 15, 3000, {
      cmd: ['iostat', 'df'],
      task: ['how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
      wf: ['free-up-disk-space'],
    }),
    N('wal', 'WAL / CDC Log', 'queue', 2, 5, 80000, {
      cmd: ['df', 'du'],
      task: ['how-find-biggest-folders-eating-disk', 'how-fix-disk-full-but-du-shows-space'],
      err: ['err-docker-no-space-left-on-device'],
      note: 'Replication slot lag can fill the primary disk. Monitor retained WAL bytes.',
    }),
    N('cdc', 'CDC Connector', 'worker', 3, 20, 30000, {
      cmd: ['journalctl', 'systemctl'],
      task: ['how-check-and-restart-systemd-service'],
      wf: ['investigate-service-failure'],
      sbx: 'cdc-lag-lab',
    }),
    N('bus', 'Change Topic', 'queue', 3, 6, 150000, {
      cmd: ['iostat'],
      task: ['how-measure-disk-read-write-latency'],
    }),
    N('indexer', 'Async Index Workers', 'worker', 3, 40, 12000, {
      cmd: ['top', 'nice'],
      task: ['how-find-whats-eating-cpu', 'how-run-heavy-task-at-low-priority'],
      wf: ['troubleshoot-slow-server'],
    }),
    N('sprimary', 'Search Shards (primary)', 'db', 3, 25, 10000, {
      cmd: ['vmstat', 'free'],
      task: ['how-check-ram-and-swap-usage'],
      err: ['err-k8s-oomkilled'],
    }),
    N('sreplica', 'Search Replicas', 'db', 3, 18, 25000, {
      cmd: ['sar', 'iostat'],
      task: ['how-check-historical-cpu-memory-spikes'],
    }),
    N('sapi', 'Search API', 'service', 2, 12, 30000, {
      cmd: ['ss', 'strace'],
      task: ['how-check-which-process-uses-a-port'],
      err: ['err-net-connection-timed-out'],
    }),
    N('qcache', 'Query Result Cache', 'cache', 3, 2, 100000, {
      cmd: ['free'],
      task: ['how-check-if-system-is-swapping-heavily'],
      soft: true,
    }),
    N('dlq', 'Poison Doc DLQ', 'queue', 4, 6, 10000, {
      cmd: ['grep', 'sort', 'uniq'],
      task: ['how-sort-and-deduplicate-lines'],
    }),
    N('reindex', 'Reindex & Alias Swap', 'ctrl', 4, 30, 500, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
      in: 0.0001,
      note: 'Build a new index in the background, flip an alias atomically.',
    }),
    N('lagmon', 'Index Freshness Monitor', 'obs', 5, 5, 100000, {
      cmd: ['journalctl', 'tail'],
      task: ['how-watch-live-log-file'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'writers>oltp',
    'oltp>wal:1|~WAL',
    'wal>cdc',
    'cdc>bus',
    'bus>indexer',
    'indexer>sprimary:0.97',
    'indexer>dlq:0.03|~poison',
    'sprimary>sreplica:1|~segments',
    'searchers>sapi',
    'sapi>qcache',
    'qcache>sreplica:0.4|miss',
    'reindex>sprimary:1|~alias',
    'sreplica>lagmon:0.05|~lag',
    'indexer>lagmon:0.02|~lag',
  ],
  steps: [
    S('Freshness is the SLO: p99 documents searchable within 5s; queries under 400ms.', [
      'Define staleness budget per entity type',
      'Search is a derived view: DB is the source of truth',
      'Rebuild-from-scratch time is a requirement',
    ]),
    S('DB to WAL/CDC to topic to indexers to shards; search API on the read side.', [
      'Never dual-write DB and index from the app',
      'CDC gives ordering and replayability',
      'Indexers are idempotent upserts by doc id + version',
    ]),
    S('Shard and cache the read path.', [
      'Shard by doc_id; replicas for read scale',
      'Cache top queries with short TTL',
      'Version numbers to reject out-of-order updates',
    ]),
    S('Plan poison docs, backfills and rebuilds.', [
      'DLQ for unindexable docs',
      'Throttle bulk imports so they cannot starve live updates',
      'Zero-downtime reindex with alias swap',
    ]),
    S('Measure freshness, not just uptime.', [
      'End-to-end lag: commit time to searchable time',
      'WAL retained bytes and slot lag',
      'Zero-result and error rates per query class',
    ]),
  ],
  quiz: [
    Z(
      'Product team sees updated prices in the DB but old prices in search for 40s. Which design flaw is most likely?',
      'cdc',
      [
        'Search shards too large',
        'CDC/indexer lag with no freshness alert or backpressure on bulk jobs',
        'API gateway timeouts',
        'Query cache is disabled',
      ],
      1,
      'The derived view is behind. Alert on pipeline lag and throttle bulk imports.'
    ),
    Z(
      'Why avoid app-level dual writes (DB then search)?',
      'oltp',
      [
        'It is slower',
        'Partial failure leaves them permanently divergent; CDC from the log is the single ordered source',
        'Search cannot accept writes',
        'It costs more',
      ],
      1,
      'Dual writes cannot be atomic across two systems; derive the index from the committed log.'
    ),
  ],
  questions: [
    Q(
      TAGS.CAP,
      'Users complain search is "wrong" for a few seconds after edits. Is that a bug?',
      ['Define the consistency model you promised.', 'Which reads need strong consistency?'],
      'It is the designed trade-off: search is eventually consistent with a stated freshness SLO. For flows needing immediacy (the author just edited), read the item from the primary or merge a recent-writes overlay. Communicate the SLO and show a freshness metric.',
      'We should make search strongly consistent',
      'At what cost to write latency and availability, and would you do it for all queries or only the author view?'
    ),
    Q(
      TAGS.BP,
      'A 50M-row backfill is running. Live updates are now 20 minutes stale. What went wrong?',
      ['Shared queue, shared workers.', 'Priority.'],
      'Bulk and live traffic shared the same topic and indexer capacity. Isolate them: separate topics or priority lanes, rate-limit the backfill, and give live updates reserved capacity. Use bulk-index APIs with refresh disabled, then refresh at the end.',
      'Add more indexers',
      'Search shards are now the bottleneck. What tells you that before it hurts?'
    ),
    Q(
      TAGS.OBS,
      'The primary DB disk filled at 3 a.m. and search was just a consumer. How?',
      ['Think replication slots.', 'Who is not reading?'],
      'A stalled CDC consumer pins the replication slot, so WAL cannot be recycled and fills the disk. Monitor retained WAL per slot, alert before 50% of free space, set max_slot_wal_keep_size and have a runbook to drop and re-snapshot.',
      'We will add disk',
      'That only delays it. What guard turns a stuck consumer into an alert instead of an outage?'
    ),
  ],
};

const bp06 = {
  id: 'realtime-presence-fanout',
  n: 6,
  title: 'Real-Time Presence & Fan-Out',
  short: 'WebSockets · Pub/Sub · Backpressure',
  blurb:
    'Sticky WebSocket gateways, TTL presence, pub/sub fan-out with per-connection backpressure and reconnect-storm control.',
  baseQps: 15000,
  sla: { p99: 200, avail: '99.95%' },
  traffic: [
    { label: 'Normal', qps: 15000 },
    { label: 'Live event', qps: 70000 },
    { label: 'Reconnect storm', qps: 220000 },
  ],
  failures: [
    {
      label: 'Gateway fleet restarts',
      node: 'gw',
      lesson:
        'Every client reconnects at once. Jitter and admission control decide whether this is a blip or an outage.',
    },
    {
      label: 'Pub/sub bus down',
      node: 'bus',
      lesson:
        'Delivery halts but presence heartbeats still land; degrade to polling or push fallback.',
    },
    {
      label: 'Presence store down',
      node: 'pstore',
      lesson:
        'Soft-fail: presence becomes stale or unknown. Show last-known state instead of blocking chat.',
    },
  ],
  nodes: [
    N('clients', 'Web & Mobile Clients', 'client', 1, 40, 1e9, {
      cmd: ['curl', 'nc'],
      task: ['how-test-if-specific-tcp-port-is-open'],
      err: ['err-net-reset-by-peer'],
    }),
    N('jitter', 'Reconnect Jitter / Admission Gate', 'edge', 2, 3, 120000, {
      cmd: ['ss', 'sysctl'],
      task: [
        'how-see-all-active-network-connections-and-states',
        'how-inspect-kernel-parameters-with-sysctl',
      ],
      err: ['err-net-connection-refused'],
      note: 'Exponential backoff + full jitter on the client; token admission on the server.',
    }),
    N('lb', 'WS Load Balancer (sticky)', 'lb', 2, 2, 150000, {
      cmd: ['ss', 'netstat'],
      task: ['how-find-what-is-using-a-network-port'],
      wf: ['find-what-uses-a-port'],
    }),
    N('gw', 'WebSocket Gateways', 'service', 2, 8, 60000, {
      cmd: ['lsof', 'ss'],
      task: ['how-fix-too-many-open-files-error', 'how-check-kernel-inotify-watcher-limit'],
      err: ['err-address-already-in-use'],
      wf: ['troubleshoot-slow-server'],
      sbx: 'ws-fanout-lab',
      note: 'File descriptors, memory per connection, and heartbeats are the scaling limits.',
    }),
    N('presence', 'Presence Service', 'service', 3, 4, 20000, {
      cmd: ['top'],
      task: ['how-find-whats-eating-cpu'],
    }),
    N('pstore', 'Presence Store (TTL keys)', 'cache', 3, 2, 120000, {
      cmd: ['free'],
      task: ['how-check-ram-and-swap-usage'],
      soft: true,
      err: ['err-net-connection-timed-out'],
    }),
    N('bus', 'Pub/Sub Bus (sharded channels)', 'queue', 3, 4, 200000, {
      cmd: ['tcpdump', 'iostat'],
      task: ['how-capture-live-network-packets-on-port'],
      wf: ['capture-and-inspect-traffic'],
    }),
    N('fanout', 'Fan-out Workers', 'worker', 3, 12, 80000, {
      cmd: ['nice', 'top'],
      task: ['how-limit-cpu-priority-of-heavy-job'],
      note: 'Large rooms: fan-out on read (pull) beyond a threshold; small rooms: fan-out on write.',
    }),
    N('buffers', 'Per-Connection Send Buffers', 'service', 4, 3, 90000, {
      cmd: ['free', 'vmstat'],
      task: ['how-check-if-system-is-swapping-heavily'],
      err: ['err-k8s-oomkilled'],
      note: 'Bounded buffer per connection: drop oldest, coalesce, or disconnect slow consumers.',
    }),
    N('push', 'Push Fallback (APNs/FCM)', 'service', 4, 60, 6000, {
      cmd: ['curl'],
      task: ['how-inspect-http-response-headers-and-redirects'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('obs', 'Connection & Lag Metrics', 'obs', 5, 5, 150000, {
      cmd: ['journalctl', 'watch'],
      task: ['how-watch-live-log-file'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'clients>jitter',
    'jitter>lb',
    'lb>gw',
    'gw>presence:0.3|heartbeat',
    'presence>pstore',
    'gw>bus:0.7|publish',
    'bus>fanout',
    'fanout>buffers',
    'buffers>push:0.05|offline',
    'gw>obs:0.02|~conns',
    'buffers>obs:0.05|~drops',
  ],
  steps: [
    S('Quantify connections, not just QPS: concurrent sockets, msgs/sec/room, fan-out factor.', [
      'Peak concurrent connections per region',
      'Max room size and message rate',
      'Presence accuracy target (e.g. within 30s)',
    ]),
    S('Client to sticky LB to gateways; presence and message planes split.', [
      'Gateways are stateful per connection, stateless per message',
      'Presence on TTL heartbeats, not on socket events alone',
      'Gateways subscribe to channels only for connected users',
    ]),
    S('Shard pub/sub channels and pick a fan-out strategy.', [
      'Shard channels by room_id; avoid one global channel',
      'Hybrid fan-out: write for small rooms, read for huge rooms',
      'Presence batched and throttled (do not broadcast every flap)',
    ]),
    S('Bounded buffers, slow-consumer policy and reconnect-storm defences.', [
      'Bounded per-connection buffer + drop/coalesce policy',
      'Client backoff with full jitter; server admission control',
      'Push fallback for offline devices',
    ]),
    S('Watch the connection fleet.', [
      'Connected sockets, FD usage, memory per conn',
      'Delivery latency p99 (publish to client ack)',
      'Drop and disconnect counters by cause',
    ]),
  ],
  quiz: [
    Z(
      'A deploy restarts all gateways. Ten seconds later the LB and auth service fall over. Why?',
      'jitter',
      [
        'TLS certificates expired',
        'Synchronized reconnect storm with no jitter or admission control',
        'Presence TTL too long',
        'Pub/sub bus shard imbalance',
      ],
      1,
      'Clients reconnect in lockstep. Use full jitter and server-side admission so load ramps.'
    ),
    Z(
      'A slow mobile client lets its send buffer grow unbounded. Fix?',
      'buffers',
      [
        'Larger heap',
        'Bounded buffer with drop/coalesce policy and disconnect for persistent slow consumers',
        'Retry forever',
        'Disable heartbeats',
      ],
      1,
      'Backpressure must be per-connection and bounded so one client cannot take down the gateway.'
    ),
  ],
  questions: [
    Q(
      TAGS.BP,
      'One client on a bad network is 5 seconds behind. What stops it from hurting everyone?',
      ['Where does the unsent data live?', 'Bounded versus unbounded.'],
      'A bounded per-connection queue. When full: coalesce (keep latest state per key, e.g. presence), drop oldest for ephemeral events, or close with a resume token so the client replays from a sequence number. Never let fan-out workers block on a slow socket; use non-blocking writes and per-connection tasks.',
      'We buffer in memory until they catch up',
      'What is the memory math with 1M connections at 256KB each and what does the OOM killer do to your gateway?'
    ),
    Q(
      TAGS.TAIL,
      'Delivery p99 is 4s during a live event but the bus looks healthy. Where is the time?',
      ['Fan-out amplification.', 'Largest room.'],
      'Fan-out amplification in the biggest rooms: one publish becomes N writes on a few gateways. Hot rooms need sharded subscription trees, batching, per-room workers and read-side fan-out; measure per-room delivery latency, not the fleet average.',
      'Add more bus nodes',
      'Which room has 800k members, and how do you shard one logical room across gateways?'
    ),
    Q(
      TAGS.CAP,
      'Is presence strongly consistent? Should it be?',
      ['What does wrong cost the user?', 'Heartbeats and TTLs.'],
      'No. Presence is soft state: heartbeats refresh TTL keys, so it is eventually consistent and tolerant to partitions. Strong consistency costs availability for a feature where a few seconds of error is acceptable. Use last-known state with a staleness marker, and debounce flaps.',
      'Use a consensus store for exactness',
      'At 1M heartbeats/sec, what would that cost, and who actually needs exactness (billing, moderation)?'
    ),
  ],
};

const bp07 = {
  id: 'object-storage-signed-cdn',
  n: 7,
  title: 'Object Storage & Signed Media CDN',
  short: 'Presign · Shield · Invalidate',
  blurb:
    'Presigned direct uploads, async transcoding, signed URL verification at the edge, origin shield and cache invalidation.',
  baseQps: 25000,
  sla: { p99: 100, avail: '99.99%' },
  traffic: [
    { label: 'Normal', qps: 25000 },
    { label: 'Viral video', qps: 150000 },
    { label: 'Cold cache after purge', qps: 60000 },
  ],
  failures: [
    {
      label: 'Origin shield down',
      node: 'shield',
      lesson:
        'Every PoP now hits the origin directly. Misses multiply by PoP count (origin stampede).',
    },
    {
      label: 'Object store throttling',
      node: 's3',
      lesson:
        'Prefix hot-spotting or request-rate limits. Shield and long TTLs absorb read pressure.',
    },
    {
      label: 'Signer / KMS down',
      node: 'iam',
      lesson:
        'Uploads fail but existing signed URLs keep playing. Keep signing keys cached with rotation overlap.',
    },
  ],
  nodes: [
    N('viewers', 'Viewers', 'client', 1, 35, 1e9, {
      cmd: ['curl'],
      task: ['how-inspect-http-response-headers-and-redirects'],
      in: 0.97,
    }),
    N('uploader', 'Uploaders (Browser/App)', 'client', 1, 60, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      in: 0.03,
    }),
    N('authz', 'Edge Signed-URL Verifier', 'edge', 2, 2, 600000, {
      cmd: ['openssl'],
      task: ['how-check-ssl-tls-certificate-expiration', 'how-verify-file-checksums'],
      err: ['err-net-ssl-cert-name-mismatch'],
      note: 'HMAC or asymmetric signature + expiry + path scope + optional IP binding.',
    }),
    N('cdn', 'CDN Edge PoPs', 'cdn', 2, 6, 500000, {
      cmd: ['curl', 'dig'],
      task: ['how-lookup-dns-records'],
      err: ['err-net-dns-nxdomain'],
      sbx: 'cdn-shield-lab',
    }),
    N('shield', 'Origin Shield (regional cache)', 'cdn', 3, 12, 80000, {
      cmd: ['curl'],
      task: ['how-inspect-http-response-headers-and-redirects'],
      note: 'Collapses PoP misses into one origin fetch per object.',
    }),
    N('s3', 'Object Store (Origin)', 'storage', 2, 35, 30000, {
      cmd: ['aws-s3-cp', 'aws-s3-ls', 'aws-s3-sync'],
      task: ['how-sync-folders-incrementally', 'how-split-large-file-into-chunks'],
      wf: ['publish-a-static-site-to-s3'],
      err: ['err-no-space-left-on-device'],
    }),
    N('api', 'Upload API (presign)', 'service', 2, 15, 6000, {
      cmd: ['curl', 'jq'],
      task: ['how-download-file-or-test-api-with-curl'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('iam', 'Signer / KMS Keys', 'ctrl', 3, 10, 5000, {
      cmd: ['aws-iam-get-user', 'aws-sts-get-caller-identity'],
      task: ['how-check-who-am-i-and-groups'],
      err: ['err-permission-denied'],
      wf: ['grant-limited-admin-access'],
    }),
    N('meta', 'Metadata DB', 'db', 3, 10, 8000, {
      cmd: ['iostat'],
      task: ['how-check-disk-io-bottlenecks'],
    }),
    N('evt', 'Object Event Queue', 'queue', 4, 5, 60000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
    }),
    N('transcode', 'Transcode Workers', 'worker', 4, 60, 2000, {
      cmd: ['nice', 'top'],
      task: ['how-run-heavy-task-at-low-priority', 'how-throttle-io-of-heavy-filesystem-job'],
      err: ['err-k8s-oomkilled'],
    }),
    N('purge', 'Invalidation Service', 'ctrl', 4, 20, 500, {
      cmd: ['curl'],
      task: ['how-inspect-http-response-headers-and-redirects'],
      in: 0.0001,
      note: 'Prefer versioned URLs (immutable) over purges. Purge only for takedowns.',
    }),
    N('obs', 'Hit-Ratio & Egress Dashboards', 'obs', 5, 5, 200000, {
      cmd: ['aws-logs-tail', 'awk'],
      task: ['how-watch-live-log-file'],
      wf: ['analyze-web-server-logs'],
    }),
  ],
  edges: [
    'viewers>authz',
    'authz>cdn',
    'cdn>shield:0.08|miss',
    'shield>s3:0.25|miss',
    'uploader>api',
    'api>iam|sign',
    'api>meta:1|~record',
    'uploader>s3:1|PUT presigned',
    's3>evt:1|~event',
    'evt>transcode',
    'transcode>meta:1|~renditions',
    'purge>cdn:0.01|~purge',
    'cdn>obs:0.02|~logs',
  ],
  steps: [
    S('Quantify bytes, not requests: egress GB/s, hit ratio target, upload size.', [
      'Target cache hit ratio and origin egress budget',
      'Content immutability: versioned keys vs mutable',
      'Retention, takedown and compliance (purge SLA)',
    ]),
    S(
      'Browsers upload straight to object storage via presigned URLs; viewers fetch through the CDN.',
      [
        'API only signs; bytes never traverse app servers',
        'Short-lived, scoped, single-purpose signatures',
        'Edge verifies signature before touching cache',
      ]
    ),
    S('Origin shield, TTL policy and key design.', [
      'Shield collapses misses across PoPs',
      'Immutable assets: content-hash keys, 1-year TTL',
      'Random key prefix to avoid storage hot partitions',
    ]),
    S('Async processing and failure containment.', [
      'Object events trigger transcode via a queue',
      'Resumable multipart uploads; abort incomplete parts',
      'Purge rate limits and staged invalidation',
    ]),
    S('Observe the cache and the bill.', [
      'Hit ratio by PoP and content type',
      'Origin egress and 5xx at shield',
      'Signed URL rejection reasons (expired, bad sig)',
    ]),
  ],
  quiz: [
    Z(
      'A purge of /videos/* causes origin 5xx. Why and what is the fix?',
      'shield',
      [
        'The CDN is broken',
        'Cold-cache stampede: stage the purge, rely on the shield, use versioned URLs and stale-while-revalidate',
        'TTL too long',
        'Presigned URLs expired',
      ],
      1,
      'A global purge synchronizes misses. Version the URLs and avoid mass purges.'
    ),
    Z(
      'Presigned PUT URLs are leaked in logs. Which mitigation matters most?',
      'api',
      [
        'Longer expiry',
        'Short expiry, bound to key, content-type and size, and one-time use where possible',
        'Encrypt logs only',
        'Disable HTTPS',
      ],
      1,
      'Constrain scope: key, size, type and a short window; redact URLs from logs.'
    ),
  ],
  questions: [
    Q(
      TAGS.CACHE,
      'You need to take down an infringing video globally within 5 minutes. Design it.',
      ['Purge is not enough: signed URLs may already be out there.', 'Two layers.'],
      'Two-layer kill: (1) metadata flag checked by the edge verifier or a short-TTL deny-list so signatures for that object stop validating immediately; (2) CDN purge by surrogate key/tag to evict the cached bytes, shielded and rate-limited. Keep signed URL TTLs short so exposure is bounded anyway.',
      'Just purge the CDN',
      'A purge takes minutes to propagate and the URL still works against the origin. What closes that gap?'
    ),
    Q(
      TAGS.SEC,
      'Explain how a signed URL is validated at the edge and how it can be abused.',
      ['What is signed? What is not?', 'Replay, sharing, clock skew.'],
      'The edge recomputes HMAC/verifies a signature over path + expiry (+ optional IP/UA scope) using a rotated key set. Abuse: link sharing within TTL, replay, key leakage, clock skew rejection. Mitigate with short TTLs, scoped claims, key rotation with overlap, and per-token rate limits.',
      'We use a long expiry for convenience',
      'Long expiry plus public sharing equals free egress for strangers. How do you cap it without breaking resumable downloads?'
    ),
    Q(
      TAGS.TAIL,
      'First-byte latency is great at the edge but p99 is bad in one region. Why?',
      ['Hit ratio is not uniform.', 'Miss path length.'],
      'A low-traffic PoP has a cold cache, so more requests take the miss path (shield, origin). Fix with tiered caching, prefetch of popular objects, larger cache footprint, and regional shields closer to those PoPs. Slice latency by hit vs miss.',
      'The CDN vendor is slow there',
      'How do you prove it from headers alone and what cache-status field do you log?'
    ),
  ],
};

const bp08 = {
  id: 'distributed-job-scheduler',
  n: 8,
  title: 'Distributed Job Scheduler & Cron Fleet',
  short: 'Leases · Leader · Retries',
  blurb:
    'Leader election with fencing, lease-based workers, clock-skew defence, and retry/DLQ semantics for fleet-wide cron.',
  baseQps: 3000,
  sla: { p99: 300, avail: '99.95%' },
  traffic: [
    { label: 'Normal', qps: 3000 },
    { label: 'Top of the hour', qps: 18000 },
    { label: 'Missed-run catch-up', qps: 40000 },
  ],
  failures: [
    {
      label: 'Leader crash',
      node: 'sched',
      lesson:
        'Jobs are not lost (they are in the store) but nothing fires until a new leader holds the lease. Failover time is your delay budget.',
    },
    {
      label: 'Job store down',
      node: 'jobdb',
      lesson:
        'No submits, no polling. Workers with leases finish what they hold; a replica cannot safely schedule.',
    },
    {
      label: 'Worker fleet saturated',
      node: 'workers',
      lesson:
        'Ready queue depth grows; leases expire and jobs re-run unless handlers are idempotent.',
    },
  ],
  nodes: [
    N('clients', 'Job Submitters', 'client', 1, 20, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      in: 0.7,
    }),
    N('cron', 'Cron Trigger Fleet', 'service', 2, 5, 20000, {
      cmd: ['crontab', 'cron', 'anacron'],
      task: ['how-schedule-recurring-job-with-cron'],
      wf: ['schedule-a-recurring-backup'],
      err: ['err-command-not-found'],
      in: 0.3,
      note: 'Each trigger computes the next fire time deterministically; the store dedupes by (job_id, fire_time).',
    }),
    N('api', 'Scheduler API', 'service', 2, 15, 8000, {
      cmd: ['ss'],
      task: ['how-check-which-process-uses-a-port'],
      err: ['err-address-already-in-use'],
    }),
    N('jobdb', 'Job Store (Postgres)', 'db', 2, 14, 7000, {
      cmd: ['iostat', 'df'],
      task: ['how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
      sbx: 'job-lease-lab',
      note: 'SELECT ... FOR UPDATE SKIP LOCKED for claim; unique (job_id, fire_time).',
    }),
    N('lead', 'Leader Election (lease + fencing)', 'ctrl', 3, 8, 3000, {
      cmd: ['systemctl', 'journalctl'],
      task: ['how-check-and-restart-systemd-service'],
      wf: ['investigate-service-failure'],
      in: 0.001,
      note: 'Fencing token increments on each election; stale leaders are rejected by the store.',
    }),
    N('clock', 'NTP / Clock-Skew Guard', 'ctrl', 4, 5, 3000, {
      cmd: ['date', 'uptime'],
      task: ['how-set-timezone-and-check-ntp-sync'],
      in: 0.001,
    }),
    N('sched', 'Scheduler Leader', 'service', 3, 12, 6000, {
      cmd: ['top', 'strace'],
      task: ['how-find-whats-eating-cpu', 'how-trace-why-program-fails-silently'],
    }),
    N('ready', 'Ready Queue', 'queue', 3, 5, 50000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
    }),
    N('workers', 'Worker Fleet (leased)', 'worker', 3, 60, 5000, {
      cmd: ['kill', 'pkill', 'nohup'],
      task: ['how-force-kill-stuck-process', 'how-keep-program-running-after-closing-terminal'],
      vis: ['kill-process-group', 'setsid-daemon-detach'],
      wf: ['keep-a-job-running-after-logout', 'stop-a-runaway-process'],
    }),
    N('retry', 'Retry + Backoff Queue', 'queue', 4, 6, 8000, {
      cmd: ['at', 'atq'],
      task: ['how-schedule-recurring-job-with-cron'],
    }),
    N('dlq', 'Dead Jobs (manual review)', 'queue', 4, 6, 4000, {
      cmd: ['grep', 'sort'],
      task: ['how-search-text-in-files'],
    }),
    N('obs', 'Missed-Run & Duration Monitor', 'obs', 5, 5, 60000, {
      cmd: ['journalctl', 'tail'],
      task: ['how-read-systemd-service-logs', 'how-watch-live-log-file'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'clients>api',
    'api>jobdb',
    'cron>jobdb',
    'jobdb>sched:1|poll due',
    'lead>sched:1|~lease',
    'clock>sched:1|~skew',
    'sched>ready',
    'ready>workers',
    'workers>retry:0.1|~fail',
    'retry>dlq:0.1|~exhausted',
    'workers>obs:0.05|~durations',
    'dlq>obs:1|~alerts',
  ],
  steps: [
    S(
      'Spell out the guarantees: at-least-once, no double-fire for non-idempotent jobs, bounded fire delay.',
      [
        'Max acceptable fire delay (e.g. under 5s)',
        'Which jobs are idempotent and which are not',
        'Time zone and DST policy',
      ]
    ),
    S('Triggers, durable store, a single logical scheduler, queue, workers.', [
      'Store is the source of truth; schedulers are replaceable',
      'One leader owns scheduling; standbys watch the lease',
      'Workers claim jobs with a lease and heartbeat',
    ]),
    S('Leader election, fencing tokens and sharded polling.', [
      'Lease with TTL; fencing token on every write',
      'Shard job space by hash so followers can scale polling',
      'Spread top-of-the-hour jobs with jitter',
    ]),
    S('Retries, timeouts, poison jobs and clock skew.', [
      'Exponential backoff with max attempts then DLQ',
      'Lease expiry reclaims jobs from dead workers',
      'Use store time (or logical clocks), not worker wall clocks',
    ]),
    S('Alert on silence.', [
      'Missed-run detector (expected vs fired)',
      'Job duration p99 and queue age',
      'Leader changes per hour',
    ]),
  ],
  quiz: [
    Z(
      'Two schedulers both think they are leader after a GC pause and fire a job twice. What prevents the damage?',
      'lead',
      [
        'Faster heartbeats',
        'Fencing tokens validated by the job store, plus idempotent claim by (job_id, fire_time)',
        'More schedulers',
        'Longer lease',
      ],
      1,
      'Leases alone are not safe under pauses; the store must reject stale tokens.'
    ),
    Z(
      'A worker is killed mid-job. Its job never reruns. Likely gap?',
      'workers',
      ['Missing lease expiry and reclaim', 'Queue too small', 'Cron syntax', 'Missing DLQ'],
      0,
      'Without lease expiry and reclaim, in-flight jobs are orphaned forever.'
    ),
  ],
  questions: [
    Q(
      TAGS.CAP,
      'Why is a lease not enough for mutual exclusion?',
      ['What if the leader pauses?', 'Who checks the token?'],
      'A paused leader (GC, VM stall) wakes after the lease expired and still acts. Fencing: each election gets a monotonically increasing token that the storage layer validates on every write, rejecting stale leaders. Safety lives in the resource, not in the clock.',
      'We set the lease TTL high',
      'Higher TTL slows failover and still fails under long pauses. What is the real tradeoff?'
    ),
    Q(
      TAGS.TAIL,
      'At the top of every hour, jobs start 40 seconds late. Why?',
      ['Thundering herd.', 'Everyone picked :00.'],
      'Synchronized schedules create a spike on the store, queue and workers. Add jitter or spread by hash within a window for tolerant jobs, pre-warm capacity, scale workers on schedule, and claim in batches instead of per-job polling.',
      'Scale the database',
      'Does a bigger DB fix queue depth and cold workers too? What do you precompute for next hour?'
    ),
    Q(
      TAGS.OBS,
      'How do you know a cron job did not run?',
      ['Absence of evidence.', 'Dead-man switch.'],
      'Expected-run tracking: the scheduler writes the expected fire time; success heartbeats close it; alert if no heartbeat within the grace window. Also alert on duration anomalies and leader flapping. Cron failing silently is the default; this makes it loud.',
      'We check logs on failure',
      'There are no logs when nothing ran. What signal exists in that case?'
    ),
    Q(
      TAGS.SEC,
      'A tenant uploads a job that loops forever and eats the fleet. Contain it.',
      ['Budgets and isolation.', 'Per-tenant limits.'],
      'Per-tenant concurrency quotas, hard timeouts with kill of the whole process group, cgroup CPU/memory limits, separate queues for noisy tenants, and priority classes. Failure of one tenant must not reduce fleet capacity below the SLO.',
      'Use autoscaling',
      'Autoscaling turns a runaway job into a runaway bill. What limits cost?'
    ),
  ],
};

const bp09 = {
  id: 'ledger-payment-idempotency',
  n: 9,
  title: 'Ledger & Payment Idempotency Core',
  short: 'Journal · Outbox · Recon',
  blurb:
    'Double-entry append-only journal, idempotency keys, transactional outbox and daily reconciliation against the bank.',
  baseQps: 2500,
  sla: { p99: 500, avail: '99.99%' },
  traffic: [
    { label: 'Normal', qps: 2500 },
    { label: 'Payday', qps: 9000 },
    { label: 'Retry storm', qps: 25000 },
  ],
  failures: [
    {
      label: 'Idempotency store down',
      node: 'idem',
      lesson:
        'Hard fail (fail-closed): never process money requests without dedupe, or retries double-charge.',
    },
    {
      label: 'PSP timeout',
      node: 'psp',
      lesson:
        'Outcome unknown. Never assume failure: record pending, query by idempotency key, reconcile.',
    },
    {
      label: 'Outbox relay stalled',
      node: 'relay',
      lesson:
        'Ledger is correct but downstream systems lag. Alert on outbox age; do not dual-write.',
    },
  ],
  nodes: [
    N('clients', 'Payment Clients', 'client', 1, 30, 1e9, {
      cmd: ['curl'],
      task: ['how-download-file-or-test-api-with-curl'],
      wf: ['test-an-api-from-the-terminal'],
    }),
    N('gw', 'Payments API (Idempotency-Key)', 'edge', 2, 8, 20000, {
      cmd: ['curl', 'openssl'],
      task: [
        'how-inspect-http-response-headers-and-redirects',
        'how-check-ssl-tls-certificate-expiration',
      ],
      err: ['err-net-ssl-certificate-problem'],
    }),
    N('idem', 'Idempotency Store', 'cache', 3, 3, 40000, {
      cmd: ['free'],
      task: ['how-check-ram-and-swap-usage'],
      err: ['err-net-connection-refused'],
      sbx: 'idempotency-lab',
      note: 'Key -> request hash + response. Same key, different body = 422.',
    }),
    N('svc', 'Payment Service', 'service', 2, 20, 6000, {
      cmd: ['strace', 'ss'],
      task: ['how-trace-why-program-fails-silently'],
      wf: ['investigate-service-failure'],
    }),
    N('risk', 'Fraud / Risk Check', 'service', 3, 25, 8000, {
      cmd: ['top'],
      task: ['how-find-whats-eating-cpu'],
    }),
    N('ledger', 'Ledger DB (double-entry journal)', 'db', 2, 18, 3500, {
      cmd: ['iostat', 'df', 'fsck'],
      task: ['how-check-disk-io-bottlenecks', 'how-check-and-repair-ext4-filesystem'],
      err: ['err-fs-read-only-file-system', 'err-no-space-left-on-device'],
      wf: ['check-and-repair-a-filesystem'],
      note: 'Append-only. Debits = credits per transaction. Corrections are new entries, never UPDATEs.',
    }),
    N('outbox', 'Transactional Outbox', 'queue', 3, 4, 20000, {
      cmd: ['watch'],
      task: ['how-run-command-repeatedly-and-watch-changes'],
      note: 'Event row is written in the same DB transaction as the journal entry.',
    }),
    N('relay', 'Outbox Relay (poll / CDC)', 'worker', 3, 15, 15000, {
      cmd: ['systemctl'],
      task: ['how-check-and-restart-systemd-service'],
    }),
    N('bus', 'Event Bus', 'queue', 4, 5, 60000, {
      cmd: ['iostat'],
      task: ['how-measure-disk-read-write-latency'],
    }),
    N('psp', 'PSP / Bank Adapter', 'service', 2, 120, 2500, {
      cmd: ['curl', 'mtr'],
      task: [
        'how-test-network-and-port-connectivity',
        'how-trace-network-hops-to-find-where-traffic-stops',
      ],
      err: ['err-net-connection-timed-out', 'err-net-reset-by-peer'],
      wf: ['trace-a-slow-connection'],
    }),
    N('stmt', 'Bank Statement Feed', 'storage', 4, 40, 1000, {
      cmd: ['sort', 'uniq', 'diff'],
      task: ['how-compare-two-files', 'how-sort-and-deduplicate-lines'],
      wf: ['compare-and-patch-config-files'],
      in: 0.0005,
    }),
    N('recon', 'Reconciliation Job', 'worker', 4, 80, 3000, {
      cmd: ['diff', 'awk', 'join'],
      task: ['how-compare-output-of-two-commands-without-temp-files', 'how-verify-file-checksums'],
      note: 'Match ledger vs PSP vs bank by reference; surface breaks, never auto-fix money.',
    }),
    N('obs', 'Audit & Invariant Monitor', 'obs', 5, 6, 60000, {
      cmd: ['journalctl', 'tee'],
      task: ['how-read-systemd-service-logs'],
      wf: ['watch-live-logs'],
    }),
  ],
  edges: [
    'clients>gw',
    'gw>idem',
    'idem>svc:0.97|new key',
    'svc>risk',
    'risk>ledger',
    'svc>psp:0.9|authorize',
    'ledger>outbox:1|~same tx',
    'outbox>relay:1|~poll',
    'relay>bus:1|~publish',
    'bus>recon:0.05|~events',
    'psp>recon:0.05|~settle',
    'stmt>recon:1|~daily',
    'ledger>obs:0.05|~invariants',
    'recon>obs:1|~breaks',
  ],
  steps: [
    S('Money invariants first: no double charge, no lost charge, books always balance.', [
      'Idempotency-Key on every mutating request',
      'Exactly-once effect, at-least-once delivery',
      'Audit retention and regulatory constraints',
    ]),
    S('API, dedupe, payment service, ledger and PSP adapter.', [
      'Ledger is the source of truth, append-only',
      'PSP calls carry the same idempotency key downstream',
      'Pending state is a first-class state',
    ]),
    S('Journal design and transactional outbox.', [
      'Every entry pair: debit + credit in one transaction',
      'Outbox row committed with the journal row',
      'Unique constraint on (account, idempotency key)',
    ]),
    S('Plan for unknown outcomes and retries.', [
      'Timeout means unknown: query PSP by key',
      'Retry with the same key, bounded and jittered',
      'Compensation = new reversing entries',
    ]),
    S('Reconcile and monitor invariants.', [
      'Daily three-way match: ledger, PSP, bank',
      'Alert on sum(debits) != sum(credits)',
      'Outbox age and pending-state age alerts',
    ]),
  ],
  quiz: [
    Z(
      'A client retries POST /charge after a network timeout. Customer is charged twice. Missing piece?',
      'idem',
      [
        'Faster PSP',
        'Idempotency key persisted with request hash and stored response, checked before processing',
        'More replicas',
        'Longer timeouts',
      ],
      1,
      'Retries are inevitable; the server must make them harmless.'
    ),
    Z(
      'Why use an outbox instead of publishing to the bus after commit?',
      'outbox',
      [
        'It is cheaper',
        'A crash between commit and publish loses the event; the outbox makes them atomic',
        'Bus cannot take writes',
        'It avoids encryption',
      ],
      1,
      'The dual-write problem: DB commit and bus publish cannot be atomic; the outbox is.'
    ),
  ],
  questions: [
    Q(
      TAGS.CAP,
      'The PSP call times out. Did the charge happen? What do you return?',
      ['Unknown is a state.', 'Query before retrying.'],
      'Return pending/202; do not assume failure. Record the attempt and ask the PSP with the same idempotency key (or by reference) to learn the outcome; retry only with that key. A reconciliation job resolves stragglers. Never create a second attempt with a new key.',
      'Return an error so the client retries',
      'The client retries with a new key and now you have two charges. Where is that defended?'
    ),
    Q(
      TAGS.SEC,
      'An internal engineer needs to fix a wrong balance. How?',
      ['Never UPDATE a ledger row.', 'Who approves?'],
      'Post a compensating journal entry with a reason code, linked to the original, via an approved workflow (four-eyes) with immutable audit. Direct DB edits are blocked by permissions and the append-only constraint. Corrections are visible and reversible by design.',
      'Run an UPDATE in a transaction',
      'Then the audit trail lies. How does the regulator reproduce the balance at time T?'
    ),
    Q(
      TAGS.PART,
      'Ledger writes hit one hot account (merchant settlement). Throughput caps. What now?',
      ['Hot row contention.', 'Aggregate later.'],
      'Avoid a single balance row updated per payment: append journal lines (no contention) and derive balances; for fast balance reads use sharded sub-accounts (bucketed counters) that are summed. Serialization only at boundaries needing strict limits.',
      'Use a bigger database',
      'Row lock contention is not capacity. How do you enforce a no-overdraft rule on a sharded balance?'
    ),
  ],
};

const bp10 = {
  id: 'container-control-plane-autoscaler',
  n: 10,
  title: 'Container Control Plane & Auto-Scaler',
  short: 'Scheduler · OOM · PDB',
  blurb:
    'API server, etcd, scheduler and kubelets with port allocation, OOM triage, HPA signals and eviction budgets.',
  baseQps: 1500,
  sla: { p99: 200, avail: '99.95%' },
  traffic: [
    { label: 'Steady', qps: 1500 },
    { label: 'Deploy wave', qps: 6000 },
    { label: 'Node drain storm', qps: 14000 },
  ],
  failures: [
    {
      label: 'etcd slow disk',
      node: 'etcd',
      lesson:
        'Every control-plane call slows down. etcd fsync latency is the heartbeat of the cluster.',
    },
    {
      label: 'Scheduler stuck',
      node: 'sched',
      lesson:
        'Running pods keep running; no new pods are placed. Data plane survives control-plane loss.',
    },
    {
      label: 'Kubelet overload',
      node: 'kubelet',
      lesson:
        'Pods cannot start or get probed; evictions and OOM kills follow. Check node pressure first.',
    },
  ],
  nodes: [
    N('clients', 'kubectl / CI / Operators', 'client', 1, 25, 1e9, {
      cmd: ['kubectl-get', 'kubectl-apply'],
      task: ['how-switch-remote-docker-hosts-with-context'],
      err: ['err-kubectl-connection-refused', 'err-kubectl-forbidden-rbac'],
      wf: ['connect-kubectl-to-a-cloud-cluster'],
    }),
    N('api', 'API Server', 'ctrl', 2, 12, 8000, {
      cmd: ['kubectl-cluster-info', 'kubectl-auth'],
      err: ['err-kubectl-unauthorized', 'err-kubectl-x509-unknown-authority'],
      wf: ['deploy-an-app-to-kubernetes'],
      task: ['how-check-ssl-certificate-expiry'],
    }),
    N('etcd', 'etcd (3 or 5 members)', 'db', 2, 8, 3500, {
      cmd: ['iostat', 'df'],
      task: ['how-measure-disk-read-write-latency', 'how-check-disk-io-bottlenecks'],
      err: ['err-no-space-left-on-device'],
      sbx: 'etcd-latency-lab',
      note: 'Quorum + low fsync latency. Do not co-locate with noisy neighbours.',
    }),
    N('sched', 'Scheduler', 'ctrl', 2, 15, 2500, {
      cmd: ['kubectl-describe', 'kubectl-events'],
      err: ['err-k8s-failed-scheduling-insufficient'],
      wf: ['troubleshoot-a-failing-pod'],
      task: ['how-find-whats-eating-memory'],
    }),
    N('ctrlmgr', 'Controllers (Deploy, HPA)', 'ctrl', 3, 20, 2000, {
      cmd: ['kubectl-rollout', 'kubectl-scale'],
      wf: ['roll-back-a-bad-kubernetes-deploy'],
      task: ['how-recreate-single-compose-service'],
    }),
    N('kubelet', 'Kubelets (node agents)', 'worker', 2, 30, 1800, {
      cmd: ['systemctl', 'journalctl'],
      task: ['how-check-and-restart-systemd-service', 'how-read-systemd-service-logs'],
      err: ['err-k8s-imagepullbackoff', 'err-k8s-createcontainerconfigerror'],
    }),
    N('ports', 'Port & ClusterIP Allocator', 'ctrl', 3, 6, 3000, {
      cmd: ['ss', 'netstat', 'iptables'],
      task: ['how-check-container-port-mappings', 'how-find-what-is-using-a-network-port'],
      err: ['err-docker-port-already-allocated', 'err-address-already-in-use'],
      wf: ['find-what-uses-a-port'],
    }),
    N('pods', 'Pod Fleet (workloads)', 'service', 3, 40, 1500, {
      cmd: ['kubectl-logs', 'kubectl-exec', 'docker-run'],
      task: [
        'how-diagnose-container-oom-killed-exit-137',
        'how-limit-container-memory-and-cpu',
        'how-set-container-restart-policy',
      ],
      err: ['err-k8s-oomkilled', 'err-k8s-crashloopbackoff'],
      wf: ['debug-a-crashing-container'],
    }),
    N('evict', 'Eviction & PDB Gate', 'ctrl', 4, 10, 1200, {
      cmd: ['kubectl-drain', 'kubectl-cordon'],
      task: [
        'how-check-if-oom-killer-stopped-a-program',
        'how-diagnose-oom-killer-and-kernel-errors',
      ],
      note: 'PodDisruptionBudget bounds voluntary disruptions (drain, upgrade).',
    }),
    N('metrics', 'Metrics Server', 'obs', 5, 8, 6000, {
      cmd: ['kubectl-top', 'docker-system-df'],
      task: ['how-monitor-container-cpu-and-ram-usage'],
      wf: ['troubleshoot-slow-server'],
    }),
    N('hpa', 'HPA / Cluster Autoscaler', 'ctrl', 4, 25, 1000, {
      cmd: ['kubectl-scale', 'terraform-apply'],
      task: ['how-limit-container-memory-and-cpu'],
      wf: ['provision-infrastructure-with-terraform'],
      note: 'Scale on a leading signal (queue depth, RPS) rather than lagging CPU alone.',
    }),
  ],
  edges: [
    'clients>api',
    'api>etcd',
    'api>sched:0.3|watch',
    'sched>kubelet:0.3|bind',
    'api>ctrlmgr:0.2|watch',
    'kubelet>pods',
    'kubelet>ports:0.2|~alloc',
    'pods>evict:0.02|~pressure',
    'kubelet>metrics:0.1|~stats',
    'metrics>hpa:0.5|~signals',
    'ctrlmgr>pods:0.1|~reconcile',
  ],
  steps: [
    S('Define workload SLOs and the cluster safety envelope.', [
      'Pod start-to-ready target',
      'Disruption budget per service',
      'Node and namespace quotas',
    ]),
    S('API server, etcd, scheduler, kubelets and pods.', [
      'etcd on dedicated fast disks with odd member count',
      'Scheduler places by requests, not limits',
      'Kubelets are the only data-plane agents',
    ]),
    S('Resource requests/limits, ports and placement.', [
      'Requests = scheduling truth, limits = enforcement (OOM)',
      'Avoid hostPort; use Services to dodge port collisions',
      'Topology spread to avoid a single-node blast radius',
    ]),
    S('Eviction budgets, autoscaling and OOM policy.', [
      'PDBs so drains cannot take all replicas',
      'HPA on leading signals + cooldown to avoid flapping',
      'QoS classes decide who dies first under pressure',
    ]),
    S('Control plane observability.', [
      'API server latency, etcd fsync, scheduler queue',
      'Pod restarts by reason (OOMKilled, CrashLoop)',
      'Node pressure conditions and eviction events',
    ]),
  ],
  quiz: [
    Z(
      'Pods are OOMKilled (exit 137) though the node has free memory. Most likely cause?',
      'pods',
      [
        'Scheduler bug',
        'Container memory limit lower than working set; fix limits or leaks',
        'etcd is slow',
        'Too many Services',
      ],
      1,
      'Cgroup limit enforcement kills at the container limit regardless of node free memory.'
    ),
    Z(
      'A node drain evicts all replicas of a service at once. What control was missing?',
      'evict',
      [
        'HPA',
        'PodDisruptionBudget with minAvailable plus topology spread',
        'More nodes only',
        'Larger requests',
      ],
      1,
      'PDBs bound voluntary disruption; spread keeps replicas on different nodes.'
    ),
  ],
  questions: [
    Q(
      TAGS.OBS,
      'A pod restarts every 10 minutes. Walk me through triage.',
      ['Reason first: exit code and last state.', 'Events vs logs vs node.'],
      'Describe the pod for last state and exit code (137 = OOMKilled, 1 = app crash, probe failures). Check events, previous container logs, memory working-set vs limit, node pressure and dmesg for kernel OOM. Fix based on cause: raise limit or fix leak, correct the probe, or fix the dependency.',
      'Increase the restart backoff',
      'That hides the symptom. How do you distinguish a memory leak from a bad limit using metrics?'
    ),
    Q(
      TAGS.BP,
      'Autoscaler adds pods but latency gets worse before better. Why?',
      ['New pods are not ready.', 'Signals lag.'],
      'Scale-out has startup, image pull and warm-up time during which load per existing pod is high; CPU-based HPA lags. Use predictive or leading signals (queue depth, RPS), faster readiness, pre-pulled images, headroom capacity and scale-up policies that are aggressive but scale-down conservative.',
      'Lower the CPU target to 20%',
      'What does that do to cost, and what is your actual scale-up lead time?'
    ),
    Q(
      TAGS.SEC,
      'A noisy neighbour pod takes a node down. How is blast radius limited?',
      ['Requests, limits, QoS.', 'Namespaces and quotas.'],
      'Set requests and limits so QoS classes are correct (Guaranteed for critical), ResourceQuotas and LimitRanges per namespace, PID and ephemeral-storage limits, node pools for isolation, and priority classes so critical pods preempt best-effort. NetworkPolicies and RBAC bound the security side.',
      'Give every pod no limits for flexibility',
      'BestEffort pods are evicted first, but what happens to the node kernel when memory runs out before eviction triggers?'
    ),
  ],
};

export const designs01To10 = [bp01, bp02, bp03, bp04, bp05, bp06, bp07, bp08, bp09, bp10];
export const questionCount = designs01To10.reduce((a, b) => a + b.questions.length, 0);
export default designs01To10;

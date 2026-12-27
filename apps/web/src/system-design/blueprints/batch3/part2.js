import { node, edge, step, preset, quizQ, ask } from './helpers';

/* ───────────────────────── #23 Autocomplete / Typeahead Search Engine ───────────────────────── */

export const DESIGN_23 = {
  id: 'sd-23',
  number: 23,
  pill: 'Trie · Prefix cache · Debounce',
  title: 'Autocomplete / Typeahead Search Engine',
  subtitle:
    'Trie/FST memory shards, prefix cache warming, offline popularity aggregation and a client debounce/backpressure budget under 60 ms.',
  category: 'Search & Ranking',
  difficulty: 'Senior',
  sloP99Ms: 60,
  availability: '99.95%',
  baseQps: 90000,
  visualizerKey: 'commandGraph',
  nodes: [
    node('browser', 'Browser (debounce 120 ms)', 'client', 0, 170, 12, 3000000, {
      v: ['commandGraph'],
    }),
    node('edge', 'Edge API + Prefix Cache', 'edge', 230, 170, 4, 400000, {
      c: ['grep'],
      v: ['commandGraph'],
    }),
    node('hot', 'Hot Prefix Cache (Redis)', 'cache', 460, 60, 1, 600000, {
      c: ['free', 'vmstat'],
      v: ['commandGraph'],
    }),
    node('router', 'Prefix Shard Router', 'gateway', 690, 170, 3, 200000, {
      c: ['awk', 'vmstat'],
      v: ['commandGraph'],
    }),
    node('trie', 'Trie / FST Shards', 'service', 920, 170, 6, 200000, {
      c: ['free', 'vmstat'],
      e: ['err-bash-argument-list-too-long'],
      v: ['commandGraph'],
    }),
    node('ranker', 'Ranker & Personalizer', 'service', 1150, 170, 8, 240000, {
      c: ['awk', 'sort'],
      v: ['commandGraph'],
    }),
    node('logs', 'Query Log Stream', 'queue', 460, 300, 3, 300000, {
      c: ['grep', 'sed'],
      v: ['commandGraph'],
    }),
    node('agg', 'Popularity Aggregator (batch)', 'worker', 690, 300, 60000, 20000, {
      c: ['awk', 'sort', 'uniq', 'sed'],
      e: ['err-bash-argument-list-too-long'],
      t: ['how-sort-and-deduplicate-lines'],
      v: ['commandGraph'],
    }),
    node('build', 'FST Builder & Publisher', 'worker', 690, 420, 90000, 5000, {
      c: ['sort', 'uniq', 'free'],
      t: ['how-sort-and-deduplicate-lines'],
      v: ['commandGraph'],
    }),
    node('blob', 'Snapshot Store', 'storage', 920, 300, 40, 20000, {
      c: ['free'],
      v: ['storageDag'],
    }),
  ],
  edges: [
    edge('browser', 'edge', 'HTTP/2 (cancel in-flight)', 8, 'shed'),
    edge('edge', 'hot', 'RESP GET', 1, 'none'),
    edge('hot', 'router', 'gRPC (miss path)', 1, 'queue'),
    edge('router', 'trie', 'gRPC by prefix range', 2, 'shed'),
    edge('trie', 'ranker', 'in-DC gRPC', 1, 'reject'),
    edge('edge', 'logs', 'Kafka produce (sampled)', 3, 'drop', false),
    edge('logs', 'agg', 'batch read', 2000, 'buffer', false),
    edge('agg', 'build', 'top-N file', 500, 'none', false),
    edge('build', 'blob', 'S3 PUT', 300, 'retry', false),
    edge('blob', 'trie', 'mmap snapshot swap', 800, 'none', false),
  ],
  buildSteps: [
    step(
      0,
      'Typeahead is a latency and fan-out problem: every keystroke is a request, so the budget is milliseconds and the load is multiplied by typing speed.',
      [
        '90k QPS ≈ 300k MAU-sessions typing 4 chars/s with 120 ms debounce and ~60% prefix-cache hits at the edge.',
        'Budget: RTT 12 ms + edge 4 ms + shard 6 ms + rank 8 ms ≈ 34 ms p50; SLO p99 60 ms.',
        'Memory: 200M queries × ~12 B/FST-node-share ≈ 24 GB per replica set, sharded by prefix range.',
        'Freshness SLO: popularity updates visible in < 15 minutes; trending spikes via a fast delta layer.',
      ],
      ['browser', 'edge', 'trie'],
      ['free']
    ),
    step(
      1,
      'Serve from memory: edge prefix cache first, then the prefix-routed trie/FST shard, then rank the top-K.',
      [
        'Browser debounces and cancels stale requests; min prefix length of 2.',
        'Edge cache keys on normalized prefix + locale; hot 1–3 char prefixes live in a replicated Redis tier.',
        'Router maps prefix ranges to shard replicas; FST is memory-mapped and immutable per snapshot.',
        'Ranker blends global popularity, recency and per-user signals on the K=50 candidates.',
      ],
      ['browser', 'edge', 'hot', 'router', 'trie', 'ranker'],
      ['grep', 'awk']
    ),
    step(
      2,
      'Partition by prefix mass, not by alphabet: split ranges so every shard has equal QPS and memory.',
      [
        'Weighted range split from query-log histograms; replicate hot ranges more than cold.',
        'Warm the prefix cache from yesterday’s top prefixes before the morning peak.',
        'Builder emits sorted, deduped top-N via sort | uniq -c | sort -rn; publishes snapshot versions atomically.',
        'Shard replicas swap snapshots with mmap + readiness gate; never rebuild in place.',
      ],
      ['router', 'trie', 'agg', 'build', 'blob'],
      ['sort', 'uniq', 'awk']
    ),
    step(
      3,
      'Hot prefixes and memory pressure are the failures: they hurt tail latency before they cause errors.',
      [
        'Hot-prefix skew: single shard saturated while peers idle, so replicate hot ranges and pin them in cache.',
        'Batch jobs fail on shell limits: globbing 400k files overflows ARG_MAX, so stream with find/xargs or directories.',
        'Page-cache eviction storm when co-located jobs steal RAM; mmap pages fault in from disk and p99 spikes.',
        'Degrade to cached/stale suggestions, never to errors; the search box must stay silent-fast.',
      ],
      ['trie', 'hot', 'agg'],
      ['free', 'vmstat']
    ),
    step(
      4,
      'Runbook: confirm memory, then skew, then pipeline health.',
      [
        'free -m and vmstat 1: free memory, si/so swap, and page-in rates on a shard host.',
        'awk over the router log to histogram requests per prefix and spot skew.',
        'grep -c on the aggregator logs to find failed shards; sort | uniq -c for top offenders.',
        'Re-run the aggregation with directory arguments, not shell globs, when the arg list overflows.',
      ],
      ['trie', 'agg'],
      ['free', 'vmstat', 'grep', 'awk', 'sort', 'uniq', 'sed']
    ),
  ],
  failurePresets: [
    preset(
      'shard-hot-prefix',
      'Shard hot prefix',
      ['router', 'trie'],
      'Single-letter prefixes concentrate on shard-3: CPU pinned at 100%, p99 4× SLO while other shards sit idle.',
      'vmstat',
      'err-net-connection-refused'
    ),
    preset(
      'arg-list-overflow',
      'Arg list overflow',
      ['agg', 'build'],
      'Nightly aggregation fails with “Argument list too long”; the popularity snapshot stops updating and suggestions go stale.',
      'grep',
      'err-bash-argument-list-too-long'
    ),
    preset(
      'ram-eviction-storm',
      'RAM eviction storm',
      ['hot', 'trie'],
      'A co-located batch job steals memory: FST pages are evicted, major faults spike and shards get OOM-killed and restart.',
      'free',
      'err-k8s-crashloopbackoff'
    ),
  ],
  quiz: [
    quizQ(
      'q23-1',
      'mcq',
      'Which pipeline builds top-N query counts from a day of logs with bounded memory?',
      [
        "awk '{print $2}' q.log | sort | uniq -c | sort -rn | head -50",
        'grep -c "" q.log',
        "sed -n '1p' q.log",
        'free -m',
      ],
      0,
      'sort spills to disk (external merge sort), uniq -c counts adjacent duplicates and the final sort ranks them. Memory stays bounded regardless of log size.',
      'sort'
    ),
    quizQ(
      'q23-2',
      'multi',
      'Which choices reduce hot-prefix shard skew? (select all)',
      [
        'Cache 1–2 character prefixes in a replicated hot tier',
        'Shard by hash of the full query string only',
        'Split prefix ranges by observed QPS and replicate hot ranges',
        'Client debounce and a minimum prefix length of 2',
      ],
      [0, 2, 3],
      'Hashing the full query destroys prefix locality, forcing scatter-gather. Weighted ranges, hot caching and client-side shaping reduce skew.',
      'vmstat'
    ),
    quizQ(
      'q23-3',
      'predict',
      'Why does this fail only on busy days?',
      [
        'The shell expands the glob to more arguments than ARG_MAX allows',
        'grep ran out of RAM',
        'The log files are corrupt',
        'sed is missing on the host',
      ],
      0,
      'On busy days the glob matches many more files; the kernel rejects execve with E2BIG. Use find … -print0 | xargs -0 grep, or pass the directory with grep -r.',
      'grep',
      '$ grep -h "q=" /var/log/search/2026-*/*/*.log\nbash: /usr/bin/grep: Argument list too long'
    ),
    quizQ(
      'q23-4',
      'fix',
      'vmstat shows heavy swap activity on a trie shard. Pick the fix.',
      [
        'Memory-map the FST read-only, right-size shards so the working set fits RAM, and stop co-locating batch jobs',
        'Raise swappiness to 100',
        'Increase the client debounce to 5 s',
        'Disable the hot prefix cache',
      ],
      0,
      'Swapping a latency-critical in-memory index destroys tail latency. Keep the working set resident and isolate noisy neighbors.',
      'vmstat',
      '$ vmstat 1 3\nprocs -----------memory---------- ---swap-- -----io----\n r  b   swpd   free   buff  cache   si   so    bi    bo\n 4  2 812000  31000   1200 210000  920 1850  8800   120'
    ),
  ],
  interviewQuestions: [
    ask(
      'i23-1',
      'Data structure',
      'Trie or FST for 200M suggestions? How do you decide?',
      'Memory per entry, update model and lookup cost.',
      'A pointer trie is simple but memory-heavy. An FST shares prefixes and suffixes, is compact, memory-mappable and immutable, which suits snapshot publishing. Updates arrive via rebuilds plus a small mutable delta layer for trends, merged at query time. Choose FST when memory and mmap swap-in matter and the update cadence is minutes.',
      'How do you serve a query that went viral two minutes ago? A delta trie or cache keyed by trending prefixes, merged with the FST result and expired after the next snapshot.'
    ),
    ask(
      'i23-2',
      'Freshness',
      'How do you keep suggestions fresh without rebuilding the index every minute?',
      'Separate the slow batch path from a fast delta path.',
      'Offline aggregation (sorted counts with decay) produces the base snapshot every ~15 min. A streaming counter produces a tiny delta of the top rising prefixes. Query time merges base + delta. Snapshot swap is atomic and replicas are warmed before readiness.',
      'What if the aggregation job is late? Serve the last good snapshot and alert on snapshot age, never block queries on the builder.'
    ),
    ask(
      'i23-3',
      'Backpressure budget',
      'How do debounce and backpressure fit into the latency budget?',
      'Total keystroke load is multiplied by typing speed.',
      'Client debounce (100–150 ms), request cancellation and a minimum prefix length cut raw QPS by 3–5×. The edge sheds when queue depth exceeds a threshold and returns cached/stale suggestions. Each hop has a timeout smaller than the remaining budget so slow shards fail fast and the UI shows the last results.',
      'What about mobile networks? Use prefix prefetch of the next likely characters and a larger debounce on slow RTT.'
    ),
    ask(
      'i23-4',
      'Hot shards',
      'One prefix range gets 40% of traffic. What do you do operationally?',
      'Short-term mitigation vs permanent re-split.',
      'Mitigate by replicating that range and caching its prefixes at the edge. Confirm with the router log histogram (awk | sort | uniq -c). Permanently re-split ranges on QPS weights, not key counts, and automate it from the query log.',
      'How do you re-split without downtime? Build the new layout as a new snapshot set, warm, then flip the router map with a version number.'
    ),
  ],
};

/* ───────────────────────── #24 Notification & Multi-Channel Alert Engine ───────────────────────── */

export const DESIGN_24 = {
  id: 'sd-24',
  number: 24,
  pill: 'Priority · Failover · Dedup',
  title: 'Notification & Multi-Channel Alert Engine',
  subtitle:
    'Priority queues, SMS/push/email provider failover, deduplication windows, per-tenant rate limits and bounce handling.',
  category: 'Messaging & Reliability',
  difficulty: 'Senior',
  sloP99Ms: 500,
  availability: '99.95%',
  baseQps: 30000,
  visualizerKey: 'commandGraph',
  nodes: [
    node('producers', 'Producer Services', 'client', 0, 170, 8, 400000, {
      c: ['curl'],
      v: ['commandGraph'],
    }),
    node('api', 'Notify API (idempotency key)', 'gateway', 220, 170, 6, 80000, {
      c: ['curl', 'jq'],
      e: ['err-net-connection-refused'],
      v: ['commandGraph'],
    }),
    node('dedupe', 'Dedup Window (Redis SETNX)', 'cache', 440, 70, 2, 200000, {
      c: ['jq'],
      v: ['commandGraph'],
    }),
    node('limiter', 'Per-Tenant Rate Limiter', 'service', 440, 270, 2, 120000, {
      c: ['jq'],
      v: ['commandGraph'],
    }),
    node('pq', 'Priority Queues P0–P3', 'queue', 660, 170, 15, 100000, {
      c: ['tail', 'jq'],
      t: ['watch-live-logs'],
      v: ['commandGraph'],
    }),
    node('router', 'Channel Router & Templates', 'worker', 880, 170, 20, 60000, {
      c: ['tail', 'jq', 'crontab', 'at'],
      e: ['err-net-connection-refused'],
      t: ['watch-live-logs'],
      v: ['commandGraph'],
    }),
    node('sms', 'SMS Provider Pool', 'external', 1100, 60, 180, 40000, {
      c: ['curl'],
      e: ['err-net-empty-reply-from-server'],
      v: ['networking'],
    }),
    node('push', 'Push (APNs / FCM)', 'external', 1100, 170, 120, 80000, {
      c: ['curl'],
      v: ['networking'],
    }),
    node('email', 'Email Provider + Webhooks', 'external', 1100, 280, 220, 50000, {
      c: ['curl'],
      e: ['err-net-empty-reply-from-server'],
      v: ['networking'],
    }),
    node('bounce', 'Bounce & Suppression Store', 'db', 1320, 280, 12, 30000, {
      c: ['jq', 'at'],
      v: ['commandGraph'],
    }),
  ],
  edges: [
    edge('producers', 'api', 'HTTPS + Idempotency-Key', 8, 'shed'),
    edge('api', 'dedupe', 'RESP SET NX EX', 1, 'none'),
    edge('dedupe', 'limiter', 'in-DC gRPC', 1, 'none'),
    edge('limiter', 'pq', 'enqueue', 4, 'reject'),
    edge('pq', 'router', 'consume (ack)', 2, 'queue'),
    edge('router', 'sms', 'HTTPS REST', 20, 'breaker'),
    edge('router', 'push', 'HTTP/2', 20, 'breaker'),
    edge('router', 'email', 'HTTPS / SMTP API', 20, 'breaker'),
    edge('sms', 'bounce', 'delivery receipt webhook', 30, 'buffer', false),
    edge('email', 'bounce', 'bounce webhook', 30, 'buffer', false),
  ],
  buildSteps: [
    step(
      0,
      'Alerting must be fast for P0 and cheap for P3; the math is about per-priority latency and provider limits.',
      [
        '30k notifications/s peak; 2% P0 (page, < 5 s), 18% P1, 80% marketing/digest.',
        'Provider limits: SMS 40k/s aggregate, email 50k/s, push 80k/s; budget tenant quotas under these.',
        'Dedup horizon = producer retry window (10 min) so retries never fan out twice.',
        'SLO: enqueue → provider ack p99 < 500 ms for P0/P1.',
      ],
      ['producers', 'api', 'pq'],
      ['curl']
    ),
    step(
      1,
      'An ingest API validates and dedupes, rate limits per tenant, then writes to priority queues feeding a stateless router.',
      [
        'Idempotency-Key + tenant + channel + recipient forms the dedup key.',
        'Rate limiter is a token bucket per tenant with burst credit and per-priority weights.',
        'Router renders templates, picks channel, and calls providers behind breakers.',
        'Provider webhooks flow into the bounce/suppression store, closing the loop.',
      ],
      ['api', 'dedupe', 'limiter', 'pq', 'router'],
      ['curl', 'jq']
    ),
    step(
      2,
      'Partition queues by priority then tenant hash; scale router workers per channel.',
      [
        'Separate worker pools per priority so P3 floods can never starve P0.',
        'Weighted fair dequeue across tenants prevents one noisy tenant monopolizing a pool.',
        'Provider pools are active/active with health-weighted routing and per-provider concurrency caps.',
        'Scheduled sends (digests, reminders) use crontab/at-style schedulers feeding the same queue.',
      ],
      ['pq', 'router', 'sms', 'push', 'email'],
      ['crontab', 'at']
    ),
    step(
      3,
      'Plan the three classic incidents: provider cascade, backlog, duplicate fan-out.',
      [
        'Provider 5xx: breaker opens, traffic shifts to the secondary provider, retries use jittered backoff and a retry budget.',
        'Backlog: shed P3 first, extend TTL on P1, keep P0 workers reserved.',
        'Duplicates: dedup store failover must not lose the window; fall back to provider-side idempotency.',
        'Hard bounces suppress the address immediately; soft bounces back off.',
      ],
      ['sms', 'email', 'dedupe', 'pq'],
      ['curl', 'jq']
    ),
    step(
      4,
      'Runbook: follow one notification id end to end in the logs.',
      [
        'tail -f router.log | jq -c to follow structured logs by tenant/provider/attempt.',
        'curl -sS --max-time 3 the provider health endpoints to distinguish refused vs empty reply.',
        'crontab -l / atq to verify scheduled sends and retry sweeps are not doubled.',
        'Use the watch-live-logs task as the standard live triage procedure.',
      ],
      ['router', 'pq'],
      ['tail', 'jq', 'curl', 'crontab', 'at']
    ),
  ],
  failurePresets: [
    preset(
      'provider-5xx-cascade',
      'Provider 5xx cascade',
      ['sms', 'email'],
      'SMS and email providers return 5xx on ~60% of calls; naive retries triple load and P0 pages are delayed beyond 5 s.',
      'curl',
      'err-net-empty-reply-from-server'
    ),
    preset(
      'queue-backlog',
      'Queue backlog',
      ['pq', 'router'],
      'Router workers lag: P0 queue age hits 90 s because a marketing blast filled the shared worker pool.',
      'tail',
      'err-net-connection-refused'
    ),
    preset(
      'duplicate-fanout',
      'Duplicate fan-out',
      ['dedupe', 'api'],
      'Dedup store failover drops the SETNX window; producer retries after an empty reply and customers receive three copies.',
      'jq',
      'err-net-empty-reply-from-server'
    ),
  ],
  quiz: [
    quizQ(
      'q24-1',
      'mcq',
      'Which curl invocation makes a provider health probe fail on HTTP 5xx and bound its duration?',
      [
        'curl -sS --fail-with-body --max-time 3 -o /dev/null -w "%{http_code}" URL',
        'curl -I URL',
        'curl -O URL',
        'curl --http0.9 URL',
      ],
      0,
      '--fail-with-body makes curl exit non-zero on 4xx/5xx while keeping the body for logs; --max-time bounds the call so health checks never hang.',
      'curl'
    ),
    quizQ(
      'q24-2',
      'multi',
      'What makes a deduplication window safe? (select all)',
      [
        'Key includes tenant + idempotency key + channel + recipient',
        'Atomic SET NX with a TTL at least as long as the producer retry horizon',
        'Deduplicate after the provider call completes',
        'Hash only the message body with a 1 s TTL',
      ],
      [0, 1],
      'The check must be atomic and happen before the send, with a TTL covering retries. Body-only keys cause false positives; post-send checks do not prevent duplicates.',
      'jq'
    ),
    quizQ(
      'q24-3',
      'predict',
      'What does this command print?',
      [
        'Only warn-level router lines, as compact JSON containing tenant, provider and attempt',
        'Every log line, unfiltered',
        'A syntax error because tail cannot be piped',
        'Only the first matching line, then exits',
      ],
      0,
      'tail -f streams new lines, jq -c select(...) filters to warn and the object constructor reduces output to three fields.',
      'jq',
      '$ tail -f router.log | jq -c \'select(.level=="warn") | {tenant, provider, attempt}\''
    ),
    quizQ(
      'q24-4',
      'fix',
      'The dead-letter retry sweep sometimes runs twice and re-sends notifications. Pick the fix.',
      [
        'Wrap the job with flock -n so overlapping runs are skipped',
        'Change the schedule to every minute',
        'Add sleep 300 at the end of the script',
        'Remove the dead-letter queue',
      ],
      0,
      'A slow run that overlaps the next cron tick causes duplicate processing. A non-blocking file lock (or a lease in the queue) guarantees a single active sweeper.',
      'crontab',
      '*/5 * * * * /opt/notify/retry-dead-letters.sh'
    ),
  ],
  interviewQuestions: [
    ask(
      'i24-1',
      'Priority & isolation',
      'How do you stop a marketing blast from delaying an on-call page?',
      'Isolation beats prioritization within a shared pool.',
      'Use physically separate queues and worker pools per priority with reserved capacity for P0, plus weighted fair queuing across tenants. Admission control sheds or delays P3 at the limiter when downstream lag rises. Priority inside a single FIFO still suffers head-of-line blocking under provider slowness.',
      'What if the provider pool itself is shared? Reserve provider concurrency per priority and per-provider connection pools.'
    ),
    ask(
      'i24-2',
      'Provider failover',
      'Design SMS provider failover without double sending.',
      'Health scoring, idempotency, and ambiguous outcomes.',
      'Route by health-weighted score (success rate, latency) behind breakers. On timeout the outcome is ambiguous, so use provider idempotency keys where available and, if not, accept at-least-once for P0 with a client-visible dedupe token. For cost-sensitive traffic prefer at-most-once and let the sender retry.',
      'How do you test failover? Chaos-inject provider errors, replay recorded traffic, and track a failover-lag SLO.'
    ),
    ask(
      'i24-3',
      'Deduplication',
      'Is exactly-once delivery possible here?',
      'Be precise: exactly-once effect versus exactly-once delivery.',
      'End-to-end exactly-once is not achievable across providers; we deliver at-least-once and make the effect idempotent via dedup keys, an atomic window store, provider idempotency, and status reconciliation. Windows are sized to retry horizons and persisted to survive failover.',
      'What if the dedup store loses data? Fall back to a durable write-ahead dedup log per partition and accept a small duplicate rate during failover.'
    ),
    ask(
      'i24-4',
      'Rate limits & bounces',
      'How do per-tenant limits and bounce handling interact with sender reputation?',
      'Reputation is a shared, finite resource.',
      'Token buckets per tenant and per channel protect providers and neighbors. Hard bounces and complaints are written to a suppression list checked before every send; soft bounces back off exponentially. High bounce rates trigger automatic throttling for that tenant to protect the shared sending domain/IP reputation.',
      'How to treat transactional vs promotional traffic? Separate sending identities and pools so promotional bounces cannot affect transactional deliverability.'
    ),
  ],
};

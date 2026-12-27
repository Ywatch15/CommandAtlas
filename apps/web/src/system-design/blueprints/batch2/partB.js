import { node, edge, steps, preset, mcq, multi, predict, fix, iq } from '../helpers';

// ───────────────────────── #13 Zomato — Hyperlocal Dispatch & ETA ─────────────────────────
export const DESIGN_13 = {
  id: 'sd-13-hyperlocal-dispatch',
  number: 13,
  title: 'Zomato — Hyperlocal Dispatch & ETA',
  shortTitle: 'H3 Cells · Dispatch · ETA',
  subtitle:
    'Geo-sharded dispatch on H3 cells, menu read replicas, rider location fan-out, an order state machine and surge-aware ETA.',
  category: 'Geo & Marketplace',
  difficulty: 'Staff',
  sloP99Ms: 250,
  availability: '99.95%',
  visualizerKey: 'kubectl',
  nodes: [
    node('app', 'Customer App', 'client', 0, 160, 40, 10000000, {
      note: 'Browse, order and track. Peak dinner hour concentrates traffic in a handful of metro cells.',
      v: ['kubectl'],
    }),
    node('riders', 'Rider App (GPS 1/4Hz)', 'client', 0, 360, 30, 10000000, {
      share: 0.5,
      note: '300k active riders send a location ping every ~4 seconds with battery-aware batching.',
      v: ['kubectl'],
    }),
    node('gw', 'API Gateway', 'gateway', 236, 160, 5, 500000, {
      note: 'AuthN, rate limits, city-aware routing (city -> cluster) and request shadowing.',
      c: ['kubectl-get', 'docker-logs'],
      e: ['err-net-connection-timed-out'],
      t: ['how-view-and-follow-container-logs'],
      v: ['kubectl'],
    }),
    node('pings', 'GPS Ingest (Kafka)', 'queue', 236, 360, 5, 800000, {
      share: 1,
      note: 'Partitioned by H3 parent cell so one consumer owns a neighbourhood. Old pings are droppable.',
      c: ['iostat', 'kubectl-events'],
      e: ['err-net-connection-timed-out'],
      v: ['kubectl'],
    }),
    node('menu', 'Menu Service', 'service', 472, 60, 12, 200000, {
      share: 0.5,
      note: 'Read-heavy catalogue: restaurant, items, availability. Reads served from replicas and cache.',
      c: ['kubectl-get', 'docker-logs'],
      t: ['how-view-and-follow-container-logs'],
      v: ['kubectl'],
    }),
    node('order', 'Order Service (state machine)', 'service', 472, 220, 15, 120000, {
      share: 0.3,
      note: 'PLACED -> ACCEPTED -> ASSIGNED -> PICKED_UP -> DELIVERED. Every transition is a compare-and-set on a version column.',
      c: ['kubectl-get', 'kubectl-events'],
      e: ['err-net-connection-timed-out'],
      w: ['troubleshoot-a-failing-pod'],
      v: ['kubectl'],
    }),
    node('mcache', 'Menu Cache (Redis)', 'cache', 708, 60, 2, 600000, {
      share: 0.6,
      note: 'Hot menus per restaurant with 30s TTL; invalidated by merchant edits via change events.',
      c: ['kubectl-get'],
      e: ['err-net-connection-timed-out'],
      v: ['kubectl'],
    }),
    node('dispatch', 'Dispatch Matcher (H3 shards)', 'service', 708, 220, 35, 150000, {
      share: 1,
      note: 'Holds an in-memory H3 cell -> rider index. Each pod owns a set of res-7 parent cells and matches within k-rings.',
      c: ['kubectl-scale', 'kubectl-events', 'docker-logs'],
      e: ['err-k8s-oomkilled'],
      t: ['how-view-and-follow-container-logs'],
      w: ['troubleshoot-a-failing-pod'],
      v: ['kubectl'],
    }),
    node('geo', 'Rider Location Store (H3)', 'cache', 708, 360, 3, 600000, {
      share: 1,
      note: 'cell -> {rider_id, lat, lng, ts}. Writes from the ingest consumers, reads from dispatch and tracking.',
      c: ['iostat', 'kubectl-get'],
      e: ['err-net-connection-timed-out'],
      v: ['kubectl'],
    }),
    node('mdb', 'Menu DB (read replicas)', 'db', 944, 60, 10, 40000, {
      share: 0.15,
      note: 'Primary for merchant writes, 3 read replicas per region for browse traffic.',
      c: ['iostat'],
      e: ['err-net-connection-timed-out'],
      v: ['kubectl'],
    }),
    node('eta', 'ETA & Surge Service', 'service', 944, 220, 25, 150000, {
      share: 1,
      note: 'Prep time + rider travel (road graph) + surge multiplier recomputed per cell every 30s.',
      c: ['kubectl-top', 'kubectl-get'],
      e: ['err-k8s-oomkilled'],
      w: ['troubleshoot-a-failing-pod'],
      v: ['kubectl'],
    }),
  ],
  edges: [
    edge('app', 'gw', 'HTTPS', 3, 'shed', true),
    edge('gw', 'menu', 'gRPC', 1, 'shed', true),
    edge('menu', 'mcache', 'RESP', 0.8, 'retry', true),
    edge('mcache', 'mdb', 'SQL (replica)', 2, 'retry', true),
    edge('menu', 'mdb', 'SQL (bypass)', 3, 'retry', true),
    edge('gw', 'order', 'gRPC', 1, 'shed', true),
    edge('order', 'dispatch', 'gRPC', 1, 'retry', true),
    edge('dispatch', 'geo', 'cell lookup', 0.8, 'retry', true),
    edge('dispatch', 'eta', 'gRPC', 1, 'retry', true),
    edge('riders', 'pings', 'HTTPS batch', 4, 'drop'),
    edge('pings', 'geo', 'consume', 6, 'queue'),
  ],
  buildSteps: steps([
    [
      'Requirements and capacity math',
      'Quantify orders, browse reads and rider pings per second before choosing shard sizes.',
      [
        '2M orders per day with 25% in the peak hour gives about 140 orders per second citywide.',
        'Browse traffic is 50x orders (menu reads), roughly 7k reads/s with 20k at dinner peak.',
        '300k active riders pinging every 4s produce 75k writes per second that must never block orders.',
      ],
      'Pings: 300k / 4s = 75k/s x 64B = 4.8MB/s. Dispatch decisions: 140/s x 20 candidate riders = 2.8k cell lookups/s. SLO budget: gateway 5 + order 15 + dispatch 35 + ETA 25 = 80ms of compute out of 250ms.',
      'kubectl-get',
      'kubectl get pods -n dispatch -o wide -l app=dispatch',
    ],
    [
      'Core topology: gateway, order, dispatch, ETA',
      'Separate read-mostly catalogue traffic from the write-critical order and dispatch path.',
      [
        'Gateway routes by city to a regional cluster so a metro outage never affects another.',
        'Order service owns the state machine; dispatch owns rider availability; ETA owns time estimates.',
        'Rider pings take an asynchronous path via Kafka so ingest spikes cannot slow order placement.',
      ],
      "Order state transitions use CAS: UPDATE orders SET state='ASSIGNED', version=version+1 WHERE id=? AND state='ACCEPTED' AND version=?. One winner per rider and order.",
      'docker-logs',
      "docker logs --since 10m --tail 200 -f dispatch-1 | grep -E 'assign|timeout'",
    ],
    [
      'Scaling: geo-sharding with H3 or S2',
      'Partition by geography so dispatch state is local, bounded and rebalanceable.',
      [
        'Shard dispatch by H3 res-5 parent (about 250 km2) and index riders at res-9 (about 0.1 km2); a pod owns a contiguous set of parents.',
        'Query the origin cell plus k-ring(2) to avoid border misses; hot downtown cells are split into finer shards.',
        'Menu reads scale horizontally using read replicas, a Redis cache and merchant-edit invalidation events.',
      ],
      'One dispatch pod holds roughly 40k riders x 200B = 8MB of cell index plus working sets. Metro with 100k riders = 3 pods + 1 spare; kubectl scale to 6 for dinner peak.',
      'kubectl-scale',
      'kubectl scale deployment/dispatch -n dispatch --replicas=6',
    ],
    [
      'Failure modes and blast radius',
      'Contain a bad pod, a cold cache or a GPS backlog to one city.',
      [
        "Dispatch pod OOM drops that shard's in-memory index; rebuild from the location store in seconds and shed matching to neighbours.",
        'Menu cache miss storms are absorbed by request coalescing and bypass reads against replicas.',
        'GPS backlog: drop pings older than 10s and keep last-write-wins per rider; never block order flows.',
      ],
      'Blast radius of one dispatch pod = its res-5 parents (~3% of a metro). Menu replica lag budget < 2s.',
      'kubectl-events',
      'kubectl get events -n dispatch --sort-by=.lastTimestamp | tail -20',
    ],
    [
      'CLI observability and runbook',
      'Triage a hot city in two minutes from a terminal.',
      [
        'Follow dispatch logs by cell id and look for rebuilds and assignment timeouts.',
        'Check disk and replica IO on the menu DB with iostat when cache hit rate drops.',
        'Compare pod memory against limits before scaling.',
      ],
      'Runbook SLI: assignment p99 < 120ms, menu cache hit > 92%, ping lag < 5s.',
      'iostat',
      'iostat -x 1 5    # %util and await on the menu DB replica volume',
    ],
  ]),
  failurePresets: [
    preset(
      'dispatch-oom',
      'Dispatch pod OOM',
      ['dispatch'],
      'A dense downtown cell grows its rider list without bound; dispatch pods are OOMKilled and orders wait for assignment.',
      'kubectl-events',
      'err-k8s-oomkilled',
      'Confirm OOMKilled in events, raise the memory limit above the working set, kubectl scale to split cells, and cap per-cell list length.'
    ),
    preset(
      'menu-cache-miss',
      'Menu cache miss',
      ['mcache'],
      'A mass invalidation flushes the menu cache at lunch; replicas take the full browse load and p99 climbs.',
      'iostat',
      'err-net-connection-timed-out',
      'Watch replica await/%util with iostat, enable coalescing and stale serving, warm top restaurants first.'
    ),
    preset(
      'gps-backlog',
      'Rider GPS backlog',
      ['pings', 'geo'],
      'A partition rebalance stalls ping consumers; rider locations go stale and ETAs drift while dispatch picks distant riders.',
      'docker-logs',
      'err-net-connection-timed-out',
      'Tail consumer logs, scale consumers to partition count, drop pings older than 10s, then verify freshness with a cell lookup.'
    ),
  ],
  quiz: [
    mcq(
      'q13-1',
      'Two dispatch workers try to assign the same rider to different orders at the same instant. What prevents double assignment?',
      [
        'A cron job that detects duplicates every minute',
        'An atomic compare-and-set on the rider (or order) row/state with a version check, so only one update succeeds',
        'Increasing the Kafka partition count',
        'Retrying the assignment until both succeed',
      ],
      1,
      'Correctness comes from a single-writer atomic transition (CAS on version/state). The loser sees zero rows updated and tries the next candidate.',
      'kubectl-get'
    ),
    multi(
      'q13-2',
      'Which can cause dispatch pods to be OOMKilled? Select all that apply.',
      [
        'Memory limit smaller than the in-memory H3 cell index working set',
        'Unbounded per-cell rider lists in dense areas',
        'A liveness probe with a short timeout',
        'Runtime heap or cache sizing larger than the container limit',
      ],
      [0, 1, 3],
      'OOMKilled is the kernel killing a container that exceeded its memory limit. Probes cause restarts with a different reason.',
      'kubectl-events'
    ),
    predict(
      'q13-3',
      'A dispatch pod restarts about every 45s. `kubectl describe pod` shows the block below. What is the reason?',
      'Last State:  Terminated\n  Reason:    ???\n  Exit Code: 137',
      ['Error', 'OOMKilled', 'Completed', 'Evicted'],
      1,
      'Exit code 137 means SIGKILL (128+9). With Terminated state in a memory-heavy service, the reason is OOMKilled.',
      'kubectl-events'
    ),
    fix(
      'q13-4',
      'Dispatch pods hold about 1.2GiB of index but crash on every dinner peak. Pick the best fix.',
      'resources:\n  requests: { memory: 256Mi }\n  limits:   { memory: 256Mi }',
      [
        'Raise the limit to about 1.5Gi (working set + 25%) and scale replicas so each pod owns fewer cells',
        'Remove the memory limit entirely',
        'Lower the replica count to reduce memory pressure',
        'Increase the readiness probe period',
      ],
      0,
      'Limits must exceed the working set, and scaling out reduces cells per pod. Removing limits risks node-wide OOM; probes do not affect memory.',
      'kubectl-scale'
    ),
  ],
  interviewQuestions: [
    iq(
      'i13-1',
      'Geo-sharding',
      'Why H3 or S2 cells instead of lat/lng boxes, and how do you handle hot downtown cells and cell borders?',
      'Think uniform neighbours, hierarchical parents, and rebalancing.',
      'Hex/S2 cells give uniform neighbour distances, hierarchical parent/child ids (cheap re-sharding) and fast k-ring lookups. Shard on a coarse parent, index at a fine resolution, and always query the origin cell plus its k-ring to avoid border misses. Dense cells are split by moving to a finer shard resolution or adding replicas; a controller tracks per-cell load and updates a cell -> pod map.',
      'Candidate proposes sharding by city id only.',
      'What happens on a Saturday night in one neighbourhood of a huge city?',
      'Identifies intra-city skew and proposes dynamic cell splits plus per-shard autoscaling.'
    ),
    iq(
      'i13-2',
      'Order state machine',
      'Design the order state machine so that retries, cancels and rider timeouts can race without corrupting state.',
      'Every transition must be idempotent and guarded.',
      'Model explicit states and allowed edges. Apply each transition with a conditional update (expected state + version) and a unique transition id so retries are no-ops. Rider timeouts and customer cancels are just competing transitions; whoever wins first sets the state, and the loser receives a clear conflict. Emit events from an outbox so notifications and payments follow committed state.',
      'Candidate suggests distributed locks per order.',
      'What if the lock holder dies mid-transition?',
      'Prefers optimistic concurrency with idempotent transitions and an outbox over long-held locks.'
    ),
    iq(
      'i13-3',
      'Location fan-out',
      'Customers watch the rider move on a map. How do you fan out 75k pings/s without melting the system?',
      'Who actually needs each ping?',
      'Only customers with an active order for that rider need updates, so fan out by order id, not by cell. Downsample to 1 update per 2-4s, coalesce per rider, push via SSE/WebSocket gateways, and keep the latest position in the cell store for polling fallbacks. The ingest path is lossy by design: last-write-wins with drop of stale pings.',
      "Candidate says 'broadcast to everyone in the cell'.",
      'How many viewers does a rider really have?',
      'Targets subscribers by order and accepts lossy delivery for non-critical frames.'
    ),
  ],
};

// ───────────────────────── #14 District — Live Seat Locks & Flash Sale ─────────────────────────
export const DESIGN_14 = {
  id: 'sd-14-seat-locks-flash-sale',
  number: 14,
  title: 'District — Live Seat Locks & Flash Sale',
  shortTitle: 'Waiting Room · Seat Lease',
  subtitle:
    'Waiting-room admission control, atomic seat leases with TTL, idempotent payment holds, QR pass issuance and bot mitigation.',
  category: 'Booking & Commerce',
  difficulty: 'Staff',
  sloP99Ms: 450,
  availability: '99.95%',
  visualizerKey: 'kubectl',
  nodes: [
    node('fans', 'Fans (Flash Sale)', 'client', 0, 220, 40, 20000000, {
      note: 'Millions of fans and bots arrive in the same second when tickets drop.',
      v: ['kubectl'],
    }),
    node('edge', 'Edge WAF + Bot Mitigation', 'edge', 236, 220, 4, 2000000, {
      share: 0.95,
      note: 'TLS termination, device fingerprinting, rate limits and challenge pages for suspicious sessions.',
      c: ['openssl'],
      e: ['err-net-reset-by-peer'],
      v: ['kubectl'],
    }),
    node('wait', 'Waiting Room (admission control)', 'queue', 472, 220, 5, 1500000, {
      share: 0.8,
      note: 'Issues signed queue tokens and admits users at a rate the checkout path can absorb.',
      c: ['kubectl-top', 'free'],
      e: ['err-net-reset-by-peer'],
      v: ['kubectl'],
    }),
    node('chk', 'Checkout API', 'service', 708, 220, 20, 50000, {
      share: 0.12,
      note: 'Validates admission token, orchestrates seat lock + payment hold, returns a short-lived order.',
      c: ['kubectl-rollout', 'kubectl-top'],
      e: ['err-k8s-crashloopbackoff'],
      w: ['roll-back-a-bad-kubernetes-deploy'],
      v: ['kubectl'],
    }),
    node('seat', 'Seat Lock Service', 'service', 944, 100, 12, 60000, {
      share: 1,
      note: 'Acquires leases per seat: SET seat:ID holder NX PX 300000 and returns a fencing token.',
      c: ['kubectl-scale', 'kubectl-top'],
      e: ['err-kubectl-forbidden-rbac'],
      w: ['roll-back-a-bad-kubernetes-deploy'],
      v: ['kubectl'],
    }),
    node('pay', 'Payment Hold Service', 'service', 944, 300, 30, 25000, {
      share: 0.6,
      note: 'Creates an idempotent authorization hold keyed by (order_id, attempt). Capture happens after the seat is confirmed.',
      c: ['openssl', 'kubectl-top'],
      e: ['err-net-reset-by-peer'],
      v: ['kubectl'],
    }),
    node('redis', 'Redis Seat Leases (TTL)', 'cache', 1180, 100, 2, 150000, {
      share: 1,
      note: 'Primary + replica per shard. Lease TTL is shorter than the payment timeout window.',
      c: ['free', 'kubectl-top'],
      e: ['err-net-reset-by-peer'],
      v: ['kubectl'],
    }),
    node('psp', 'PSP / Bank (3rd party)', 'external', 1180, 230, 120, 30000, {
      share: 1,
      note: 'External payment provider. Slow and sometimes ambiguous: timeouts must be reconciled, not retried blindly.',
      c: ['openssl'],
      e: ['err-net-reset-by-peer'],
      v: ['kubectl'],
    }),
    node('db', 'Orders DB (Postgres)', 'db', 1180, 370, 10, 40000, {
      share: 1,
      note: 'Unique constraint on (event_id, seat_id) is the final backstop against double sales.',
      c: ['free'],
      v: ['kubectl'],
    }),
    node('qr', 'QR Pass Issuer', 'worker', 944, 460, 35, 20000, {
      share: 0.5,
      note: 'After capture, issues an HMAC-signed pass (order, seat, nonce) and sends it asynchronously.',
      c: ['openssl', 'kubectl-scale'],
      e: ['err-kubectl-forbidden-rbac'],
      v: ['kubectl'],
    }),
  ],
  edges: [
    edge('fans', 'edge', 'HTTPS', 4, 'shed', true),
    edge('edge', 'wait', 'HTTP/2', 1, 'shed', true),
    edge('wait', 'chk', 'admitted token', 1, 'block', true),
    edge('chk', 'seat', 'gRPC', 1, 'block', true),
    edge('chk', 'pay', 'gRPC', 1, 'block', true),
    edge('seat', 'redis', 'RESP (Lua)', 0.8, 'retry', true),
    edge('pay', 'psp', 'HTTPS', 6, 'retry', true),
    edge('pay', 'db', 'SQL', 1.5, 'retry', true),
    edge('pay', 'qr', 'capture event', 4, 'queue'),
  ],
  buildSteps: steps([
    [
      'Requirements and flash-sale math',
      'Translate a 2M-fan drop into admitted checkouts per second.',
      [
        '10,000 seats, 2M simultaneous arrivals, 5 minute lease; fairness and no double selling are hard requirements.',
        'The checkout path is the scarce resource: 60k seat-lock ops/s and 25k payment holds/s.',
        'Everything else (browse, queue page) must be CDN-cacheable or token-based.',
      ],
      'Admission rate = min(seat-lock capacity 60k/s, payment capacity 25k/s x 1/0.6 attempts) = 40k admits/s. 2M fans drain in 50s of pure throughput; but human checkout time (90s) means concurrency = 40k x 90 = 3.6M leases, so cap admits to about 3x the seat count.',
      'kubectl-top',
      'kubectl top pods -n sale --sort-by=memory | head',
    ],
    [
      'Core topology',
      'Put admission control in front of the expensive path.',
      [
        'Edge WAF scores and challenges bots, then the waiting room issues signed position tokens.',
        'Checkout accepts only valid tokens; seat service and payment service are separate to isolate failure.',
        'QR pass issuance is asynchronous from capture events.',
      ],
      'Token = HMAC(user, event, position, expiry). Verification is local (no DB hop) so the checkout API stays at 50k rps.',
      'openssl',
      'openssl dgst -sha256 -hmac "$KEY" -hex <<< "user42|evt9|pos18022|exp1735200000"',
    ],
    [
      'Scaling and seat partitioning',
      'Scale leases horizontally without cross-shard transactions.',
      [
        'Shard Redis by event_id + section so a hot show uses many shards while a lock touches one key.',
        'Lease: SET seat:ID holder NX PX 300000; confirm with a compare-and-delete Lua script using a fencing token.',
        'Autoscale seat and checkout deployments before the drop (pre-warm) rather than reacting to CPU.',
      ],
      'Pre-warm: scale checkout from 6 to 40 replicas 10 minutes before T0; HPA max 120. Each replica ~1.2k rps.',
      'kubectl-scale',
      'kubectl scale deployment/seat-lock -n sale --replicas=40',
    ],
    [
      'Failure modes and blast radius',
      'Plan for lease races, CrashLoops and TLS handshake spikes.',
      [
        'Lease expiry race: payment completes after TTL; the seat is already leased to someone else. The DB unique constraint plus fencing prevents a double sale.',
        'A bad checkout release enters CrashLoopBackOff; roll back immediately and keep the waiting room admitting at zero.',
        'Edge TLS spike: stateless session tickets and early-data off for payments; autoscale edge before T0.',
      ],
      'Lease 300s vs payment timeout 120s: always keep TTL >= 2.5x the worst-case payment window.',
      'kubectl-rollout',
      'kubectl rollout undo deployment/checkout -n sale && kubectl rollout status deployment/checkout -n sale',
    ],
    [
      'CLI observability and runbook',
      'Know which three commands to run first when the sale melts.',
      [
        'kubectl top shows saturated pods; free shows Redis hosts approaching maxmemory.',
        'openssl s_client confirms the edge presents the right chain under load.',
        'Rollout history shows exactly which release introduced the crashes.',
      ],
      'Runbook SLI: admitted-to-paid conversion > 55%, lease conflict rate < 3%, checkout p99 < 450ms.',
      'free',
      'free -m && kubectl top pods -n sale | sort -k3 -nr | head',
    ],
  ]),
  failurePresets: [
    preset(
      'lease-race',
      'Lease expiry race',
      ['seat'],
      'Payments take longer than the seat TTL; leases expire and two buyers think they hold the same seat.',
      'kubectl-top',
      'err-net-reset-by-peer',
      'Extend or refresh the lease on payment start, check fencing tokens at commit, and let the DB unique constraint reject the loser with a refund.'
    ),
    preset(
      'checkout-crashloop',
      'Checkout CrashLoop',
      ['chk'],
      'A bad release crashes on startup under load; checkout pods bounce and the waiting room fills up.',
      'kubectl-rollout',
      'err-k8s-crashloopbackoff',
      'kubectl rollout undo, hold admissions at zero until Ready replicas recover, then admit gradually.'
    ),
    preset(
      'edge-tls-spike',
      'Edge TLS spike',
      ['edge'],
      '2M new handshakes in seconds overload the edge; clients see resets and retries amplify the spike.',
      'openssl',
      'err-net-reset-by-peer',
      'Enable session tickets, add edge capacity, confirm chain and handshake time with openssl s_client -connect and cap retries client-side.'
    ),
  ],
  quiz: [
    mcq(
      'q14-1',
      'Which design prevents two buyers from holding the same seat under concurrent clicks?',
      [
        "Read seat state, then write 'held' if free (two separate calls)",
        'An atomic SET key holder NX PX <ttl> lease with a fencing token, backed by a DB unique constraint',
        'Client-side disabling of the seat button',
        'Locking the whole event in a single global mutex',
      ],
      1,
      'Atomic acquisition removes the check-then-act race, TTL frees abandoned seats, and the DB unique constraint is the final safety net.',
      'kubectl-top'
    ),
    multi(
      'q14-2',
      'Which are effective bot mitigations for a ticket drop? Select all that apply.',
      [
        'Challenge or proof-of-work at waiting-room entry',
        'Per-account and per-device purchase limits',
        'Signed, single-use admission tokens bound to the session',
        'Trusting the X-Forwarded-For header for rate limiting',
      ],
      [0, 1, 2],
      'XFF is client-controlled unless set by your edge. Challenges, limits and bound single-use tokens raise the cost of automation.',
      'openssl'
    ),
    predict(
      'q14-3',
      'During the sale the HPA cannot scale the seat-lock deployment. What does the event say?',
      '$ kubectl auth can-i patch deployments/scale -n sale \\\n    --as=system:serviceaccount:sale:hpa\nno',
      [
        "Error from server (Forbidden): deployments.apps 'seat-lock' is forbidden: User 'system:serviceaccount:sale:hpa' cannot patch resource 'deployments/scale'",
        "error: deployment 'seat-lock' exceeded its progress deadline",
        'Back-off restarting failed container',
        '0/12 nodes are available: Insufficient cpu',
      ],
      0,
      "`can-i` returning 'no' means missing RBAC on the scale subresource, which surfaces as a Forbidden error when the autoscaler tries to patch.",
      'kubectl-scale'
    ),
    fix(
      'q14-4',
      "Buyer A's payment finishes after their lease expired and Buyer B acquired the seat. A's code then deletes B's lease. Pick the fix.",
      'SET seat:42 userA EX 300\n...payment...\nDEL seat:42      # releases whatever lease is there',
      [
        "Delete only if the value still equals the holder's fencing token (compare-and-delete via Lua)",
        'Use EX 3000 so leases never expire',
        'Run DEL twice for safety',
        'Switch to FLUSHDB after payment',
      ],
      0,
      "A blind DEL can destroy someone else's lease. Compare-and-delete with a unique token (and fencing at commit) makes release safe.",
      'free'
    ),
  ],
  interviewQuestions: [
    iq(
      'i14-1',
      'Waiting room',
      'Design admission control for 2M simultaneous arrivals when checkout can only handle 40k users/s.',
      'Think token buckets driven by downstream health, fairness and cacheability.',
      'Serve a static, CDN-cached queue page and issue signed tokens with a position. A controller admits at a rate computed from downstream capacity (seat lock and payment headroom, error rates) and uses randomisation within arrival windows to avoid refresh races. Tokens are single-use with expiry; the queue can be sharded per event. Admission rate is a control loop: reduce on error budget burn.',
      "Candidate says 'put the queue in the database'.",
      'How many queue-status polls will 2M people generate per second?',
      'Realises polling must be cheap: static JSON on CDN, long-polling or push with jittered intervals.'
    ),
    iq(
      'i14-2',
      'Seat leases',
      'Redis fails over during the sale and loses recent leases. How do you avoid double selling?',
      'What is your source of truth?',
      'Treat Redis as an optimisation, not the truth. The orders DB has a unique constraint on (event_id, seat_id) and the commit validates the fencing token. After failover, some leases vanish and two buyers may proceed to payment, but only one commit succeeds; the other is auto-refunded or retried on another seat. Optionally use WAIT/min-replicas for stronger durability at a latency cost.',
      "Candidate says 'use Redlock and it is safe'.",
      'What about clock pauses, GC stalls and failover?',
      'Cites fencing tokens and DB-level uniqueness rather than trusting lock timing.'
    ),
    iq(
      'i14-3',
      'Idempotent payments',
      'A PSP call times out. Did the hold happen? How do you proceed without double charging?',
      'Unknown outcomes need reconciliation, not blind retries.',
      'Use an idempotency key per (order, attempt) and persist an INTENT row before calling. On timeout, mark the hold UNKNOWN, query the PSP by idempotency key/reference, and either confirm or void. Never create a new attempt until the previous one is resolved. A reconciliation job sweeps unknown states and releases seats whose holds failed.',
      'Candidate retries immediately three times.',
      'What if the first call actually succeeded?',
      'Uses idempotency keys and explicit UNKNOWN state with reconciliation.'
    ),
    iq(
      'i14-4',
      'QR pass issuance',
      'How do you issue and validate QR passes at the gate with flaky venue connectivity?',
      'Signed payloads allow offline verification; replay needs state.',
      'Issue HMAC- or signature-based passes containing order, seat, event and expiry, rotating keys with a key id. Gates verify signatures offline and keep a local used-set, syncing scans to the backend asynchronously; duplicate detection across gates is eventual, so define a short rescan window. Issuance is idempotent per order so retries return the same pass.',
      'Candidate proposes looking up every scan in the central DB.',
      "What if the venue's uplink drops?",
      'Designs for offline-first verification with eventual duplicate detection.'
    ),
  ],
};

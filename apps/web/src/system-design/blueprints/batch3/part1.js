import { node, edge, step, preset, quizQ, ask } from './helpers';

/* ───────────────────────── #21 E-Commerce Flash Sale & Inventory Leases ───────────────────────── */

export const DESIGN_21 = {
  id: 'sd-21',
  number: 21,
  pill: 'Waiting room · Leases · Breaker',
  title: 'E-Commerce Flash Sale & Inventory Leases',
  subtitle:
    'Virtual waiting room, atomic stock reservation with TTL leases, CDN static fallback, payment circuit breaker and canary rollback for a 15× traffic cliff.',
  category: 'Commerce & Traffic Shaping',
  difficulty: 'Staff',
  sloP99Ms: 350,
  availability: '99.95%',
  baseQps: 25000,
  visualizerKey: 'kubectl',
  nodes: [
    node('users', 'Shoppers', 'client', 0, 180, 25, 5000000, { v: ['networking'] }),
    node('cdn', 'CDN + Static Fallback', 'edge', 230, 180, 6, 1200000, {
      c: ['curl'],
      v: ['networking'],
    }),
    node('waitroom', 'Virtual Waiting Room', 'gateway', 460, 180, 10, 120000, {
      c: ['kubectl-scale', 'kubectl-top'],
      t: [],
      v: ['kubectl'],
    }),
    node('api', 'Checkout API (HPA)', 'service', 690, 180, 22, 60000, {
      c: ['kubectl-scale', 'kubectl-top', 'htop'],
      e: ['err-k8s-crashloopbackoff'],
      v: ['kubectl'],
    }),
    node('lease', 'Inventory Lease Service', 'service', 920, 80, 8, 40000, {
      c: ['kubectl-top', 'htop'],
      e: ['err-k8s-crashloopbackoff'],
      v: ['kubectl'],
    }),
    node('stock', 'Stock Ledger (Redis + Lua)', 'cache', 1150, 80, 2, 150000, {
      c: ['iostat', 'htop'],
      v: ['kernel'],
    }),
    node('pay', 'Payment Gateway + Breaker', 'external', 920, 270, 110, 30000, {
      c: ['curl'],
      v: ['networking'],
    }),
    node('orders', 'Orders DB (sharded PG)', 'db', 1150, 270, 14, 25000, {
      c: ['iostat', 'htop'],
      v: ['kernel'],
    }),
    node('canary', 'Canary Controller (Helm)', 'control', 690, 340, 5, 5000, {
      c: ['helm-upgrade', 'helm-rollback', 'kubectl-rollout'],
      w: ['release-with-helm'],
      v: ['kubectl'],
    }),
    node('registry', 'Container Registry', 'external', 460, 340, 40, 3000, {
      c: ['kubectl-rollout'],
      e: ['err-k8s-imagepullbackoff'],
      v: ['kubectl'],
    }),
  ],
  edges: [
    edge('users', 'cdn', 'HTTPS', 15, 'shed'),
    edge('cdn', 'waitroom', 'HTTP/2', 6, 'shed'),
    edge('waitroom', 'api', 'HTTP/2 + admit token', 4, 'queue'),
    edge('api', 'lease', 'gRPC', 5, 'reject'),
    edge('lease', 'stock', 'RESP (Lua EVAL)', 1, 'block'),
    edge('api', 'pay', 'HTTPS + idempotency key', 12, 'breaker'),
    edge('pay', 'orders', 'SQL commit', 6, 'block'),
    edge('registry', 'canary', 'OCI pull', 40, 'retry', false),
    edge('canary', 'api', 'Helm rollout', 8, 'none', false),
  ],
  buildSteps: [
    step(
      0,
      'Size the cliff before you draw boxes: a 10-minute drop concentrates demand on a few hot SKUs while stock is finite and payment providers cap you.',
      [
        'Peak 375k QPS arrival vs 60k QPS checkout capacity: the waiting room must shed or queue ~84% of arrivals.',
        'Stock lease TTL = payment p99 (110 ms) × 3 retries + 30 s user think time ≈ 90 s; leaked leases cost sales, not just memory.',
        'Error budget at 99.95% = 21.6 min/month; one botched flash sale burns it, so rollback must be < 2 min.',
        'Admit rate = min(api capacity, payment capacity) × 0.8 headroom ≈ 24k sessions/s.',
      ],
      ['users', 'waitroom', 'api'],
      ['kubectl-top']
    ),
    step(
      1,
      'Static CDN fallback absorbs the browse load; the waiting room hands out signed admit tokens; checkout only ever sees admitted traffic.',
      [
        'CDN serves a cached product page + a static "queue" shell even if the origin is down.',
        'Waiting room issues a signed, short-lived admit token; the API verifies it statelessly.',
        'Inventory lease service does an atomic Lua DECR + lease-record write in Redis, keyed by SKU.',
        'Payment goes through a breaker with an idempotency key; orders commit only after payment success.',
      ],
      ['cdn', 'waitroom', 'lease', 'stock', 'pay'],
      ['curl', 'kubectl-scale']
    ),
    step(
      2,
      'Scale the stateless tier on demand and partition the stateful tier by SKU.',
      [
        'HPA on checkout API with a pre-warmed floor; kubectl scale before the drop, not after.',
        'Partition stock by sku_id hash; hot SKUs get a dedicated shard plus a pre-split counter (N sub-counters).',
        'Orders DB sharded by order_id; the write path never joins stock.',
        'Pre-pull the image on all nodes so scale-out is not bounded by registry throughput.',
      ],
      ['api', 'stock', 'orders', 'registry'],
      ['kubectl-scale', 'kubectl-rollout']
    ),
    step(
      3,
      'Decide what degrades first: browse > checkout > payment. Leases expire by TTL so a crash never strands stock.',
      [
        'Registry limit or outage: pods stuck in ImagePullBackOff, so pre-pull and mirror.',
        'Lease reaper crash-loops: stock looks sold-out while orders stay flat; TTL on the key is the safety net.',
        'Payment provider degradation opens the breaker: admit fewer users, show "try again", never double charge.',
        'Blast radius of the waiting room is every shopper, so run it on an isolated node pool.',
      ],
      ['registry', 'lease', 'pay'],
      ['kubectl-rollout', 'kubectl-top']
    ),
    step(
      4,
      'Runbook: watch saturation, roll forward or back in one command, and prove it with numbers.',
      [
        'kubectl top pods -l app=checkout for CPU throttling; htop/iostat on the Redis and DB hosts.',
        'helm upgrade --atomic for canary; helm rollback checkout <rev> if p99 > SLO for 2 windows.',
        'kubectl rollout status/undo to confirm the ReplicaSet swap completed.',
        'Post-sale: reconcile leases vs orders, release remaining stock.',
      ],
      ['canary', 'api'],
      ['helm-upgrade', 'helm-rollback', 'kubectl-rollout', 'htop', 'iostat']
    ),
  ],
  failurePresets: [
    preset(
      'registry-pull-limit',
      'Registry pull limit',
      ['registry', 'canary'],
      'New checkout pods stay in ImagePullBackOff; HPA scale-out stalls at 12 of 40 replicas while the queue grows.',
      'kubectl-rollout',
      'err-k8s-imagepullbackoff'
    ),
    preset(
      'stock-lease-leak',
      'Stock lease leak',
      ['lease', 'stock'],
      'Lease reaper is crash-looping; reserved stock climbs while orders stay flat and the SKU shows sold-out with 38% unsold.',
      'kubectl-top',
      'err-k8s-crashloopbackoff'
    ),
    preset(
      'checkout-spike',
      'Checkout spike',
      ['api', 'pay'],
      'Checkout p99 hits 3× SLO, the payment breaker flaps open/half-open and the admit rate must be cut immediately.',
      'kubectl-scale',
      'err-k8s-crashloopbackoff'
    ),
  ],
  quiz: [
    quizQ(
      'q21-1',
      'mcq',
      'The drop starts in 5 minutes. Which action protects checkout capacity without waiting for HPA lag?',
      [
        'kubectl scale deployment/checkout --replicas=40 (pre-warm) while the waiting room admits at a fixed rate',
        'kubectl top pods and wait for the load to rise',
        'helm rollback to the previous release',
        'iostat -x 1 on the API nodes',
      ],
      0,
      'Autoscalers react after saturation. Pre-scaling the stateless tier and capping admission at the waiting room keeps latency flat.',
      'kubectl-scale'
    ),
    quizQ(
      'q21-2',
      'multi',
      'Which signals together prove an inventory lease leak? (select all)',
      [
        'Reserved count rises while completed orders stay flat',
        'Lease keys exist past their TTL in the ledger',
        'Canary p99 improves after rollout',
        'Release rate is lower than reserve rate for longer than the TTL window',
      ],
      [0, 1, 3],
      'A leak shows reservations never turning into orders or releases. The reaper pod being CPU-throttled or crash-looping (kubectl top) is a common root cause. Canary latency is unrelated.',
      'kubectl-top'
    ),
    quizQ(
      'q21-3',
      'predict',
      'What happens to the rollout and to live traffic?',
      [
        'The rollout stalls; the old ReplicaSet keeps serving because maxUnavailable protects capacity. Fix the pull limit or secret.',
        'The rollout completes silently and the pod becomes Ready.',
        'All old pods are killed immediately, causing a full outage.',
        'Helm rolls back automatically with no flags.',
      ],
      0,
      'A pod in ImagePullBackOff never turns Ready, so the Deployment controller stops progressing but does not remove healthy old pods past maxUnavailable.',
      'kubectl-rollout',
      '$ kubectl rollout status deploy/checkout-canary\nWaiting for deployment "checkout-canary" rollout to finish: 1 of 4 updated replicas are available...\n$ kubectl get pods -l app=checkout\ncheckout-canary-6f7c9d-x2k8p   0/1   ImagePullBackOff   0   4m'
    ),
    quizQ(
      'q21-4',
      'fix',
      'The canary regressed p99 and pods crash-loop, but the release stayed half-applied. Pick the fix to make failed upgrades self-revert.',
      [
        'Add --atomic --timeout 5m so Helm rolls the release back if it does not become healthy',
        'Add --force and retry',
        'Delete the crash-looping pods by hand',
        'Set replicas to 0 for the whole chart',
      ],
      0,
      '--atomic makes Helm wait for readiness and roll back on failure, so a bad canary cannot linger half-applied during a sale.',
      'helm-upgrade',
      '$ helm upgrade checkout ./chart --set image.tag=v2.8.0'
    ),
  ],
  interviewQuestions: [
    ask(
      'i21-1',
      'Admission control',
      'Why add a virtual waiting room instead of simply autoscaling checkout?',
      'Compare autoscaler reaction time with the shape of a drop and the cost of oversell.',
      'Autoscaling needs minutes (metrics lag, image pull, warm-up) and cannot create stock or payment capacity. A waiting room converts an unbounded arrival rate into a bounded admit rate that matches the tightest downstream (payment/stock), gives fairness (FIFO or randomized), and keeps the origin healthy. Autoscaling remains useful for the admitted tier, but only behind the gate.',
      'What if the waiting room itself becomes the bottleneck? Keep it stateless (signed tokens), push the queue shell to CDN, and use a randomized-ticket model so state per user is O(1).'
    ),
    ask(
      'i21-2',
      'Inventory consistency',
      'Design atomic stock reservation for a SKU with 500 units and 300k concurrent buyers.',
      'Think Lua scripts, leases with TTL, and hot-key sharding.',
      'Use a single atomic operation: a Lua script checks remaining > 0, decrements, and writes lease:{sku}:{token} with a TTL equal to the payment window. On payment success the lease converts to an order; on failure or expiry the reaper (or key-expiry event) returns the unit. Oversell is impossible because the decrement is atomic; undersell is bounded by the TTL.',
      'A single hot SKU saturates one Redis shard at ~200k ops/s. Split it into N sub-counters with a randomized pick plus a fallback scan, accepting a small tail where the last units are claimed via the slow path.'
    ),
    ask(
      'i21-3',
      'Payment resilience',
      'The PSP starts returning 5xx at 40%. What does the system do in the first 60 seconds?',
      'Circuit breaker states, idempotency and what you tell the user.',
      'The breaker opens after an error-rate threshold, fails fast, and the admit rate is reduced to what the healthy PSP path (or a second PSP) can handle. Idempotency keys make retries safe. Leases are extended once, then expire, so stock returns to the pool. Users see a calm retry state, not a spinner, and we never charge without an order record.',
      'What about requests already in flight when the breaker opens? Use a payment-intent state machine (pending → captured/void) with a reconciliation job that resolves ambiguous outcomes.'
    ),
    ask(
      'i21-4',
      'Release safety',
      'You are mid-sale and the canary shows a p99 regression. How do you roll back safely?',
      'Helm revisions, readiness gates, schema compatibility.',
      'Gate canary at 5% with automatic analysis on p99, error rate and payment success. If breached for two windows, helm rollback to the last good revision and confirm with kubectl rollout status. This is only safe if the new version was backward-compatible with the lease/order schema (expand/contract migrations), so in-flight leases still resolve.',
      'What if the bad build already wrote data in a new format? Dual-read for one release, feature-flag writes, and keep the writer behind the flag until the canary is fully promoted.'
    ),
  ],
};

/* ───────────────────────── #22 Distributed DNS Resolver & Geo-Steering ───────────────────────── */

export const DESIGN_22 = {
  id: 'sd-22',
  number: 22,
  pill: 'Resolver · NXDOMAIN cache · GeoDNS',
  title: 'Distributed DNS Resolver & Geo-Steering',
  subtitle:
    'Anycast recursive resolvers with positive/negative caching, authoritative GeoDNS steering, TTL tuning and health-driven failover.',
  category: 'Networking & Edge',
  difficulty: 'Staff',
  sloP99Ms: 80,
  availability: '99.999%',
  baseQps: 120000,
  visualizerKey: 'networking',
  nodes: [
    node('clients', 'Stub Resolvers', 'client', 0, 170, 12, 2000000, {
      c: ['nslookup', 'host'],
      v: ['networking'],
    }),
    node('anycast', 'Anycast VIP (BGP)', 'edge', 230, 170, 2, 600000, {
      c: ['mtr', 'traceroute'],
      v: ['networking'],
    }),
    node('recursive', 'Recursive Resolver Pool', 'service', 460, 170, 4, 400000, {
      c: ['dig', 'nslookup'],
      e: ['err-net-temporary-failure-in-name-resolution'],
      w: ['debug-a-dns-problem'],
      v: ['networking'],
    }),
    node('cache', 'Resolver Cache (pos + neg)', 'cache', 690, 70, 1, 900000, {
      c: ['dig'],
      e: ['err-net-dns-nxdomain'],
      v: ['networking'],
    }),
    node('auth', 'Authoritative NS (GeoDNS)', 'service', 690, 250, 10, 180000, {
      c: ['dig', 'whois', 'host'],
      e: ['err-net-could-not-resolve-host'],
      w: ['debug-a-dns-problem'],
      v: ['networking'],
    }),
    node('upstream', 'Root / TLD Upstream', 'external', 690, 380, 35, 60000, {
      c: ['dig', 'traceroute'],
      v: ['networking'],
    }),
    node('geo', 'Geo-Steering Policy', 'control', 920, 250, 2, 150000, {
      c: ['dig'],
      v: ['networking'],
    }),
    node('zone', 'Signed Zone Store', 'db', 1150, 250, 3, 100000, {
      c: ['dig', 'whois'],
      v: ['networking'],
    }),
    node('health', 'Endpoint Health Prober', 'observability', 920, 380, 5, 20000, {
      c: ['mtr', 'curl'],
      v: ['networking'],
    }),
    node('metrics', 'Query Log (dnstap)', 'observability', 920, 70, 1, 300000, {
      c: ['dig'],
      v: ['networking'],
    }),
  ],
  edges: [
    edge('clients', 'anycast', 'UDP/53', 12, 'drop'),
    edge('anycast', 'recursive', 'UDP/53 + TCP fallback', 1, 'shed'),
    edge('recursive', 'cache', 'in-process', 0.3, 'none'),
    edge('recursive', 'auth', 'UDP/53 + EDNS(0)', 10, 'drop'),
    edge('recursive', 'upstream', 'UDP/53', 35, 'drop', false),
    edge('auth', 'geo', 'gRPC', 2, 'none'),
    edge('geo', 'zone', 'IXFR / DNSSEC read', 3, 'buffer'),
    edge('health', 'geo', 'HTTP health feed', 5, 'none', false),
    edge('recursive', 'metrics', 'dnstap', 1, 'drop', false),
    edge('auth', 'metrics', 'dnstap', 1, 'drop', false),
  ],
  buildSteps: [
    step(
      0,
      'DNS is a read-mostly, latency-critical, caching problem: the cache hit ratio is the capacity plan.',
      [
        '120k QPS at ~94% hit ratio leaves ~7k QPS of upstream misses per region.',
        'Budget: stub→anycast RTT 12 ms + resolver 4 ms + (miss) auth 10 ms ≈ 26 ms p50, p99 < 80 ms.',
        'Negative caching (SOA minimum) must be short enough for fast repair, long enough to survive NXDOMAIN storms.',
        'Failover target: < 30 s for a dead resolver POP (BGP withdraw + client retry).',
      ],
      ['clients', 'recursive', 'cache'],
      ['dig']
    ),
    step(
      1,
      'Clients hit an anycast VIP; recursors answer from cache or walk to authoritative servers that steer by geography.',
      [
        'Anycast VIP announced from every POP; health-gated BGP announcements.',
        'Recursive pool keeps a shared positive + negative cache, with prefetch for expiring hot names.',
        'Authoritative tier consults a policy engine (geo, ECS, health) before signing the answer.',
        'Zones are signed once and served from memory; IXFR keeps replicas in sync.',
      ],
      ['anycast', 'recursive', 'auth', 'geo', 'zone'],
      ['dig', 'nslookup']
    ),
    step(
      2,
      'Scale by POP and shard caches by qname hash; steer users with ECS, not the resolver IP.',
      [
        'Per-POP resolver pools scale horizontally; consistent hashing on qname keeps cache locality.',
        'Authoritative anycast per region; policy engine replicated, zone store is read-only for the data plane.',
        'TTL policy: 30–60 s for steered A/AAAA, 300–3600 s for stable records, negative TTL ≤ 60 s.',
        'Rate-limit (RRL) per client prefix to blunt amplification and random-subdomain floods.',
      ],
      ['recursive', 'cache', 'auth', 'geo'],
      ['dig', 'host']
    ),
    step(
      3,
      'Failure modes are mostly cache-shaped: stale data, poisoned negatives, and partial POP failure.',
      [
        'NXDOMAIN flood evicts hot positives; cap negative entries and enable aggressive NSEC caching.',
        'Resolver up but upstream dead is a silent failure; health probes must run a real recursive query.',
        'Geo flip with long TTLs causes flapping; align steering TTL with health-check interval.',
        'Serve-stale (RFC 8767) keeps answers flowing while authoritative servers are unreachable.',
      ],
      ['cache', 'anycast', 'geo'],
      ['mtr', 'traceroute']
    ),
    step(
      4,
      'Runbook: prove where it breaks by querying each layer directly.',
      [
        'dig @resolver name vs dig @authoritative name +norec: isolates cache vs origin.',
        'dig +trace follows delegation; whois for registrar/NS delegation mismatches.',
        'mtr/traceroute to the anycast VIP shows which POP a client reaches.',
        'Follow the debug-a-dns-problem workflow top to bottom before escalating.',
      ],
      ['recursive', 'auth'],
      ['dig', 'nslookup', 'host', 'whois', 'mtr', 'traceroute']
    ),
  ],
  failurePresets: [
    preset(
      'nxdomain-flood',
      'NXDOMAIN flood',
      ['recursive', 'cache'],
      'Random-subdomain attack: negative cache churns, hit ratio falls from 94% to 41% and upstream QPS rises ×6.',
      'dig',
      'err-net-dns-nxdomain'
    ),
    preset(
      'resolver-timeout',
      'Resolver timeout',
      ['anycast', 'recursive'],
      'One POP answers SERVFAIL/timeouts while BGP still announces it; clients see intermittent resolution failures.',
      'mtr',
      'err-net-temporary-failure-in-name-resolution'
    ),
    preset(
      'stale-ttl-flap',
      'Stale TTL flap',
      ['geo', 'cache'],
      'Steering flips regions every health tick, but caches hold 300 s answers so users oscillate between healthy and dead endpoints.',
      'dig',
      'err-net-could-not-resolve-host'
    ),
  ],
  quiz: [
    quizQ(
      'q22-1',
      'mcq',
      'A client gets NXDOMAIN for a record you created 30 seconds ago. Which check isolates a stale negative cache?',
      [
        'dig @authoritative name +norec, then dig @resolver name and compare answers and TTLs',
        'traceroute to the name',
        'whois on the registrar',
        'host -t PTR 127.0.0.1',
      ],
      0,
      'Asking the authoritative server directly (no recursion) proves the record exists; the resolver answer with a counting-down SOA-minimum TTL proves a cached negative.',
      'dig'
    ),
    quizQ(
      'q22-2',
      'multi',
      'Which controls reduce cache-miss amplification in a random-subdomain NXDOMAIN flood? (select all)',
      [
        'Aggressive NSEC/NSEC3 negative caching',
        'Per-client-prefix response-rate limiting',
        'Raise the positive TTL for every zone to 1 day',
        'Serve-stale for known zones while upstream is slow',
      ],
      [0, 1, 3],
      'NSEC caching answers whole non-existent ranges, RRL caps abuse, serve-stale protects legit names. Raising positive TTL does nothing for unique names and hurts failover.',
      'dig'
    ),
    quizQ(
      'q22-3',
      'predict',
      'What does the second query show?',
      [
        'The same record served from cache with a lower TTL (about 280)',
        'TTL reset to 300 because the resolver re-queried the authoritative',
        'NXDOMAIN',
        'A referral to the root servers',
      ],
      0,
      'A caching resolver counts the TTL down; only after expiry does it re-fetch and reset to the original TTL.',
      'dig',
      '$ dig +noall +answer app.example.com @resolver-a\napp.example.com. 300 IN A 198.51.100.7\n$ sleep 20; dig +noall +answer app.example.com @resolver-a\n???'
    ),
    quizQ(
      'q22-4',
      'fix',
      'A US user behind a public resolver keeps getting the EU endpoint. Choose the fix.',
      [
        'Enable EDNS Client Subnet at the resolver and let the authoritative steer on the client prefix',
        'Lower the SOA serial',
        'Switch the zone to TCP only',
        'Delete the A record and rely on CNAME flattening',
      ],
      0,
      'Without ECS the authoritative only sees the resolver IP, so geo steering follows the resolver location. ECS (with a truncated prefix for privacy) fixes locality.',
      'dig',
      '$ dig +short shop.example.com @8.8.8.8\n203.0.113.20   # EU edge, user is in us-west'
    ),
  ],
  interviewQuestions: [
    ask(
      'i22-1',
      'Cache design',
      'How do you choose positive vs negative TTLs, and what breaks if you get them wrong?',
      'SOA minimum controls the negative TTL; think about repair time versus attack load.',
      'Positive TTLs trade failover speed for load (steered records 30–60 s, static 1 h). Negative TTL is the SOA minimum clamped by the resolver; too long and newly created records look missing, too short and NXDOMAIN storms hammer the authoritative tier. Add prefetch for hot names and serve-stale for resilience.',
      'What if a customer launches a service and complains for an hour? Provide a purge API on the recursive tier and keep a short negative TTL on customer zones.'
    ),
    ask(
      'i22-2',
      'Geo-steering',
      'Resolver-IP geolocation vs EDNS Client Subnet: which do you choose and why?',
      'Accuracy, privacy and cache fragmentation.',
      'ECS gives client-prefix accuracy and fixes public-resolver mislocation, but fragments the cache by prefix and leaks location. Truncate to /24 (/56 for IPv6), only send ECS to zones that opt in, and fall back to resolver-IP geo plus latency measurements when ECS is absent.',
      'How do you prevent cache explosion? Cap scope-prefix length, and cache by returned scope not by query prefix.'
    ),
    ask(
      'i22-3',
      'Anycast failover',
      'A POP is half-broken (answers some queries). How does anycast fail over?',
      'BGP withdraws only on a failed local health check, so design the check.',
      'Health-gate the BGP announcement on an end-to-end synthetic query (recursive resolution of a canary name), not process liveness. On failure withdraw the route; clients converge in seconds. Dampen flapping with hold-down timers and keep capacity ≥ N+1 per region so the remaining POPs absorb the load.',
      'Stateful TCP fallback mid-flow breaks on route change. DNS over UDP is mostly idempotent; for DoT/DoH use connection draining before withdrawal.'
    ),
    ask(
      'i22-4',
      'TTL tuning',
      'You must migrate a record to a new IP with near-zero downtime. What is the plan?',
      'TTL is a promise you made earlier, not a setting you change now.',
      'Lower the TTL at least one old-TTL period before the cutover, switch the record, verify with dig against both resolvers and authoritative, keep the old endpoint serving until the old TTL has fully expired, then raise the TTL again. Monitor stragglers via query logs.',
      'What about clients that ignore TTLs? Keep the old endpoint as a redirecting proxy for a while and measure residual traffic.'
    ),
  ],
};

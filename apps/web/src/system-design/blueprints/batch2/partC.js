import { node, edge, steps, preset, mcq, multi, predict, fix, iq } from '../helpers';

// ───────────────────────── #15 Uber / Rapido — Geospatial Matching & Surge ─────────────────────────
export const DESIGN_15 = {
  id: 'sd-15-geo-matching-surge',
  number: 15,
  title: 'Uber / Rapido — Geospatial Matching & Surge',
  shortTitle: 'GPS · Match · Surge',
  subtitle:
    'High-QPS GPS ingestion, spatial index partitioning, optimistic dispatch locking and WebSocket reconnect storms after regional blips.',
  category: 'Geo & Marketplace',
  difficulty: 'Staff',
  sloP99Ms: 200,
  availability: '99.95%',
  visualizerKey: 'networking',
  nodes: [
    node('pax', 'Rider Apps', 'client', 0, 120, 30, 20000000, {
      note: 'Request a ride, watch the driver approach, receive offers and surge quotes.',
      v: ['networking'],
    }),
    node('drivers', 'Driver Apps (GPS 1/4Hz)', 'client', 0, 360, 30, 20000000, {
      share: 0.5,
      note: 'Every online driver reports location every ~4s and listens for offers over a persistent socket.',
      v: ['networking'],
    }),
    node('ws', 'WebSocket Gateway', 'gateway', 236, 240, 8, 600000, {
      note: 'Terminates millions of long-lived sockets; sticky per user via consistent hashing and a session resume token.',
      c: ['ss', 'tcpdump', 'sar'],
      e: ['err-net-network-is-unreachable'],
      t: ['how-check-network-interface-speed-and-packet-drops'],
      v: ['networking'],
    }),
    node('match', 'Matching Service', 'service', 472, 120, 30, 100000, {
      share: 0.3,
      note: 'Queries nearby drivers, scores by ETA and fairness, then offers the trip with an optimistic lock.',
      c: ['kubectl-events', 'vmstat'],
      e: ['err-k8s-failed-scheduling-insufficient'],
      v: ['networking'],
    }),
    node('gps', 'GPS Ingest (Kafka)', 'queue', 472, 360, 5, 800000, {
      share: 0.7,
      note: 'Partitioned by spatial cell. Lossy by design: only the newest position per driver matters.',
      c: ['vmstat', 'sar'],
      e: ['err-net-network-is-unreachable'],
      v: ['networking'],
    }),
    node('lock', 'Dispatch Lock (CAS)', 'cache', 708, 60, 3, 200000, {
      share: 0.3,
      note: 'SET driver:ID offer NX PX 15000 reserves a driver for one offer; accept uses compare-and-set.',
      c: ['ss'],
      v: ['networking'],
    }),
    node('surge', 'Surge Pricing Engine', 'service', 708, 200, 15, 80000, {
      share: 1,
      note: 'Per-cell demand/supply ratio, smoothed and published every 30s; clamps multipliers.',
      c: ['kubectl-events', 'vmstat'],
      e: ['err-k8s-failed-scheduling-insufficient'],
      v: ['networking'],
    }),
    node('idx', 'Spatial Index Shards (S2/H3)', 'cache', 708, 360, 3, 500000, {
      share: 1,
      note: 'In-memory cell -> driver sets. Partitioned by cell parent; hot cells are split dynamically.',
      c: ['vmstat', 'sar', 'ss'],
      e: ['err-net-network-is-unreachable'],
      t: ['how-check-network-interface-speed-and-packet-drops'],
      v: ['networking'],
    }),
    node('trip', 'Trip Store (Cassandra)', 'db', 944, 60, 9, 80000, {
      share: 1,
      note: 'Trip state machine persisted with LWT for assignment. Written once per offer/accept, not per ping.',
      c: ['sar'],
      v: ['networking'],
    }),
    node('k8s', 'K8s Scheduler / Autoscaler', 'control', 944, 280, 1, 10000, {
      share: 0.001,
      note: 'Schedules matching, surge and index pods; scaling stalls if the cluster has no allocatable CPU.',
      c: ['kubectl-events'],
      e: ['err-k8s-failed-scheduling-insufficient'],
      v: ['networking'],
    }),
  ],
  edges: [
    edge('pax', 'ws', 'WSS', 15, 'shed', true),
    edge('drivers', 'ws', 'WSS', 15, 'drop'),
    edge('ws', 'match', 'gRPC', 1, 'shed', true),
    edge('match', 'idx', 'cell query', 1, 'retry', true),
    edge('match', 'surge', 'gRPC', 1, 'retry', true),
    edge('match', 'lock', 'RESP', 0.8, 'retry', true),
    edge('lock', 'trip', 'CQL (LWT)', 2, 'retry', true),
    edge('ws', 'gps', 'batch', 2, 'drop'),
    edge('gps', 'idx', 'consume', 8, 'queue'),
    edge('k8s', 'match', 'schedule', 2),
    edge('k8s', 'surge', 'schedule', 2),
    edge('k8s', 'idx', 'schedule', 2),
  ],
  buildSteps: steps([
    [
      'Requirements and ingestion math',
      'Size GPS ingestion and matching separately; they scale on different axes.',
      [
        '5M online drivers pinging every 4s is 1.25M writes/s, but only the newest value per driver matters.',
        'Matching is far smaller: about 5k ride requests/s peak, each scanning 50-200 candidate drivers.',
        'p99 request-to-offer target is 200ms; surge quotes can be 30s stale.',
      ],
      'GPS: 5M / 4s = 1.25M msg/s x 80B = 100MB/s. Batch 10 pings per HTTP/WS frame to cut packet rate 10x. Matching: 5k/s x 100 candidates = 500k cell reads/s.',
      'sar',
      'sar -n DEV 1 5    # rxkB/s, txkB/s and packet rates on the gateway NIC',
    ],
    [
      'Core topology',
      'Split connection handling, ingestion, matching and state.',
      [
        'WebSocket gateways hold sockets and forward batches; they hold no business state.',
        'Ingest writes to Kafka partitioned by spatial cell; index shards consume and update in-memory cell sets.',
        'Matching reads the index, asks surge for the multiplier and reserves the driver with an optimistic lock.',
      ],
      'Per-socket memory ~20KB x 600k sockets per gateway = 12GB. Plan 10 gateways per million concurrent sockets with headroom.',
      'ss',
      "ss -s && ss -tan state established '( sport = :443 )' | wc -l",
    ],
    [
      'Scaling: spatial partitioning and hot cells',
      'Distribute the map and survive rush-hour concentration.',
      [
        'Partition index by S2/H3 parent cell; neighbouring cells co-locate so k-ring queries stay on one shard.',
        'Hot cells (airports, stadiums) are split into finer cells and replicated for reads.',
        'Gateway autoscaling is slow, so keep 30% headroom and pre-scale before known events.',
      ],
      'Index shard memory: 100k drivers x 64B = 6.4MB per parent cell; 200 parent cells per pod = 1.3GB. Hot cell split trigger: > 5k updates/s.',
      'vmstat',
      'vmstat 1 5    # r (run queue), si/so (swap), us/sy/id on index nodes',
    ],
    [
      'Failure modes and blast radius',
      'Handle reconnect storms, hot cells and unschedulable pods.',
      [
        'Regional blip disconnects 5M sockets; naive reconnects create a thundering herd. Require exponential backoff with full jitter and server-sent retry-after.',
        'A shard serving a hot cell can saturate its NIC; drop stale pings first and shed by distance.',
        'If the scheduler cannot place new pods (Insufficient cpu), autoscaling silently fails; alert on Pending pods.',
      ],
      'Storm: 5M reconnects over a 60s jittered window = 83k conn/s, which is within the 100k conn/s handshake budget. With no jitter, 5M in 1s = 50x over.',
      'kubectl-events',
      'kubectl get events -A --field-selector reason=FailedScheduling --sort-by=.lastTimestamp | tail',
    ],
    [
      'CLI observability and runbook',
      "Answer 'is it the network, the host or the scheduler?' in a few commands.",
      [
        'tcpdump confirms whether SYNs, RSTs or retransmits dominate during a reconnect wave.',
        'sar -n EDEV reveals NIC drops and errors; vmstat shows run-queue pressure.',
        'kubectl events show scheduling and eviction reasons.',
      ],
      'Runbook SLI: socket reconnect success > 99% within 60s, NIC drops = 0, Pending pods = 0.',
      'tcpdump',
      "tcpdump -ni eth0 'tcp[tcpflags] & (tcp-syn|tcp-rst) != 0' -c 50",
    ],
  ]),
  failurePresets: [
    preset(
      'reconnect-storm',
      'Reconnect storm',
      ['ws'],
      'A regional network blip drops millions of sockets; everyone reconnects at once and the gateways collapse under handshakes.',
      'ss',
      'err-net-network-is-unreachable',
      'Enable server-side retry-after, shed new connections at the edge, roll clients to jittered backoff, and watch SYN-RECV and established counts with ss.'
    ),
    preset(
      'hot-cell',
      'Shard hot cell',
      ['idx'],
      'A stadium event concentrates drivers in one cell; its shard saturates CPU and NIC, increasing match latency.',
      'sar',
      'err-net-network-is-unreachable',
      'Check packet drops with sar -n EDEV, split the cell, replicate reads and drop stale pings first.'
    ),
    preset(
      'scheduler-starve',
      'Scheduler starve',
      ['k8s', 'surge'],
      'Autoscaler asks for more surge pods but the cluster has no free CPU; pods stay Pending and quotes go stale.',
      'kubectl-events',
      'err-k8s-failed-scheduling-insufficient',
      'Read FailedScheduling events, add nodes or lower requests, and keep surge in a priority class.'
    ),
  ],
  quiz: [
    mcq(
      'q15-1',
      'A regional blip disconnects 5M WebSocket clients. What combination best prevents a thundering herd on reconnect?',
      [
        'Clients retry immediately and indefinitely',
        'Exponential backoff with full jitter, server-provided retry-after and admission limits at the gateway',
        'A fixed 1 second retry interval for all clients',
        'Increase TCP keepalive on the server',
      ],
      1,
      'Jittered backoff spreads load in time; retry-after lets the server control the pace; admission limits protect handshakes.',
      'ss'
    ),
    multi(
      'q15-2',
      'Which observations suggest the receive path is saturated or dropping packets? Select all that apply.',
      [
        'sar -n EDEV shows non-zero rxdrop/s or rxfifo/s',
        'Rising TCP retransmits in ss -s or nstat',
        'vmstat shows steady 95% idle CPU and no softirq load',
        'One CPU core pinned at high softirq (si) time while others idle',
      ],
      [0, 1, 3],
      'Drops, retransmits and a single core stuck in softirq indicate NIC queue or IRQ imbalance; idle CPU with no drops does not.',
      'sar'
    ),
    predict(
      'q15-3',
      'Autoscaling requested more matching pods. What status do the new pods show?',
      '$ kubectl get events --field-selector reason=FailedScheduling\n0/40 nodes are available: 40 Insufficient cpu.',
      ['Pending', 'CrashLoopBackOff', 'Running (not Ready)', 'Evicted'],
      0,
      'FailedScheduling means the scheduler could not place the pod, so it stays Pending until capacity appears.',
      'kubectl-events'
    ),
    fix(
      'q15-4',
      'After a blip the whole fleet reconnects in lockstep. Pick the fix for the client loop.',
      'while (!connected) {\n  ws.connect();\n  sleep(1);   // fixed delay\n}',
      [
        'delay = random(0, min(cap, base * 2^attempt)) with a server hint, instead of a fixed sleep',
        'sleep(0) so reconnect is faster',
        'Open 10 sockets in parallel',
        'Disable TLS to speed up the handshake',
      ],
      0,
      'A fixed interval synchronises clients. Full-jitter exponential backoff decorrelates them and caps aggregate rate.',
      'tcpdump'
    ),
  ],
  interviewQuestions: [
    iq(
      'i15-1',
      'Spatial indexing',
      'Compare geohash, quadtree and S2/H3 for a driver index. How do you partition for 5M drivers?',
      'Think about neighbour queries, uniformity and resharding.',
      'Geohash is simple but has edge discontinuities and non-uniform cells; quadtrees adapt to density but are awkward to shard and update at 1M writes/s. S2/H3 give hierarchical cells with cheap neighbour enumeration. Shard by a coarse parent cell (co-locating neighbours), index drivers at a fine level in memory, query k-rings, and split hot parents dynamically.',
      'Candidate picks a SQL table with lat/lng indexes.',
      'What is the write rate on that index, and how long does it take to rebuild?',
      'Recognises write amplification and moves to in-memory sharded structures with last-write-wins.'
    ),
    iq(
      'i15-2',
      'Optimistic dispatch',
      'Two matchers offer the same driver to two riders. How do you prevent it without a global lock?',
      "Reserve the driver, don't lock the world.",
      'Use a per-driver atomic reservation (SET NX with TTL or LWT/CAS on driver state). The matcher that wins holds the driver for the offer window; losers pick the next candidate. Accept is a CAS from OFFERED to ASSIGNED with the offer id; timeouts auto-release. The design is optimistic: contention is low because candidates are many, and retries are cheap.',
      'Candidate suggests a distributed lock on the whole city.',
      'What does that do to throughput and tail latency?',
      'Prefers fine-grained per-driver reservations with TTL over coarse locks.'
    ),
    iq(
      'i15-3',
      'Reconnect storms',
      'A region blips for 30 seconds; 5M sockets reconnect. How do you design the system so it recovers in a minute?',
      'Spread the herd in time and cap the work per connection.',
      'Client side: exponential backoff with full jitter and jitter on the first attempt. Server side: connection admission control, retry-after hints, cheap resume tokens to skip heavy auth, TLS session tickets, and prioritised queues (active trips first). Capacity planning includes a handshake budget (conn/s), and regional failover that does not funnel everyone to a single neighbour.',
      "Candidate says 'we autoscale gateways'.",
      'How long does scaling take versus the storm duration?',
      'Understands autoscaling lag and relies on shedding, jitter and pre-provisioned headroom.'
    ),
    iq(
      'i15-4',
      'GPS ingestion',
      'How would you cut GPS ingestion cost 5x without hurting match quality?',
      'Not all pings are equally valuable.',
      'Adaptive sampling (stationary drivers ping less, moving ones more), client batching, delta encoding, and coalescing to latest-per-driver before indexing. Partition by cell for locality, tolerate loss (newest wins) and avoid persisting raw pings on the hot path; sample into cold storage for analytics.',
      'Candidate wants exactly-once delivery for pings.',
      'Why does a lost ping matter if another arrives 4 seconds later?',
      'Accepts lossy ingestion and focuses on freshness SLOs instead.'
    ),
  ],
};

// ───────────────────────── #16 WhatsApp / Slack — Persistent WS & Ordering ─────────────────────────
export const DESIGN_16 = {
  id: 'sd-16-persistent-ws-ordering',
  number: 16,
  title: 'WhatsApp / Slack — Persistent WS & Ordering',
  shortTitle: 'WS · Seq · Outbox',
  subtitle:
    'Stateful WebSocket gateways, per-conversation sequence numbers, outbox/inbox delivery, offline push fan-out and E2EE key rotation.',
  category: 'Messaging & Realtime',
  difficulty: 'Staff',
  sloP99Ms: 250,
  availability: '99.99%',
  visualizerKey: 'sshDag',
  nodes: [
    node('sender', 'Sender App', 'client', 0, 120, 30, 20000000, {
      note: 'Sends a message with a client-generated id; shows pending, sent, delivered and read ticks.',
      v: ['sshDag'],
    }),
    node('recipient', 'Recipient App', 'client', 0, 340, 30, 20000000, {
      note: 'Holds a WebSocket to a gateway; falls back to push when offline and syncs by sequence range.',
      v: ['sshDag'],
    }),
    node('edge', 'TLS Edge / L4 LB', 'edge', 236, 120, 4, 2000000, {
      note: 'Terminates TLS, enforces cert pinning policies and balances sockets to gateways.',
      c: ['openssl', 'ss'],
      e: ['err-net-ssl-certificate-problem', 'err-net-reset-by-peer'],
      v: ['sshDag'],
    }),
    node('keys', 'E2EE Key Service', 'service', 236, 340, 10, 30000, {
      share: 0.01,
      note: 'Stores public identity and one-time prekeys only; the server never holds private keys.',
      c: ['ssh-keygen', 'openssl'],
      e: ['err-net-ssl-certificate-problem'],
      v: ['sshDag'],
    }),
    node('gw', 'WS Gateway (sender side)', 'gateway', 472, 120, 6, 400000, {
      note: 'Stateful: owns the socket, per-connection send buffer, heartbeats and backpressure.',
      c: ['ss', 'nc', 'journalctl'],
      e: ['err-net-reset-by-peer', 'err-ssh-broken-pipe'],
      w: ['watch-live-logs'],
      v: ['sshDag'],
    }),
    node('gwr', 'WS Gateway (recipient side)', 'gateway', 472, 340, 6, 400000, {
      note: "Pushes the message over the recipient's socket and returns a delivery ack.",
      c: ['ss', 'nc'],
      e: ['err-net-reset-by-peer', 'err-ssh-broken-pipe'],
      w: ['watch-live-logs'],
      v: ['sshDag'],
    }),
    node('seq', 'Sequencer (per conversation)', 'service', 708, 120, 8, 200000, {
      note: 'Single writer per conversation partition assigns seq = last_seq + 1 under a partition lease.',
      c: ['journalctl'],
      e: ['err-ssh-broken-pipe'],
      w: ['watch-live-logs'],
      v: ['sshDag'],
    }),
    node('router', 'Presence & Router', 'service', 708, 340, 5, 300000, {
      note: 'Maps user -> gateway(s) per device. Decides push vs socket delivery.',
      c: ['nc', 'ss'],
      e: ['err-net-reset-by-peer'],
      v: ['sshDag'],
    }),
    node('store', 'Message Store (outbox / inbox)', 'db', 944, 230, 9, 120000, {
      note: "Append-only log keyed by (conversation, seq). Outbox rows drive delivery; inbox is the recipient's cursor.",
      c: ['journalctl'],
      w: ['watch-live-logs'],
      v: ['sshDag'],
    }),
    node('push', 'Offline Push (APNs / FCM)', 'external', 944, 440, 60, 100000, {
      share: 0.3,
      note: 'Wake-up only; payloads carry no plaintext. Batched and rate limited per provider.',
      c: ['openssl', 'nc'],
      e: ['err-net-ssl-certificate-problem'],
      v: ['sshDag'],
    }),
  ],
  edges: [
    edge('sender', 'edge', 'WSS', 10, 'shed', true),
    edge('edge', 'gw', 'TCP', 1, 'shed', true),
    edge('gw', 'seq', 'gRPC', 1, 'block', true),
    edge('seq', 'store', 'append', 1.5, 'block', true),
    edge('store', 'router', 'outbox', 1, 'retry', true),
    edge('router', 'gwr', 'gRPC', 1, 'retry', true),
    edge('gwr', 'recipient', 'WSS', 10, 'drop', true),
    edge('router', 'push', 'push', 8, 'queue'),
    edge('sender', 'keys', 'prekey fetch', 20),
    edge('recipient', 'keys', 'prekey upload', 20),
  ],
  buildSteps: steps([
    [
      'Requirements and connection math',
      'Count sockets, messages and storage to size stateful gateways.',
      [
        '500M concurrently connected devices and 60B messages/day (700k msgs/s, 2M at peak).',
        'At-least-once delivery with idempotent client dedupe; strict per-conversation order, no global order.',
        'Send-to-ack p99 250ms, end-to-end to a connected recipient p99 400ms.',
      ],
      'Sockets: 500M / 400k per gateway = 1,250 gateways; with N+20% = 1,500. Memory 400k x 20KB = 8GB. Messages: 2M/s x 1KB = 2GB/s inbound at peak.',
      'ss',
      'ss -s    # total established sockets and memory per host',
    ],
    [
      'Core topology: gateways, sequencer, outbox/inbox',
      'Separate connection handling from ordering and storage.',
      [
        'Gateways hold sockets only. They forward to the sequencer, which assigns a per-conversation seq.',
        'The write goes to an append-only store; an outbox table triggers delivery to each recipient device.',
        'Recipients keep an inbox cursor (last_seq per conversation) and request ranges after reconnect.',
      ],
      "seq assignment: seq = last_seq + 1 inside the conversation's partition. One partition leader gives gapless, monotonic numbers.",
      'nc',
      'nc -vz gw-7.chat.internal 443    # quick TCP reachability probe from a bastion',
    ],
    [
      'Scaling and partitioning',
      'Shard by conversation for ordering and by user for connections.',
      [
        'Sequencer/store partition key = conversation_id, so all messages for a chat are ordered by one leader.',
        'Router partition key = user_id; each device registers its gateway with a TTL heartbeat.',
        'Large groups use fan-out-on-read for members offline and fan-out-on-write for online ones.',
      ],
      'Group of 1,000: 1 append + up to 1,000 outbox deliveries. Cap synchronous fan-out at 256 per batch and spill to a queue.',
      'journalctl',
      "journalctl -u chat-gateway --since '10 min ago' | grep -E 'seq gap|half-open|rebalance'",
    ],
    [
      'Failure modes and blast radius',
      'Half-open sockets, sequence gaps and certificate chain problems.',
      [
        'Half-open TCP: NAT silently drops idle flows. Use app-level ping/pong and TCP keepalive shorter than the NAT timeout.',
        'Sequence gap: client sees seq 41 then 43. It must fetch the range and not display until gapless.',
        'Cert chain break at the edge makes every handshake fail; keep the previous chain deployable.',
      ],
      'Heartbeat 25s with 2 missed = 50s detection; NAT idle timeouts are often 60-300s.',
      'openssl',
      "openssl s_client -connect edge.chat.example:443 -servername edge.chat.example </dev/null | grep -E 'Verify return|verify error'",
    ],
    [
      'E2EE key rotation and runbook',
      'Rotate keys without breaking sessions and debug from the terminal.',
      [
        'Clients use X3DH + Double Ratchet; the server stores only public prekeys and rotates signed prekeys weekly.',
        'New device registration notifies existing devices (safety number change) before accepting messages.',
        'Runbook: journalctl for gateway state, nc/ss for reachability, openssl for chain.',
      ],
      'One-time prekeys: 100 per device, replenish below 20. Key service QPS ~ 5k/s at peak.',
      'ssh-keygen',
      "ssh-keygen -t ed25519 -C 'signed-prekey-rotation-test' -f /tmp/spk -N ''",
    ],
  ]),
  failurePresets: [
    preset(
      'gateway-half-open',
      'Gateway half-open',
      ['gwr'],
      'A NAT silently drops idle flows; the gateway believes recipients are online and messages sit unacked.',
      'ss',
      'err-net-reset-by-peer',
      'List sockets with timers (ss -o), shorten heartbeats below NAT timeout, drop dead sockets and re-route via push.'
    ),
    preset(
      'sequence-gap',
      'Sequence gap',
      ['seq'],
      'A sequencer failover loses in-flight assignments; clients see seq jumps and stop rendering.',
      'journalctl',
      'err-ssh-broken-pipe',
      'Check the sequencer lease changes in logs, replay the log tail, and make clients fetch missing ranges.'
    ),
    preset(
      'cert-chain-break',
      'Cert chain break',
      ['edge'],
      'An intermediate certificate is missing on the edge; mobile clients fail verification while some browsers recover via AIA.',
      'openssl',
      'err-net-ssl-certificate-problem',
      'Inspect the chain with openssl s_client -showcerts and redeploy the full chain bundle.'
    ),
  ],
  quiz: [
    mcq(
      'q16-1',
      'How do you guarantee per-conversation message order across many gateway nodes?',
      [
        "Sort by the client's timestamp",
        'Assign a monotonically increasing sequence per conversation at a single writer (partition leader) and let clients detect gaps',
        'Send every message through one global queue',
        'Trust the order in which messages reach the gateway',
      ],
      1,
      'Clocks and gateway arrival order are unreliable. A single-writer sequence per conversation gives a total order where it is needed, and clients can verify contiguity.',
      'journalctl'
    ),
    multi(
      'q16-2',
      'How can a server detect half-open WebSocket connections? Select all that apply.',
      [
        'Application-level ping/pong with a timeout',
        'TCP keepalive tuned below the NAT idle timeout',
        'Wait for a FIN from the client',
        'Inspecting socket timers with ss -o',
      ],
      [0, 1, 3],
      'A half-open peer never sends FIN or RST. Heartbeats and keepalive detect it; ss -o shows keepalive timers for debugging.',
      'ss'
    ),
    predict(
      'q16-3',
      'A mobile client calls the edge, which is missing its intermediate certificate. Which error is most likely?',
      "$ openssl s_client -connect edge.chat.example:443 </dev/null 2>&1 | grep -E 'verify'\nverify error:num=20:unable to get local issuer certificate\nVerify return code: 21 (unable to verify the first certificate)",
      [
        'SSL certificate problem: unable to get local issuer certificate',
        'Connection reset by peer',
        'Broken pipe',
        'no route to host',
      ],
      0,
      "Missing intermediates cause client-side chain building to fail with 'unable to get local issuer certificate'.",
      'openssl'
    ),
    fix(
      'q16-4',
      'Users report messages arriving out of order after reconnecting. Pick the fix.',
      'messages.sort((a, b) => a.sentAt - b.sentAt)  // sentAt = device clock',
      [
        'Order by (conversation_id, seq) and request the missing seq range when a gap is detected',
        'Sync the device clocks with NTP every hour',
        'Add 500ms of random delay before display',
        'Order by server receive time on the gateway',
      ],
      0,
      "Device clocks drift and gateways race. Sequence numbers from the conversation's single writer are the source of truth.",
      'journalctl'
    ),
  ],
  interviewQuestions: [
    iq(
      'i16-1',
      'Stateful gateways',
      'How do you deploy a new gateway version when each node holds 400k live sockets?',
      'Draining at that scale is a protocol problem.',
      'Roll in small waves, mark nodes DRAINING in the router so new sockets avoid them, and migrate sockets gradually by sending a reconnect hint with jitter and a resume token. Keep a connection-rate budget on receiving nodes, and cap max connection age so churn is continuous rather than a cliff. Use canaries and automatic rollback on reconnect failure rates.',
      'Candidate suggests restarting all gateways at off-peak.',
      'There is no off-peak for a global chat service. What now?',
      'Embraces continuous, rate-limited migration with resume tokens.'
    ),
    iq(
      'i16-2',
      'Ordering',
      'Explain ordering in group chats with multi-device users. Why not use a global sequence?',
      'Which ordering guarantees do users actually perceive?',
      "Users only perceive order within a conversation, so a per-conversation sequence assigned by that partition's leader is enough, and scales linearly. A global sequence would be a hot bottleneck with no user benefit. Multi-device sync uses the same sequence as a cursor; each device stores last_seq per conversation and pulls the missing range.",
      "Candidate says 'use a vector clock'.",
      'Who resolves concurrent messages and why do users expect a single order?',
      'Understands that a total order per conversation is a product requirement, implemented with a single writer.'
    ),
    iq(
      'i16-3',
      'Delivery semantics',
      'Describe outbox/inbox delivery and how duplicates and losses are handled.',
      'At-least-once plus idempotence.',
      "The message and an outbox row are committed atomically. A relay delivers outbox rows to the recipient's gateway or push; the client acks by seq. Unacked rows are retried with backoff. The client dedupes by message id and seq, so duplicates are harmless. Offline devices sync from their cursor on reconnect.",
      'Candidate promises exactly-once delivery.',
      'What happens if the ack is lost?',
      'Explains retries leading to duplicates, handled by idempotent receivers.'
    ),
    iq(
      'i16-4',
      'E2EE key rotation',
      'How do you rotate keys in an end-to-end encrypted messenger without the server reading messages?',
      'The server stores public material only.',
      'Use X3DH for session setup and the Double Ratchet for per-message keys, which gives forward secrecy and post-compromise security. The server stores identity keys, signed prekeys (rotated periodically) and one-time prekeys. New devices trigger safety-number changes and clients re-encrypt to all devices. Backups and multi-device need separate key hierarchy design.',
      'Candidate proposes server-side re-encryption.',
      "Doesn't that give the server plaintext access?",
      'Keeps private keys on devices and treats the server as an untrusted relay.'
    ),
  ],
};

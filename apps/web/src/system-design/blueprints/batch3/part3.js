import { node, edge, step, preset, quizQ, ask } from './helpers';

/* ───────────────────────── #25 API Gateway & Zero-Trust Service Mesh ───────────────────────── */

export const DESIGN_25 = {
  id: 'sd-25',
  number: 25,
  pill: 'JWT · mTLS · Egress policy',
  title: 'API Gateway & Zero-Trust Service Mesh',
  subtitle:
    'Edge authentication, JWT verification, mTLS certificate rotation, egress allow-lists and RBAC deny auditing on a default-deny network.',
  category: 'Security & Networking',
  difficulty: 'Staff',
  sloP99Ms: 150,
  availability: '99.99%',
  baseQps: 50000,
  visualizerKey: 'networking',
  nodes: [
    node('client', 'Clients', 'client', 0, 170, 20, 3000000, { c: ['openssl'], v: ['networking'] }),
    node('fw', 'Edge Firewall (nft/iptables)', 'edge', 230, 170, 3, 800000, {
      c: ['iptables', 'ufw', 'firewall-cmd'],
      w: ['open-and-verify-a-firewall-port'],
      v: ['networking'],
    }),
    node('gw', 'API Gateway (JWT verify)', 'gateway', 460, 170, 8, 200000, {
      c: ['openssl', 'curl'],
      e: ['err-kubectl-unauthorized'],
      v: ['networking'],
    }),
    node('idp', 'IdP / JWKS Endpoint', 'external', 460, 40, 30, 20000, {
      c: ['openssl'],
      v: ['networking'],
    }),
    node('authz', 'Policy Engine (RBAC / OPA)', 'service', 690, 170, 4, 150000, {
      c: ['kubectl-auth'],
      e: ['err-kubectl-forbidden-rbac'],
      v: ['networking'],
    }),
    node('audit', 'RBAC Deny Audit Log', 'observability', 690, 310, 5, 60000, {
      c: ['kubectl-auth'],
      e: ['err-kubectl-forbidden-rbac'],
      v: ['networking'],
    }),
    node('sidecar', 'Sidecar Proxy (mTLS)', 'gateway', 920, 170, 3, 160000, {
      c: ['openssl'],
      e: ['err-kubectl-x509-unknown-authority'],
      v: ['networking'],
    }),
    node('ca', 'Mesh CA / Cert Rotator', 'control', 920, 310, 10, 5000, {
      c: ['openssl'],
      e: ['err-kubectl-x509-unknown-authority'],
      v: ['networking'],
    }),
    node('svc', 'Upstream Service', 'service', 1150, 170, 40, 90000, {
      c: ['kubectl-auth'],
      v: ['kubectl'],
    }),
    node('egress', 'Egress Gateway (allow-list)', 'gateway', 1380, 170, 12, 100000, {
      c: ['iptables', 'ufw', 'firewall-cmd'],
      e: ['err-net-connection-refused'],
      w: ['open-and-verify-a-firewall-port'],
      v: ['networking'],
    }),
  ],
  edges: [
    edge('client', 'fw', 'TLS 1.3', 10, 'shed'),
    edge('fw', 'gw', 'TCP/443 (allowed)', 1, 'drop'),
    edge('gw', 'authz', 'gRPC ext_authz', 2, 'reject'),
    edge('authz', 'sidecar', 'mTLS (SPIFFE id)', 1, 'reject'),
    edge('sidecar', 'svc', 'localhost / mTLS', 1, 'queue'),
    edge('svc', 'egress', 'HTTP CONNECT', 5, 'breaker'),
    edge('gw', 'idp', 'HTTPS JWKS refresh', 15, 'retry', false),
    edge('authz', 'audit', 'async decision log', 3, 'drop', false),
    edge('ca', 'sidecar', 'SDS cert push', 3, 'retry', false),
  ],
  buildSteps: [
    step(
      0,
      'Zero trust is a latency and failure-domain trade: every hop authenticates, so the crypto budget must be explicit.',
      [
        '50k QPS at the gateway; JWT verify (cached JWKS) ≈ 0.1 ms CPU, mTLS handshake amortized by connection reuse.',
        'Budget: edge 3 + gateway 8 + authz 4 + sidecar 3 + service 40 + egress 12 ≈ 70 ms; SLO p99 150 ms.',
        'Cert TTL 24 h with rotation at 50% lifetime; JWT TTL 10 min; both must outlast clock skew of ±30 s.',
        'Default-deny: no flow is allowed that is not written as policy.',
      ],
      ['client', 'gw', 'ca'],
      ['openssl']
    ),
    step(
      1,
      'Layered identity: firewall → edge JWT → policy decision → mTLS workload identity → egress allow-list.',
      [
        'Firewall only exposes 443; verify port rules with the open-and-verify-a-firewall-port task.',
        'Gateway validates signature, audience, expiry and caches JWKS; failures return 401.',
        'Policy engine decides with claims + route + verb; denials return 403 and are logged.',
        'Sidecar enforces mTLS with SPIFFE-style identities; egress gateway is the only door out.',
      ],
      ['fw', 'gw', 'authz', 'sidecar', 'egress'],
      ['iptables', 'ufw', 'firewall-cmd', 'kubectl-auth']
    ),
    step(
      2,
      'Scale identity infrastructure horizontally; keep decisions local and keys cached.',
      [
        'Gateways stateless; JWKS cached with stale-while-revalidate so an IdP blip does not outage the edge.',
        'Policy bundles pushed to local engines; decisions never call a central DB on the hot path.',
        'CA issues leaf certs in batches via SDS, with jittered rotation to avoid a thundering herd.',
        'Egress gateways sharded per team/namespace with separate allow-lists.',
      ],
      ['gw', 'authz', 'ca', 'egress'],
      ['openssl']
    ),
    step(
      3,
      'Blast radius is trust: a bad CA, bad policy or bad firewall rule is a global outage.',
      [
        'Expired or unknown CA means all mTLS calls fail with x509: unknown authority; keep an overlapping CA bundle during rotation.',
        'RBAC policy push can lock out admins; keep a break-glass role outside the policy path and stage policy in audit mode first.',
        'Egress allow-list drift silently drops traffic; log denies with the rule that matched.',
        'Roll policy changes with canary + automatic rollback on deny-rate spike.',
      ],
      ['ca', 'authz', 'egress'],
      ['kubectl-auth', 'openssl']
    ),
    step(
      4,
      'Runbook: prove each layer independently from a shell.',
      [
        'openssl s_client -connect host:443 -showcerts, then openssl x509 -noout -dates -issuer to inspect expiry/chain.',
        'kubectl auth can-i <verb> <resource> --as <subject> tests RBAC without breaking anything.',
        'iptables -S / ufw status / firewall-cmd --list-all to verify a port rule and order.',
        'Correlate deny log entries with the policy revision that introduced them.',
      ],
      ['fw', 'authz', 'sidecar'],
      ['openssl', 'iptables', 'ufw', 'firewall-cmd', 'kubectl-auth']
    ),
  ],
  failurePresets: [
    preset(
      'expired-mtls-ca',
      'Expired mTLS CA',
      ['ca', 'sidecar'],
      'Mesh root CA expired: sidecars reject peer certs with “x509: certificate signed by unknown authority” and east-west calls return 503.',
      'openssl',
      'err-kubectl-x509-unknown-authority'
    ),
    preset(
      'rbac-lockout',
      'RBAC lock-out',
      ['authz', 'audit'],
      'A policy push denies the platform-admin group; kubectl returns Forbidden and the audit log floods with deny events.',
      'kubectl-auth',
      'err-kubectl-forbidden-rbac'
    ),
    preset(
      'egress-drop',
      'Egress drop',
      ['egress', 'fw'],
      'The allow-list lacks a new SaaS CIDR; outbound calls are dropped and applications report connection refused or timeouts.',
      'iptables',
      'err-net-connection-refused'
    ),
  ],
  quiz: [
    quizQ(
      'q25-1',
      'mcq',
      'Which command shows a certificate’s validity window and issuer?',
      [
        'openssl x509 -in cert.pem -noout -dates -issuer -subject',
        'iptables -L -n',
        'ufw status verbose',
        'kubectl auth can-i get pods',
      ],
      0,
      'openssl x509 -noout -dates -issuer prints notBefore/notAfter and the issuing CA, the first things to check for an x509 unknown-authority or expiry incident.',
      'openssl'
    ),
    quizQ(
      'q25-2',
      'multi',
      'Which checks prove a TCP port is really reachable through a host firewall? (select all)',
      [
        'firewall-cmd --list-ports (or ufw status) lists the port',
        'iptables -S shows no earlier DROP/REJECT rule matching that traffic',
        'A real connection test from a second host succeeds',
        'Rebooting the server',
      ],
      [0, 1, 2],
      'Rule presence, rule order and an end-to-end connection are all needed. A reboot proves nothing and may drop non-persistent rules.',
      'firewall-cmd'
    ),
    quizQ(
      'q25-3',
      'predict',
      'What does the deployer service account get when it runs kubectl delete pod x -n prod?',
      [
        'Error from server (Forbidden): pods "x" is forbidden: User cannot delete resource "pods"',
        'error: You must be logged in to the server (Unauthorized)',
        'pod "x" deleted',
        'x509: certificate signed by unknown authority',
      ],
      0,
      'The identity is valid (authenticated) but not authorized, so the API returns 403 Forbidden, not 401 Unauthorized. kubectl auth can-i predicts this safely.',
      'kubectl-auth',
      '$ kubectl auth can-i delete pods -n prod --as=system:serviceaccount:ci:deployer\nno'
    ),
    quizQ(
      'q25-4',
      'fix',
      'Port 8443 is still blocked after this rule was added. Pick the fix.',
      [
        'Insert the ACCEPT before the catch-all DROP (iptables -I INPUT 1 …) and confirm with iptables -S',
        'Reboot and hope the rule reorders itself',
        'Add a second DROP rule for 8443',
        'Change the protocol to udp',
      ],
      0,
      'iptables evaluates rules top to bottom; an appended ACCEPT after a catch-all DROP is never reached.',
      'iptables',
      '-A INPUT -j DROP\n-A INPUT -p tcp --dport 8443 -j ACCEPT'
    ),
  ],
  interviewQuestions: [
    ask(
      'i25-1',
      'Edge auth vs mesh authz',
      'Where should authentication and authorization happen in a zero-trust architecture?',
      'Separate “who are you” from “what may you do” and from “who is this workload”.',
      'Authenticate end users at the gateway (JWT signature, audience, expiry), authorize at a policy engine with claims + route + verb, and authenticate workloads with mTLS identities in the mesh. Never trust network location. Propagate a minimal verified identity to upstreams so services can enforce object-level authorization themselves.',
      'What if the policy engine is down? Fail closed for writes and sensitive routes, and use a short-lived cached decision only for low-risk reads.'
    ),
    ask(
      'i25-2',
      'Cert rotation',
      'How do you rotate the mesh root CA with zero downtime?',
      'Trust bundles must overlap before issuers switch.',
      'Publish a combined trust bundle (old + new CA) to all workloads first and wait until adoption is confirmed, then start issuing leaf certs from the new CA, then remove the old CA after leaf TTL has elapsed. Monitor handshake failures per CA fingerprint, and alert on days-to-expiry well before the deadline.',
      'What if some workloads never reload the bundle? Use SDS push with a version ack, and block the next phase until ack coverage is 100%.'
    ),
    ask(
      'i25-3',
      'RBAC deny auditing',
      'How do you ship a stricter RBAC policy without a lock-out?',
      'Audit mode, break-glass and incremental rollout.',
      'Run the new policy in audit/shadow mode and diff decisions from real traffic with kubectl auth can-i style checks, fix the unexpected denies, then enforce gradually by namespace. Keep a break-glass role with separate credentials and MFA that does not depend on the policy path, and auto-rollback on a deny-rate spike.',
      'How do you prove compliance later? Immutable audit log with policy revision, subject, verb and decision for every deny.'
    ),
    ask(
      'i25-4',
      'Egress control',
      'How do you enforce egress policy without breaking every deployment?',
      'Inventory first, then enforce at a choke point.',
      'Route all outbound traffic through egress gateways, run in log-only mode to build an allow-list per service, then enforce with a default-deny network policy. Host firewalls (iptables/ufw/firewall-cmd) are the last layer, verified using the open-and-verify-a-firewall-port procedure.',
      'How do you handle SaaS with changing IPs? Allow by SNI/FQDN at the egress proxy rather than static CIDRs.'
    ),
  ],
};

/* ───────────────────────── #26 Multi-Region Log Aggregation & Compaction ───────────────────────── */

export const DESIGN_26 = {
  id: 'sd-26',
  number: 26,
  pill: 'Shippers · Tiers · Compaction',
  title: 'Multi-Region Log Aggregation & Compaction',
  subtitle:
    'Log shippers, durable ingest buffers, hot/warm/cold retention tiers, rotation and compression, with kernel and journal triage.',
  category: 'Observability & Storage',
  difficulty: 'Senior',
  sloP99Ms: 4000,
  availability: '99.9%',
  baseQps: 200000,
  visualizerKey: 'storageDag',
  nodes: [
    node('hosts', 'App Hosts + journald', 'client', 0, 170, 2, 5000000, {
      c: ['journalctl', 'dmesg', 'tail'],
      v: ['storageDag'],
    }),
    node('shipper', 'Log Shipper (agent)', 'worker', 210, 170, 5, 1500000, {
      c: ['tail', 'journalctl'],
      e: ['err-no-space-left-on-device'],
      v: ['storageDag'],
    }),
    node('buffer', 'Regional Ingest Buffer', 'queue', 420, 170, 800, 600000, {
      c: ['dmesg', 'gzip'],
      e: ['err-no-space-left-on-device'],
      v: ['storageDag'],
    }),
    node('ingest', 'Ingest Gateway', 'gateway', 630, 170, 40, 400000, {
      c: ['tail', 'grep'],
      v: ['storageDag'],
    }),
    node('parse', 'Parser & Enricher', 'worker', 840, 170, 60, 350000, {
      c: ['awk', 'grep'],
      v: ['storageDag'],
    }),
    node('hot', 'Hot Tier (SSD index)', 'db', 1050, 90, 1500, 300000, {
      c: ['grep', 'dmesg'],
      e: ['err-no-space-left-on-device'],
      w: ['analyze-web-server-logs'],
      v: ['storageDag'],
    }),
    node('query', 'Query / Search API', 'service', 1260, 40, 30, 40000, {
      c: ['grep', 'awk'],
      w: ['analyze-web-server-logs'],
      v: ['storageDag'],
    }),
    node('warm', 'Warm Tier (HDD, gzip)', 'storage', 1260, 200, 120, 150000, {
      c: ['gzip', 'tar'],
      v: ['storageDag'],
    }),
    node('cold', 'Cold Archive (tar.gz)', 'storage', 1470, 200, 300, 30000, {
      c: ['tar', 'gzip'],
      w: ['archive-and-rotate-logs'],
      v: ['storageDag'],
    }),
    node('rotate', 'Rotation & Compaction Job', 'worker', 1050, 330, 5000, 20000, {
      c: ['tar', 'gzip', 'journalctl'],
      e: ['err-no-space-left-on-device'],
      w: ['archive-and-rotate-logs'],
      v: ['storageDag'],
    }),
  ],
  edges: [
    edge('hosts', 'shipper', 'file tail / journal cursor', 1, 'block'),
    edge('shipper', 'buffer', 'disk-backed queue', 2, 'buffer'),
    edge('buffer', 'ingest', 'HTTP/2 batches', 80, 'block'),
    edge('ingest', 'parse', 'gRPC stream', 5, 'queue'),
    edge('parse', 'hot', 'bulk index', 25, 'queue'),
    edge('hot', 'query', 'search read', 8, 'shed', false),
    edge('hot', 'warm', 'tier move (ILM)', 150, 'buffer', false),
    edge('warm', 'cold', 'tar + gzip archive', 300, 'buffer', false),
    edge('rotate', 'hot', 'delete / shrink', 5, 'none', false),
    edge('rotate', 'warm', 'compress segments', 5, 'none', false),
  ],
  buildSteps: [
    step(
      0,
      'Logs are write-heavy, bursty and mostly never read: design for ingest durability and cheap retention.',
      [
        '200k events/s × ~600 B ≈ 120 MB/s ≈ 10 TB/day raw per region before compression.',
        'Retention: 3 days hot SSD, 30 days warm HDD (5× gzip), 1 year cold archive.',
        'Buffer sizing: 30 min of peak ≈ 216 GB per region so a downstream outage does not lose data.',
        'Freshness SLO: event → searchable p99 < 4 s.',
      ],
      ['hosts', 'buffer', 'hot'],
      ['journalctl']
    ),
    step(
      1,
      'Ship locally, buffer durably, then parse and index; queries only touch the hot tier by default.',
      [
        'Shippers tail files and journald cursors with checkpointed offsets; at-least-once with event ids.',
        'Regional buffer is a disk-backed queue absorbing downstream slowness.',
        'Parser enriches (host, service, region) and normalizes timestamps to UTC.',
        'Hot tier indexes fields; warm/cold keep compressed, partially indexed segments.',
      ],
      ['shipper', 'buffer', 'ingest', 'parse', 'hot'],
      ['tail', 'journalctl']
    ),
    step(
      2,
      'Partition by time and tenant; compact old data into larger compressed segments.',
      [
        'Index per day per tenant with shard count sized to ~30 GB per shard.',
        'Rotation job moves hot→warm by age and compacts small segments; cold uses tar + gzip in object storage.',
        'Backpressure propagates: ingest returns 429 and shippers slow down before disks fill.',
        'Cross-region: ship raw to the local region and replicate only summaries/alerts globally.',
      ],
      ['hot', 'warm', 'cold', 'rotate'],
      ['tar', 'gzip']
    ),
    step(
      3,
      'Disks fill up first. Plan for buffer exhaustion, shipper backpressure and rotation races.',
      [
        'Buffer disk full means ENOSPC on shippers and dropped events, so alert at 70%, shed debug logs at 85%.',
        'Shipper backpressure shows as tail lag growing; the producer must never block the application.',
        'Rotation race: compressing a file the shipper still reads loses lines, so rotate then ack, compress after.',
        'Kernel messages (OOM, I/O errors) explain mysterious gaps; ship dmesg alongside app logs.',
      ],
      ['buffer', 'shipper', 'rotate'],
      ['dmesg', 'journalctl', 'gzip']
    ),
    step(
      4,
      'Runbook: triage the host, then the pipeline, then the data.',
      [
        'journalctl -u shipper --since "10 min ago" -p err for agent errors; dmesg -T for kernel/I-O problems.',
        'tail -f on the ingest log plus grep -c ERROR to see rate and errors.',
        'awk over access logs for top URLs/status codes (analyze-web-server-logs).',
        'tar -czf then verify with tar -tzf before deleting originals (archive-and-rotate-logs).',
      ],
      ['hosts', 'ingest', 'rotate'],
      ['journalctl', 'dmesg', 'tail', 'grep', 'awk', 'tar', 'gzip']
    ),
  ],
  failurePresets: [
    preset(
      'buffer-disk-full',
      'Buffer disk full',
      ['buffer', 'shipper'],
      'The regional buffer volume reaches 100%: shippers fail with “No space left on device”, oldest events drop and ingest stalls.',
      'gzip',
      'err-no-space-left-on-device'
    ),
    preset(
      'shipper-backpressure',
      'Shipper backpressure',
      ['shipper', 'ingest'],
      'Ingest slows with 429s; shipper disk queues grow and tail lag reaches minutes behind real time.',
      'tail',
      'err-net-connection-refused'
    ),
    preset(
      'rotation-race',
      'Rotation race',
      ['rotate', 'hot'],
      'Rotation compresses a segment the shipper still holds open: lines are lost or duplicated and the file cannot be released.',
      'tar',
      'err-fs-device-or-resource-busy'
    ),
  ],
  quiz: [
    quizQ(
      'q26-1',
      'mcq',
      'You suspect disk I/O errors or an OOM kill on a log host. Which command reads the kernel ring buffer with readable timestamps?',
      [
        'dmesg -T --level=err,warn',
        'journalctl --vacuum-size=1G',
        'tail /var/log/lastlog',
        'awk "{print}" /etc/fstab',
      ],
      0,
      'dmesg reads the kernel ring buffer; -T converts timestamps and --level filters severity. journalctl --vacuum deletes data, which is not a diagnosis.',
      'dmesg'
    ),
    quizQ(
      'q26-2',
      'multi',
      'Which practices make log rotation safe with an active shipper? (select all)',
      [
        'copytruncate or signal the writer to reopen files',
        'Shipper checkpoints inode + offset',
        'gzip the active file in place',
        'Compress only after the shipper has acknowledged the rotated file',
      ],
      [0, 1, 3],
      'Compressing a file that is still being read or written corrupts or loses lines. Track inode/offset and compress after acknowledgement.',
      'gzip'
    ),
    quizQ(
      'q26-3',
      'predict',
      'What does this print?',
      [
        'The top 3 URLs by number of 5xx responses',
        'The top 3 client IPs by bytes',
        'All 200 responses',
        'A syntax error',
      ],
      0,
      'Field 9 is the status code, field 7 the URL in common log format. awk counts 5xx per URL and sort -rn | head ranks the top three.',
      'awk',
      "$ awk '$9 >= 500 {c[$7]++} END {for (u in c) print c[u], u}' access.log | sort -rn | head -3"
    ),
    quizQ(
      'q26-4',
      'fix',
      'The disk is at 100% and this archive job fails. Pick the fix.',
      [
        'Write the archive to the cold tier or a remote target and remove originals only after tar -tzf verifies it',
        'Run rm first, then tar',
        'Raise gzip to level 9 only',
        'Prefix with sudo',
      ],
      0,
      'Writing the archive to the same full volume cannot succeed. Archive elsewhere, verify, then delete.',
      'tar',
      '$ tar -czf /var/log/archive/app.tar.gz /var/log/app/*.log && rm /var/log/app/*.log'
    ),
  ],
  interviewQuestions: [
    ask(
      'i26-1',
      'Buffering & backpressure',
      'How do you guarantee logs are not lost when the indexing tier is down for 30 minutes?',
      'Durable buffer sizing and what happens when it fills.',
      'Shippers write to a durable, disk-backed regional buffer sized for the outage (rate × duration × headroom). Ingest returns backpressure rather than dropping, and shippers keep checkpointed offsets. When the buffer nears capacity, drop by policy (debug first, keep audit/security) and alert early; losing data should be an explicit policy, never an accident.',
      'What if the buffer disk fills anyway? Spill to a secondary volume, compress segments, and apply priority-based shedding.'
    ),
    ask(
      'i26-2',
      'Retention tiers',
      'Design hot/warm/cold tiers and explain the cost/latency trade-off.',
      'Think index cost per GB, query frequency and compression.',
      'Hot: SSD with full indexing for the recent days where 95% of queries land. Warm: HDD with compressed segments, minimal indexes, higher query latency. Cold: tar.gz in object storage, restored on demand. Tier moves are driven by age and size policies, and compaction merges small segments to cut file counts and index overhead.',
      'How do you query across tiers? A query planner restricts by time range and fans out only to tiers that overlap it.'
    ),
    ask(
      'i26-3',
      'Rotation correctness',
      'What are the failure modes of log rotation and how do you prevent them?',
      'Inodes, open file handles, and acknowledgement order.',
      'Rename-rotate leaves the writer on the old inode until it reopens; copytruncate can lose lines between copy and truncate. Shippers must follow inodes, finish reading and acknowledge before compression and deletion. Disk-full rotation jobs should write archives elsewhere and verify before removing sources.',
      'How do you audit completeness? Sequence numbers per host and a gap detector alerting on missing ranges.'
    ),
  ],
};

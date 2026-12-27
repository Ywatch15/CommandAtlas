import { node, edge, steps, preset, mcq, multi, predict, fix, iq } from '../helpers';

// ───────────────────────── #19 Google Drive — Chunked Sync & Mount Health ─────────────────────────
export const DESIGN_19 = {
  id: 'sd-19-chunked-sync-mount-health',
  number: 19,
  title: 'Google Drive — Chunked Sync & Mount Health',
  shortTitle: 'Dedup · Delta · Mounts',
  subtitle:
    'Content-addressed block deduplication, metadata DB vs object store, delta sync, conflict resolution and host block/mount health.',
  category: 'Storage & Sync',
  difficulty: 'Staff',
  sloP99Ms: 300,
  availability: '99.99%',
  visualizerKey: 'storageDag',
  nodes: [
    node('clients', 'Sync Clients', 'client', 0, 200, 40, 20000000, {
      note: 'Desktop and mobile clients watch folders, hash blocks and upload only what changed.',
      v: ['storageDag'],
    }),
    node('api', 'Sync API Gateway', 'gateway', 236, 200, 6, 300000, {
      note: 'Authenticates the device, enforces quotas and routes to metadata or block paths.',
      c: ['df', 'du'],
      v: ['storageDag'],
    }),
    node('meta', 'Metadata Service (namespace)', 'service', 472, 80, 10, 100000, {
      share: 0.6,
      note: 'File tree, versions, ACLs and block lists. Linearizable per user namespace.',
      c: ['df'],
      e: ['err-fs-device-or-resource-busy'],
      v: ['storageDag'],
    }),
    node('delta', 'Delta Sync / Conflict Resolver', 'service', 472, 320, 14, 90000, {
      share: 0.4,
      note: "Compares client manifests with server state, computes missing blocks, and creates 'conflicted copy' versions.",
      c: ['du', 'df'],
      v: ['storageDag'],
    }),
    node('mdb', 'Metadata DB (sharded SQL)', 'db', 708, 80, 8, 60000, {
      share: 0.8,
      note: 'Source of truth for file -> [block hashes]. Partitioned by user; never stores file bytes.',
      c: ['df', 'du', 'mount'],
      e: ['err-fs-device-or-resource-busy'],
      w: ['check-and-repair-a-filesystem'],
      v: ['storageDag'],
    }),
    node('dedupe', 'Chunk Index (content hash)', 'cache', 708, 320, 3, 400000, {
      share: 0.5,
      note: "sha256 -> block location + refcount. Lookup answers 'do we already have this block?' before upload.",
      c: ['du'],
      v: ['storageDag'],
    }),
    node('blob', 'Block Service', 'service', 944, 200, 15, 120000, {
      share: 0.4,
      note: 'Accepts new blocks (4MB, content-defined), verifies the hash, compresses and writes to storage hosts.',
      c: ['lsblk', 'df', 'du'],
      e: ['err-fs-read-only-file-system'],
      v: ['storageDag'],
    }),
    node('vol', 'Block Host Volumes (mounts)', 'storage', 944, 380, 4, 80000, {
      share: 0.5,
      note: 'ext4/xfs volumes mounted at /srv/blocks. A single disk error can remount read-only.',
      c: ['lsblk', 'mount', 'umount', 'fsck', 'df'],
      e: ['err-fs-read-only-file-system', 'err-fs-device-or-resource-busy'],
      w: ['check-and-repair-a-filesystem'],
      v: ['storageDag'],
    }),
    node('gc', 'Scrubber / Garbage Collector', 'worker', 708, 480, 500, 20000, {
      share: 0.01,
      note: 'Reference-count GC and background checksum scrubbing. Holds files open, which blocks umount.',
      c: ['du', 'umount', 'fsck'],
      e: ['err-fs-device-or-resource-busy'],
      w: ['check-and-repair-a-filesystem'],
      v: ['storageDag'],
    }),
    node('notify', 'Change Notifier', 'service', 236, 420, 8, 200000, {
      share: 0.2,
      note: "Pushes 'something changed' hints so other devices pull deltas without polling.",
      v: ['storageDag'],
    }),
  ],
  edges: [
    edge('clients', 'api', 'HTTPS', 12, 'shed', true),
    edge('api', 'meta', 'gRPC', 1, 'shed', true),
    edge('meta', 'mdb', 'SQL', 1.5, 'block', true),
    edge('api', 'delta', 'gRPC', 1, 'shed', true),
    edge('delta', 'dedupe', 'lookup', 1, 'retry', true),
    edge('dedupe', 'blob', 'missing blocks', 1.5, 'retry', true),
    edge('blob', 'vol', 'write(2)', 1, 'block', true),
    edge('meta', 'notify', 'change event', 3, 'queue'),
    edge('mdb', 'gc', 'refcount scan', 20, 'queue'),
    edge('gc', 'vol', 'scrub', 5, 'drop'),
  ],
  buildSteps: steps([
    [
      'Requirements and storage math',
      'Estimate raw vs deduplicated storage and metadata size.',
      [
        '1B users x 10GB average = 10EB logical. Cross-file and cross-version dedup typically saves 30-50%.',
        'Metadata is tiny compared with bytes: 100 files x 1KB x 1B users = 100TB, which fits in sharded SQL.',
        'Upload sync p99 300ms for a single-block change (metadata commit + 1 block).',
      ],
      'Logical 10EB / dedup 1.6 / replication factor 1.5 (erasure coded 6+3) = 9.4EB raw. Block size 4MB: 10EB / 4MB = 2.5T blocks, so the index needs about 2.5T x 64B = 160TB.',
      'df',
      'df -hT /srv/blocks && df -i /srv/blocks    # bytes and inodes',
    ],
    [
      'Core topology: metadata vs object store',
      'Separate namespace consistency from immutable block storage.',
      [
        'Client chunks files with content-defined boundaries, hashes each block (sha256) and sends a manifest.',
        'Chunk index returns the blocks the server lacks; only those are uploaded.',
        'Commit order: blocks durable first, then metadata transaction. A crash leaves orphan blocks, never dangling pointers.',
      ],
      'Edit one paragraph of a 100MB doc: 25 blocks of 4MB, 1 changed (4MB) -> 96% bandwidth saved vs a full upload.',
      'du',
      'du -xh --max-depth=1 /srv/blocks | sort -h | tail',
    ],
    [
      'Scaling: sharding blocks and namespaces',
      'Partition metadata by user, blocks by hash.',
      [
        'Metadata DB sharded by user/team id so most transactions are single-shard.',
        'Blocks placed by hash prefix across storage hosts; each block stored as erasure-coded fragments across racks.',
        'Hot shared files are cached at the block service layer; small files can be packed into larger objects.',
      ],
      'Block placement: hash[0:2] -> 256 buckets -> consistent-hash ring of 2,000 hosts. Each host holds ~1.2PB across 10 mounts.',
      'lsblk',
      'lsblk -o NAME,SIZE,TYPE,MOUNTPOINT,FSTYPE,MODEL',
    ],
    [
      'Failure modes and blast radius',
      'Read-only remounts, busy unmounts and metadata lock waits.',
      [
        'A disk error makes ext4 remount read-only (errors=remount-ro): writes fail with EROFS while reads continue.',
        "Maintenance umount fails with 'target is busy' because the scrubber or a block reader holds files open.",
        'Metadata lock waits happen when long transactions pile up on a hot namespace shard.',
      ],
      'Blast radius of one volume with 1.2PB/10 = 120TB: re-replication at 2GB/s takes 17 hours; keep fragments repairable from other racks.',
      'mount',
      "mount | grep -E ' ro[ ,]' ; dmesg | tail -20    # find volumes remounted read-only",
    ],
    [
      'CLI observability and runbook',
      'Fix a sick mount safely.',
      [
        'Drain writes to the host, stop the scrubber, unmount, run fsck, then remount.',
        'Never run fsck on a mounted read-write filesystem.',
        'Verify with df/lsblk and re-enable placement.',
      ],
      'Runbook SLI: remount-ro events = 0, repair time < 4h, orphan blocks < 0.1%.',
      'fsck',
      'umount /srv/blocks/d3 && fsck -f -y /dev/nvme3n1p1 && mount /srv/blocks/d3',
    ],
  ]),
  failurePresets: [
    preset(
      'mount-remount-ro',
      'Mount remount-ro',
      ['vol'],
      'A failing disk throws I/O errors and the kernel remounts the volume read-only; block writes fail with EROFS.',
      'mount',
      'err-fs-read-only-file-system',
      'Confirm with mount/dmesg, drain the host from placement, stop writers, umount, fsck, then remount and re-enable.'
    ),
    preset(
      'busy-umount',
      'Busy umount lock',
      ['gc'],
      'Maintenance umount fails because the scrubber keeps files open; the repair window slips and the disk worsens.',
      'umount',
      'err-fs-device-or-resource-busy',
      'Pause the scrubber, find open handles, retry umount (lazy unmount only as a last resort), then fsck.'
    ),
    preset(
      'metadata-lock-wait',
      'Metadata lock wait',
      ['mdb'],
      'A long-running migration holds row locks; commits on hot namespaces queue and sync clients retry.',
      'df',
      'err-fs-device-or-resource-busy',
      'Check disk and WAL space with df/du, kill the long transaction, add lock timeouts and run migrations in small batches.'
    ),
  ],
  quiz: [
    mcq(
      'q19-1',
      'Why store files as content-addressed blocks (hash -> block) with metadata pointing to hashes?',
      [
        'It lets you delete files faster than the OS',
        'Identical blocks are stored once and unchanged blocks are never re-uploaded, enabling dedup and delta sync',
        'It removes the need for a metadata database',
        'It guarantees files are never corrupted',
      ],
      1,
      'Content hashes identify blocks; if the server already has a hash, the client skips the upload. Metadata maps files and versions to ordered block lists.',
      'du'
    ),
    multi(
      'q19-2',
      "A service logs 'Read-only file system' for /srv/blocks. Which next steps are appropriate? Select all that apply.",
      [
        'Check mount options and kernel messages for I/O errors',
        'Identify the device and mountpoint with lsblk/df',
        'Run fsck -y on the filesystem while it is still mounted read-write',
        'Stop writers, unmount, run fsck, then remount',
      ],
      [0, 1, 3],
      'Repairing a mounted rw filesystem risks corruption. Diagnose, stop writers, unmount and then fsck.',
      'mount'
    ),
    predict(
      'q19-3',
      'The scrubber has a file open under /srv/blocks/d3. What does umount print?',
      '$ umount /srv/blocks/d3',
      [
        'umount: /srv/blocks/d3: target is busy.',
        'umount: /srv/blocks/d3: not mounted.',
        'umount: /srv/blocks/d3: Permission denied (publickey)',
        'Nothing; it succeeds immediately',
      ],
      0,
      'A process with an open file or cwd on the mount keeps it busy (EBUSY). Stop the process before retrying.',
      'umount'
    ),
    fix(
      'q19-4',
      'An operator runs the following on a block host and risks corrupting data. Pick the safe fix.',
      'fsck -y /dev/nvme3n1p1     # /srv/blocks/d3 is mounted rw and in use',
      [
        'Drain writers, umount /srv/blocks/d3, then run fsck -f on the unmounted device',
        'Add -f to force fsck while mounted',
        'Reboot every host in the cluster',
        'Run mount -o remount,rw repeatedly',
      ],
      0,
      'fsck must run on an unmounted (or read-only) filesystem. Draining and unmounting makes the check safe.',
      'fsck'
    ),
  ],
  interviewQuestions: [
    iq(
      'i19-1',
      'Chunking & dedup',
      'Fixed-size vs content-defined chunking: which do you choose, and what are the privacy risks of cross-user dedup?',
      'Insertions shift fixed boundaries; dedup leaks existence.',
      'Content-defined chunking (rolling hash) keeps boundaries stable under insertions, so edits change only nearby blocks, improving dedup and delta sync. Cross-user dedup can reveal whether someone else has a file; mitigate with per-tenant dedup, convergent encryption with server-side salt, or proof-of-possession before accepting a hash as upload-complete.',
      'Candidate picks fixed 4MB blocks for simplicity.',
      'What happens when a user inserts one byte at the file start?',
      'Explains boundary shift and chooses CDC or justifies fixed for large media only.'
    ),
    iq(
      'i19-2',
      'Metadata vs object store',
      'What is the commit order between block upload and metadata update, and why?',
      'Prefer orphans over dangling pointers.',
      'Upload blocks first and make them durable, then commit metadata referencing them in a transaction. A crash after block upload leaves harmless orphans reclaimed by GC; the reverse leaves metadata pointing at missing blocks, which is data loss. GC uses refcounts and a grace period to avoid deleting in-flight blocks.',
      "Candidate commits metadata first to be 'fast'.",
      'What does the user see if the block upload then fails?',
      'Sees broken files as unacceptable and reorders the commit.'
    ),
    iq(
      'i19-3',
      'Conflict resolution',
      'Two devices edit the same file offline. How do you resolve it?',
      'Versions, not timestamps.',
      "Each version records its parent version id. On sync, if a device's base is not the server head, the server creates a conflicted copy (or merges for supported types) rather than overwriting. Last-writer-wins by timestamp is unsafe because of clock skew. Surface conflicts clearly and keep both versions for recovery.",
      'Candidate proposes last-write-wins.',
      "What if one device's clock is off by a day?",
      'Moves to version lineage and preserves both writes.'
    ),
    iq(
      'i19-4',
      'Host mount health',
      'A storage host remounts a volume read-only. Walk through detection, containment and repair.',
      'Detect, drain, unmount, check, restore, verify.',
      'Alert on remount-ro and I/O errors from kernel logs, immediately mark the volume unavailable for writes, and let reads continue if healthy. Re-replicate or rebuild fragments elsewhere. Then stop writers/scrubbers, unmount, run fsck, replace the disk if SMART/health shows errors, remount and re-enable placement after a scrub.',
      'Candidate runs fsck on the mounted filesystem.',
      'Why is that dangerous?',
      'Knows fsck needs exclusive access and prioritises durability through re-replication.'
    ),
  ],
};

// ───────────────────────── #20 Payments Core — Idempotent Ledger & Cron ─────────────────────────
export const DESIGN_20 = {
  id: 'sd-20-idempotent-ledger-cron',
  number: 20,
  title: 'Payments Core — Idempotent Ledger & Cron',
  shortTitle: 'Ledger · Outbox · Recon',
  subtitle:
    'Double-entry append-only ledger, idempotency keys, transactional outbox, webhook retries with backoff and nightly reconciliation jobs.',
  category: 'Payments & Finance',
  difficulty: 'Staff',
  sloP99Ms: 400,
  availability: '99.99%',
  visualizerKey: 'unix',
  nodes: [
    node('merchant', 'Merchant Backend', 'client', 0, 200, 30, 5000000, {
      note: 'Creates charges with an Idempotency-Key header and retries on timeouts.',
      c: ['curl'],
      v: ['unix'],
    }),
    node('api', 'Payments API', 'gateway', 236, 200, 10, 80000, {
      note: 'Authenticates, validates, canonicalises the request and enforces per-merchant rate limits.',
      c: ['curl', 'openssl'],
      e: ['err-net-connection-timed-out'],
      v: ['unix'],
    }),
    node('idem', 'Idempotency Store', 'cache', 472, 60, 3, 200000, {
      note: '(merchant, key) -> {request_hash, status, response}. IN_PROGRESS locks concurrent duplicates.',
      c: ['curl'],
      e: ['err-net-connection-timed-out'],
      v: ['unix'],
    }),
    node('ledger', 'Ledger Service (double-entry)', 'service', 472, 220, 20, 40000, {
      share: 0.9,
      note: 'Posts balanced journal entries: sum(debits) = sum(credits). Never updates; corrections are reversing entries.',
      c: ['strace', 'journalctl'],
      e: ['err-permission-denied'],
      v: ['unix'],
    }),
    node('psp', 'Upstream PSP / Bank', 'external', 708, 60, 90, 25000, {
      share: 0.6,
      note: 'Authorises and captures funds. Timeouts leave the outcome unknown until reconciled.',
      c: ['openssl', 'curl'],
      e: ['err-net-ssl-certificate-problem', 'err-net-connection-timed-out'],
      v: ['unix'],
    }),
    node('ldb', 'Ledger DB (append-only)', 'db', 708, 220, 12, 30000, {
      share: 1,
      note: 'Partitioned by account id; INSERT-only with a unique key on (journal_id, line_no).',
      c: ['journalctl', 'strace'],
      e: ['err-permission-denied'],
      v: ['unix'],
    }),
    node('outbox', 'Transactional Outbox', 'queue', 708, 370, 3, 100000, {
      share: 1,
      note: 'Event rows written in the same transaction as the ledger entry; relays read and mark them sent.',
      c: ['journalctl'],
      v: ['unix'],
    }),
    node('relay', 'Webhook Dispatcher (backoff)', 'worker', 944, 370, 30, 40000, {
      share: 0.8,
      note: 'Signs payloads (HMAC + timestamp) and retries with exponential backoff and jitter up to 3 days, then a dead-letter queue.',
      c: ['curl', 'openssl', 'journalctl'],
      e: ['err-net-connection-timed-out', 'err-net-ssl-certificate-problem'],
      v: ['unix'],
    }),
    node('mwh', 'Merchant Webhook Endpoint', 'external', 1180, 370, 80, 30000, {
      share: 0.8,
      note: 'Merchant receiver. Must be idempotent on event id and respond 2xx quickly.',
      c: ['curl', 'openssl'],
      e: ['err-net-ssl-certificate-problem', 'err-net-connection-timed-out'],
      v: ['unix'],
    }),
    node('cron', 'Cron Scheduler (flock)', 'control', 944, 60, 2, 10000, {
      share: 0.001,
      note: 'crontab entries wrapped in flock -n so a slow run can never overlap the next one.',
      c: ['crontab', 'journalctl', 'strace'],
      e: ['err-permission-denied'],
      w: ['schedule-a-recurring-backup'],
      v: ['unix'],
    }),
    node('recon', 'Nightly Reconciliation Job', 'worker', 944, 220, 1200, 20000, {
      share: 0.01,
      note: 'Compares ledger totals with PSP settlement files per currency and merchant; opens a break ticket on mismatch.',
      c: ['crontab', 'strace', 'journalctl', 'curl'],
      e: ['err-permission-denied', 'err-net-connection-timed-out'],
      w: ['schedule-a-recurring-backup'],
      v: ['unix'],
    }),
  ],
  edges: [
    edge('merchant', 'api', 'HTTPS', 6, 'shed', true),
    edge('api', 'idem', 'RESP', 0.8, 'block', true),
    edge('idem', 'ledger', 'gRPC', 1, 'block', true),
    edge('ledger', 'ldb', 'SQL (txn)', 1.5, 'block', true),
    edge('ledger', 'psp', 'HTTPS', 25, 'retry', true),
    edge('ldb', 'outbox', 'same txn', 0.5, 'queue'),
    edge('outbox', 'relay', 'poll / CDC', 5, 'queue'),
    edge('relay', 'mwh', 'HTTPS webhook', 40, 'retry'),
    edge('ldb', 'recon', 'batch read', 30, 'queue'),
    edge('cron', 'recon', 'crontab 02:00', 1),
  ],
  buildSteps: steps([
    [
      'Requirements and ledger math',
      'Turn money movement into invariants and volumes.',
      [
        '10k payments/s peak with exactly-once effect even though the network is at-least-once.',
        'Every movement is a balanced journal: at least 2 entries, debits equal credits, in one currency.',
        'Authorization p99 400ms, with the PSP consuming up to 200ms of that.',
      ],
      '10k payments/s x 4 entries = 40k INSERT/s. Retained for 7 years: 40k x 86,400 x 365 x 7 x 200B = ~1.7PB raw; partition by month and archive cold partitions.',
      'curl',
      "curl -sS -X POST https://api.pay.example/v1/charges -H 'Idempotency-Key: 7c1f-...' -d amount=4200 -d currency=inr -w '\\n%{http_code} %{time_total}s\\n'",
    ],
    [
      'Core topology: idempotency, ledger, outbox',
      'Make retries safe and side effects atomic.',
      [
        'Idempotency store maps (merchant, key) to the request hash and outcome; same key + same hash returns the stored response, different hash returns 422.',
        'Ledger posts balanced entries in one DB transaction that also inserts the outbox event.',
        'A relay publishes outbox rows after commit, so events exist if and only if the ledger entry does.',
      ],
      'Balance of an account = SUM(credits) - SUM(debits), materialised via periodic snapshots to avoid scanning years of rows.',
      'journalctl',
      "journalctl -u ledger-service --since '15 min ago' -o cat | grep -E 'idempotency|journal_id'",
    ],
    [
      'Scaling: partitioning and hot accounts',
      'Avoid one platform account becoming the bottleneck.',
      [
        'Partition ledger by account id and time; platform fee accounts are sharded into N sub-accounts and rolled up.',
        'Idempotency keys are sharded by merchant; TTL 24-72 hours.',
        'Webhook dispatch is horizontally scaled per merchant with concurrency caps and circuit breakers.',
      ],
      'A fee account receiving 10k credits/s would serialise on one row. Use 64 sub-accounts: 156 writes/s each.',
      'strace',
      'strace -f -tt -e trace=openat,connect,write -p $(pgrep -f ledger-service) 2>&1 | head -50',
    ],
    [
      'Failure modes and blast radius',
      'Duplicate retries, overlapping crons and TLS drops.',
      [
        'Duplicate retry: network timeout makes the merchant retry; idempotency returns the original result and prevents a second posting.',
        'Cron overlap: a long reconciliation run is still active when the next fires. Use flock -n and a lockfile directory with correct ownership.',
        'Upstream TLS drop: PSP certificate chain changes; fail closed, alert, and route to a standby PSP if contracts allow.',
      ],
      'Webhook retry schedule: 1m, 5m, 30m, 2h, 6h, 12h, 24h (+/- 20% jitter) = 7 attempts over ~45h before dead-lettering.',
      'crontab',
      'crontab -l | grep -n recon    # confirm schedule, user, flock wrapper',
    ],
    [
      'CLI observability and runbook',
      'Triage payment incidents in minutes.',
      [
        'curl -v replicates a merchant request and shows TLS and timing.',
        'openssl s_client checks the upstream chain and expiry.',
        'journalctl and strace explain why a cron or service fails (permissions, missing files, timeouts).',
      ],
      'Runbook SLI: duplicate postings = 0, outbox lag p99 < 10s, reconciliation breaks < 0.001%.',
      'openssl',
      'openssl s_client -connect psp.example:443 -servername psp.example </dev/null 2>/dev/null | openssl x509 -noout -dates -issuer',
    ],
  ]),
  failurePresets: [
    preset(
      'duplicate-retry',
      'Duplicate retry',
      ['idem'],
      'The idempotency store is unreachable during a retry storm; without it the API cannot safely distinguish new from repeated requests.',
      'curl',
      'err-net-connection-timed-out',
      'Fail closed with 503 + Retry-After (never post twice), restore the store, and reconcile any in-flight keys before reopening.'
    ),
    preset(
      'cron-overlap',
      'Cron overlap',
      ['cron', 'recon'],
      'The nightly reconciliation exceeds its window; the next cron start overlaps, both read the same batch and open duplicate breaks.',
      'crontab',
      'err-permission-denied',
      'Wrap in flock -n, make the lock directory writable by the job user, and use strace to prove where permission is denied.'
    ),
    preset(
      'upstream-tls-drop',
      'Upstream TLS drop',
      ['psp'],
      'The PSP rotates its intermediate certificate; our trust store lacks it and authorisations fail while ledger posting still works.',
      'openssl',
      'err-net-ssl-certificate-problem',
      'Inspect the chain with openssl s_client, update the CA bundle, and replay held authorisations by idempotency key.'
    ),
  ],
  quiz: [
    mcq(
      'q20-1',
      'Which statement best describes a double-entry append-only ledger?',
      [
        'Each balance is a mutable column updated in place',
        'Each transaction is a set of entries with debits equal to credits, never updated or deleted, corrected via reversing entries',
        'Each payment is a single row with a status column',
        'Entries can be deleted if the PSP declines',
      ],
      1,
      'Immutability and balanced entries make the ledger auditable. Mistakes are fixed by new reversing entries.',
      'journalctl'
    ),
    multi(
      'q20-2',
      'Which practices make webhook delivery robust? Select all that apply.',
      [
        'Exponential backoff with jitter',
        'Event ids so receivers can deduplicate',
        'Immediate infinite retries on failure',
        'Signing payloads with a timestamp (HMAC)',
      ],
      [0, 1, 3],
      'Immediate infinite retries amplify outages. Backoff, idempotent consumers and signed, timestamped payloads are the standard.',
      'curl'
    ),
    predict(
      'q20-3',
      'The job below takes 12 minutes to run. What happens without a lock?',
      '# crontab -l\n*/5 * * * * /opt/recon/run.sh >> /var/log/recon.log 2>&1',
      [
        'Cron skips the run if the previous one is still active',
        'Multiple instances overlap, processing the same batches concurrently',
        'The job is killed after 5 minutes',
        'Cron queues the runs and executes them sequentially',
      ],
      1,
      'Cron does not track job completion. Without flock or equivalent, runs overlap and cause duplicate work and contention.',
      'crontab'
    ),
    fix(
      'q20-4',
      "A nightly job logs 'Permission denied' under cron but works manually. Pick the best fix.",
      '0 2 * * * /opt/recon/run.sh >> /var/log/recon/run.log 2>&1\n# strace shows: openat(AT_FDCWD, "/var/log/recon/run.log", O_WRONLY|O_APPEND) = -1 EACCES',
      [
        "Make the log directory writable by the job's user (and wrap the job in flock -n); do not run it as root just to bypass it",
        'chmod 777 /',
        'Run the job every minute',
        'Disable logging entirely',
      ],
      0,
      'strace reveals the failing syscall (EACCES on the log file). Fix ownership/permissions for the service user rather than widening access broadly.',
      'strace'
    ),
  ],
  interviewQuestions: [
    iq(
      'i20-1',
      'Idempotency keys',
      'Design the idempotency layer for a payments API that must survive client retries and concurrent duplicates.',
      'Key scope, request hash, in-progress state and expiry.',
      'Scope keys per merchant, store (key, request hash, status, response) with a unique constraint. First request sets IN_PROGRESS atomically; duplicates see IN_PROGRESS and wait or get 409; completed ones return the stored response. A different request body with the same key returns 422. Keep keys 24-72h and make the idempotency write part of the same transaction as the side effect where possible.',
      "Candidate says 'dedupe by amount and timestamp'.",
      'Two legitimate payments of the same amount a second apart?',
      'Uses explicit client-provided keys and compares request hashes.'
    ),
    iq(
      'i20-2',
      'Double-entry ledger',
      'Why append-only double-entry, and how do you handle a hot platform account?',
      'Auditability, balances and contention.',
      'Append-only entries with balanced journals provide a complete audit trail, simple reconciliation and no lost updates. Balances are derived or snapshotted. Hot accounts are sharded into sub-accounts (fan-in on write, roll-up asynchronously), and reads use snapshots plus recent deltas. Constraints enforce balance per journal.',
      'Candidate suggests a balance column with row locks.',
      'What does that do to throughput on a platform fee account?',
      'Identifies serialisation and moves to append-only plus sharding.'
    ),
    iq(
      'i20-3',
      'Outbox & webhooks',
      'How do you guarantee that a webhook is sent if and only if the ledger entry commits?',
      'Avoid dual writes.',
      'Write the event row in the same DB transaction as the ledger entry (outbox). A relay polls or tails the log, publishes, and marks rows sent; delivery is at-least-once so receivers dedupe by event id. Failed deliveries retry with backoff and jitter, circuit-break unhealthy merchants, and end in a dead-letter queue with replay tooling.',
      'Candidate writes to the DB then calls a queue in code.',
      'What if the process crashes between those two steps?',
      'Explains the dual write problem and uses the outbox.'
    ),
  ],
};

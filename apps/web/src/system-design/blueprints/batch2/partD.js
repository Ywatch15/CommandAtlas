import { node, edge, steps, preset, mcq, multi, predict, fix, iq } from '../helpers';

// ───────────────────────── #17 Instagram / X — Hybrid Feed Fan-Out ─────────────────────────
export const DESIGN_17 = {
  id: 'sd-17-hybrid-feed-fanout',
  number: 17,
  title: 'Instagram / X — Hybrid Feed Fan-Out',
  shortTitle: 'Push · Pull · Merge',
  subtitle:
    'Push-on-write for normal users, pull/merge-on-read for celebrities, timeline cache eviction, media thumbnail workers and cursor pagination.',
  category: 'Feeds & Social',
  difficulty: 'Staff',
  sloP99Ms: 200,
  availability: '99.95%',
  visualizerKey: 'docker',
  nodes: [
    node('users', 'Users (scrolling)', 'client', 0, 160, 40, 20000000, {
      note: 'Open the app and pull the home timeline with a cursor. Reads outnumber posts about 1000:1.',
      v: ['docker'],
    }),
    node('post', 'Post Service (write)', 'service', 0, 400, 20, 20000, {
      share: 0.02,
      note: 'Accepts a post, stores it, then emits a fan-out event. Writes are about 2% of the read rate.',
      c: ['docker-compose', 'docker-logs', 'jq'],
      v: ['docker'],
    }),
    node('api', 'Feed API', 'gateway', 236, 160, 6, 600000, {
      note: 'Authenticates, validates the cursor and returns a page of post ids plus hydrated content.',
      c: ['docker-compose', 'jq', 'docker-logs'],
      v: ['docker'],
    }),
    node('fan', 'Fan-out Queue (Kafka)', 'queue', 236, 400, 3, 200000, {
      share: 1,
      note: "Partitioned by author id; consumers push the new post id to each follower's timeline.",
      c: ['docker-logs', 'top'],
      e: ['err-k8s-oomkilled'],
      v: ['docker'],
    }),
    node('tl', 'Timeline Service (merge-on-read)', 'service', 472, 160, 12, 300000, {
      share: 1,
      note: 'Reads the cached timeline, merges posts from followed celebrities and returns a ranked page.',
      c: ['docker-logs', 'top', 'free'],
      e: ['err-k8s-oomkilled'],
      v: ['docker'],
    }),
    node('workers', 'Fan-out Workers (push-on-write)', 'worker', 472, 400, 25, 150000, {
      share: 100,
      note: 'Each post becomes N writes (N = followers) for normal users. Skipped for authors above the celebrity threshold.',
      c: ['docker-compose', 'docker-logs', 'top', 'free'],
      e: ['err-k8s-oomkilled'],
      v: ['docker'],
    }),
    node('tcache', 'Timeline Cache (Redis lists)', 'cache', 708, 60, 2, 800000, {
      share: 0.8,
      note: 'Last ~800 post ids per active user, LRU-evicted for inactive users. Cold users are rebuilt on demand.',
      c: ['free', 'top'],
      e: ['err-k8s-oomkilled'],
      v: ['docker'],
    }),
    node('cpost', 'Celebrity Post Index', 'cache', 708, 260, 4, 400000, {
      share: 0.3,
      note: 'Recent posts per celebrity, pulled and merged at read time instead of being fanned out to 100M followers.',
      c: ['jq'],
      v: ['docker'],
    }),
    node('posts', 'Post Store (hydrate)', 'db', 944, 160, 8, 120000, {
      share: 0.4,
      note: 'Source of truth for post bodies and counters; hydrated by id in batches.',
      c: ['jq', 'free'],
      v: ['docker'],
    }),
    node('media', 'Media Thumbnail Workers', 'worker', 708, 440, 120, 30000, {
      share: 0.01,
      note: 'Generates thumbnails and blurhash from uploaded images. Uses local scratch disk for decoding.',
      c: ['docker-compose', 'docker-logs', 'top'],
      e: ['err-docker-no-space-left-on-device'],
      w: ['clean-up-docker-disk-space'],
      v: ['docker'],
    }),
  ],
  edges: [
    edge('users', 'api', 'HTTPS', 10, 'shed', true),
    edge('api', 'tl', 'gRPC', 1, 'shed', true),
    edge('tl', 'tcache', 'RESP', 0.8, 'retry', true),
    edge('tl', 'cpost', 'RESP', 0.8, 'retry', true),
    edge('tcache', 'posts', 'batch get', 3, 'retry', true),
    edge('cpost', 'posts', 'batch get', 3, 'retry', true),
    edge('post', 'posts', 'SQL', 3, 'block'),
    edge('post', 'fan', 'post.created', 2, 'queue'),
    edge('fan', 'workers', 'consume', 4, 'queue'),
    edge('workers', 'tcache', 'LPUSH', 1.5, 'retry'),
    edge('post', 'media', 'upload event', 4, 'queue'),
  ],
  buildSteps: steps([
    [
      'Requirements and fan-out math',
      'Decide the celebrity threshold from writes-per-post and read latency.',
      [
        '500M DAU, each loads the feed ~10 times a day: 58k reads/s average, 150k peak.',
        '100M posts/day (1.2k/s). Average followers 200, but the top 0.1% have over 1M.',
        "Feed p99 200ms; a new post must reach normal followers' feeds within 5 seconds.",
      ],
      'Push-on-write for all: 1.2k posts/s x 200 = 240k timeline writes/s (fine). A single celebrity post with 50M followers = 50M writes, which would take 3+ minutes on 250k writes/s workers: use pull for authors above ~100k followers.',
      'docker-compose',
      'docker compose ps && docker compose top fanout-worker',
    ],
    [
      'Core topology: hybrid push and pull',
      'Combine precomputed timelines with read-time merging.',
      [
        "Normal authors: fan-out workers push post ids into followers' Redis timelines.",
        'Celebrity authors: skip fan-out; timeline service pulls their recent posts at read and merges by score/time.',
        'Hydration loads post bodies by id in batches and caches hot posts.',
      ],
      'Read path cost: 1 Redis LRANGE + (celebrities followed, typically < 20) index reads + 1 batch hydrate = 3 round trips, ~25ms.',
      'docker-logs',
      "docker compose logs --since 5m --tail 100 timeline | grep -E 'merge|cold'",
    ],
    [
      'Scaling: eviction, pagination, media',
      'Control memory and make paging stable while the feed changes.',
      [
        'Evict timelines for users inactive for 7 days; rebuild on demand from the follow graph (cold miss path).',
        'Cursor pagination: encode (score, post_id) and query strictly less than the cursor, never OFFSET.',
        'Media workers are separate containers with bounded scratch volumes and concurrency.',
      ],
      'Timeline cache: 300M active users x 800 ids x 8B = 1.9TB + overhead = 3TB across 60 shards of 50GB.',
      'jq',
      "curl -s 'https://api.example/feed?limit=20' | jq '{next: .next_cursor, ids: [.items[].id]}'",
    ],
    [
      'Failure modes and blast radius',
      'Fan-out lag, full scratch disks and cold timeline storms.',
      [
        'Fan-out lag only delays freshness, not availability; alert on consumer lag and autoscale workers.',
        'A full scratch disk makes thumbnail workers crash; images fall back to originals until cleaned.',
        'Cold cache storms: rebuild limits per second and serve a smaller first page.',
      ],
      'Lag SLO: p99 5s. 240k/s workers capacity - at 1.5x spike the backlog grows 120k/s; 10 minutes = 72M messages.',
      'free',
      'free -m && docker system df    # memory plus image/volume usage',
    ],
    [
      'CLI observability and runbook',
      'Find the pressure point from the terminal first.',
      [
        'docker compose logs for consumer errors and lag warnings.',
        'top and free to confirm CPU and memory pressure on worker hosts.',
        'Clean up disk space with the documented Docker cleanup workflow.',
      ],
      'Runbook SLI: fan-out p99 < 5s, scratch disk < 75%, timeline hit ratio > 95%.',
      'top',
      'top -b -n 1 | head -15',
    ],
  ]),
  failurePresets: [
    preset(
      'fanout-lag',
      'Fan-out queue lag',
      ['fan', 'workers'],
      'A celebrity-adjacent account with 900k followers posts repeatedly; fan-out workers fall behind and feeds go stale.',
      'docker-logs',
      'err-k8s-oomkilled',
      'Tail worker logs, raise the celebrity threshold, scale workers, and confirm that OOMKilled workers have bounded batch sizes.'
    ),
    preset(
      'disk-full-scratch',
      'Disk full scratch',
      ['media'],
      'Thumbnail workers leave decoded frames in scratch; the volume fills and new containers fail with no space.',
      'docker-compose',
      'err-docker-no-space-left-on-device',
      'Run docker system df, prune dangling data, enforce per-job cleanup and restart workers via docker compose.'
    ),
    preset(
      'timeline-cold-miss',
      'Timeline cold miss',
      ['tcache'],
      'A cache shard restart evicts millions of timelines; read path falls back to rebuilds and hammers the post store.',
      'free',
      'err-k8s-oomkilled',
      'Check memory headroom with free, rate-limit rebuilds, return a short first page and warm the most active users first.'
    ),
  ],
  quiz: [
    mcq(
      'q17-1',
      'Why not fan out every post to all followers?',
      [
        'Redis cannot store lists',
        'A celebrity with tens of millions of followers would produce tens of millions of writes per post and delay everyone',
        'It always breaks cursor pagination',
        'It cannot be combined with caching',
      ],
      1,
      'Push amplification grows with follower count. Hybrid designs push for normal authors and pull-and-merge for celebrities.',
      'docker-compose'
    ),
    multi(
      'q17-2',
      'Which steps reduce fan-out queue lag during a spike? Select all that apply.',
      [
        'Autoscale workers based on consumer lag',
        'Skip fan-out to users inactive for many days',
        'Increase queue retention only',
        'Switch authors above a follower threshold to pull-on-read',
      ],
      [0, 1, 3],
      'Retention buys time but does not drain the backlog. Scaling, doing less work and avoiding amplification do.',
      'docker-logs'
    ),
    predict(
      'q17-3',
      'The thumbnail worker restarts repeatedly. What does the log most likely show?',
      '$ docker compose logs --tail=2 thumbnailer\nthumbnailer-1  | write /scratch/frames/9f3a.png: ???',
      [
        'no space left on device',
        'connection refused',
        'permission denied (publickey)',
        'context deadline exceeded',
      ],
      0,
      "Decoded frames fill the scratch volume; writes fail with ENOSPC ('no space left on device') and the container exits.",
      'docker-logs'
    ),
    fix(
      'q17-4',
      'Page 2 of the feed shows duplicates and misses posts when new posts arrive. Pick the fix.',
      'SELECT * FROM timeline WHERE user_id = ? ORDER BY created_at DESC LIMIT 20 OFFSET 20;',
      [
        'Use keyset pagination: WHERE (score, id) < (:cursor_score, :cursor_id) ORDER BY score DESC, id DESC LIMIT 20',
        'Increase OFFSET by 1 on every request',
        'Use LIMIT 40 and ignore the first 20 results on the client',
        'Cache page 2 for one hour',
      ],
      0,
      'OFFSET shifts when new rows arrive. A cursor anchored on the last seen (score, id) is stable.',
      'jq'
    ),
  ],
  interviewQuestions: [
    iq(
      'i17-1',
      'Hybrid fan-out',
      'How do you choose the celebrity threshold, and what breaks at the boundary?',
      'Compute write amplification and read-merge cost.',
      'Pick the threshold where fan-out time exceeds the freshness SLO or write capacity. For example, with 250k timeline writes/s and a 5-second SLO, authors above ~100k followers are pulled. At the boundary, accounts oscillate; use hysteresis and per-author flags. Readers merge a bounded number of celebrity lists, so limit followed celebrity count or pre-merge popular ones.',
      "Candidate says 'always pull'.",
      'What happens to read latency for a user following 2,000 accounts?',
      'Sees that pull cost scales with followees and keeps push for the common case.'
    ),
    iq(
      'i17-2',
      'Timeline cache',
      'Design eviction and recovery for the timeline cache without stampedes.',
      'Think inactive users, rebuild budgets and partial pages.',
      'Keep timelines only for active users (LRU/TTL by activity), cap list length, and rebuild on demand from the follow graph and recent posts. Protect the store with a rebuild rate limiter, return a small first page quickly, and backfill asynchronously. Use single-flight per user to avoid duplicate rebuilds.',
      "Candidate suggests keeping every user's timeline forever.",
      'What is that memory cost for 2B accounts?',
      'Estimates memory and favours activity-based retention.'
    ),
    iq(
      'i17-3',
      'Cursor pagination',
      'Why is OFFSET pagination wrong for feeds and what does a robust cursor contain?',
      'Stable ordering under inserts and ranking changes.',
      'OFFSET shifts when new items arrive, causing duplicates and gaps, and is O(offset) in many stores. A cursor encodes the last (score or time, id) so the next page is strictly after it; opaque and signed, with versioning for ranking changes. For ranked feeds, snapshot a candidate list per session and page through it.',
      'Candidate encodes the page number in the cursor.',
      'What if ranking scores change between pages?',
      'Introduces per-session snapshot or monotonic ordering keys.'
    ),
    iq(
      'i17-4',
      'Media workers',
      'Thumbnail workers get a surge of 4K uploads. How do you keep the hosts healthy?',
      'Bound memory, disk and concurrency per container.',
      'Limit concurrent jobs per worker, set memory and ephemeral disk limits, clean scratch per job (trap/finally), use idempotent job ids so retries are safe, and put large-image jobs in a separate queue. Monitor disk usage and OOM kills; apply backpressure at the upload event queue.',
      'Candidate scales workers until it works.',
      'What if each new worker shares the same full disk?',
      'Identifies shared-resource exhaustion and per-worker isolation.'
    ),
  ],
};

// ───────────────────────── #18 YouTube / Netflix — ABR Video & Origin Shield ─────────────────────────
export const DESIGN_18 = {
  id: 'sd-18-abr-video-origin-shield',
  number: 18,
  title: 'YouTube / Netflix — ABR Video & Origin Shield',
  shortTitle: 'DAG · ABR · Shield',
  subtitle:
    'Chunked uploads, DAG transcoding workers, HLS/DASH manifest delivery, CDN origin shield collapsing and regional cache invalidation.',
  category: 'Media & Delivery',
  difficulty: 'Staff',
  sloP99Ms: 250,
  availability: '99.95%',
  visualizerKey: 'storageDag',
  nodes: [
    node('viewers', 'Viewers (ABR players)', 'client', 0, 140, 30, 50000000, {
      note: 'HLS/DASH players choose a rendition per 2-6s segment based on throughput and buffer.',
      v: ['storageDag'],
    }),
    node('uploader', 'Creators (chunked upload)', 'client', 0, 400, 40, 100000, {
      share: 0.001,
      note: 'Resumable upload in 8-16MB parts with per-part checksums.',
      c: ['curl'],
      v: ['storageDag'],
    }),
    node('dns', 'DNS / Traffic Steering', 'dns', 236, 140, 8, 20000000, {
      note: 'Latency- and cost-aware steering to the best edge; short TTL for failover.',
      c: ['curl'],
      e: ['err-net-could-not-resolve-host'],
      v: ['storageDag'],
    }),
    node('ingest', 'Upload Gateway (resumable)', 'gateway', 236, 400, 15, 20000, {
      share: 1,
      note: 'Validates parts, writes to a landing bucket, and commits the multipart upload.',
      c: ['curl', 'aws-s3-cp'],
      v: ['storageDag'],
    }),
    node('cdn', 'Regional CDN Edge', 'cdn', 472, 140, 5, 10000000, {
      share: 1,
      note: 'Caches immutable segments for days and manifests for seconds; serves stale on origin error.',
      c: ['curl'],
      e: ['err-net-could-not-resolve-host'],
      v: ['storageDag'],
    }),
    node('dag', 'Transcode DAG Scheduler', 'control', 472, 400, 10, 10000, {
      share: 1,
      note: 'Splits video into GOP-aligned chunks, fans out encode tasks per rendition, then joins and packages.',
      c: ['tar', 'xz'],
      v: ['storageDag'],
    }),
    node('manifest', 'Manifest Service (HLS/DASH)', 'service', 708, 30, 10, 200000, {
      share: 0.05,
      note: 'Serves master and media playlists with short TTL; ladder differs by device and region.',
      c: ['curl'],
      v: ['storageDag'],
    }),
    node('shield', 'Origin Shield (collapse)', 'cdn', 708, 190, 8, 800000, {
      share: 0.08,
      note: 'Single regional cache tier that collapses N edge misses into one origin fetch per object.',
      c: ['curl'],
      e: ['err-no-space-left-on-device'],
      v: ['storageDag'],
    }),
    node('enc', 'Encoder Workers (CPU / GPU)', 'worker', 708, 400, 2500, 20000, {
      share: 1,
      note: 'Encodes one chunk/rendition per task using local NVMe scratch, then uploads the output segment.',
      c: ['tar', 'xz', 'aws-s3-cp'],
      e: ['err-no-space-left-on-device'],
      v: ['storageDag'],
    }),
    node('origin', 'Origin Store (S3)', 'storage', 944, 190, 25, 120000, {
      share: 0.1,
      note: 'Source of truth for renditions and manifests. Immutable keys: /v/<id>/<rendition>/<segment>.m4s.',
      c: ['aws-s3-sync', 'aws-s3-cp'],
      w: ['publish-a-static-site-to-s3'],
      v: ['storageDag'],
    }),
    node('pkg', 'Packager (HLS / DASH)', 'worker', 944, 400, 300, 20000, {
      share: 1,
      note: 'Writes init segments and manifests, then syncs the finished package to origin.',
      c: ['aws-s3-sync', 'tar', 'xz'],
      w: ['publish-a-static-site-to-s3'],
      v: ['storageDag'],
    }),
  ],
  edges: [
    edge('viewers', 'dns', 'DNS', 3, 'none', true),
    edge('dns', 'cdn', 'HTTPS', 10, 'none', true),
    edge('cdn', 'shield', 'HTTP/2 (collapsed)', 12, 'retry', true),
    edge('shield', 'origin', 'S3 GET', 18, 'retry', true),
    edge('cdn', 'manifest', 'HTTP', 5, 'retry', true),
    edge('uploader', 'ingest', 'tus / multipart', 40, 'block'),
    edge('ingest', 'dag', 'job', 3, 'queue'),
    edge('dag', 'enc', 'task', 4, 'queue'),
    edge('enc', 'pkg', 'segments', 5, 'queue'),
    edge('pkg', 'origin', 'aws s3 sync', 25, 'retry'),
  ],
  buildSteps: steps([
    [
      'Requirements and bandwidth math',
      'Size egress, storage and transcode compute for a global catalogue.',
      [
        '500k uploads per day averaging 8 minutes, each encoded into 8 renditions plus audio.',
        'Peak concurrent viewers 30M at 4Mbps average: edge egress is the dominant cost and risk.',
        'Segment fetch p99 250ms on a miss (edge -> shield -> origin); a hit should be under 40ms.',
      ],
      'Egress: 30M x 4Mbps = 120Tbps, which must be 98%+ edge hits. Origin: 2% miss = 2.4Tbps without shield; shield collapses 20 regions per object -> 120Gbps. Transcode: 500k x 8min x 8 renditions at 2x realtime = 128M CPU-min/day.',
      'curl',
      "curl -s -o /dev/null -w 'dns=%{time_namelookup} ttfb=%{time_starttransfer}\\n' https://cdn.example/v/123/seg_0001.m4s",
    ],
    [
      'Core topology: upload, DAG, packaging, delivery',
      'Keep the ingest pipeline async and the delivery path immutable.',
      [
        'Chunked upload into a landing bucket; DAG scheduler splits GOP-aligned chunks and fans out encode tasks.',
        'Packager writes immutable segments and a short-TTL manifest per rendition ladder.',
        'Viewers hit CDN edges; misses go to a regional origin shield, then to the origin store.',
      ],
      'Segment 4s at 4Mbps = 2MB. A 10-minute video has 150 segments per rendition, 1,200 objects across 8 renditions.',
      'aws-s3-sync',
      "aws s3 sync ./package s3://video-origin/v/123/ --cache-control 'public,max-age=31536000,immutable' --exclude '*.m3u8'",
    ],
    [
      'Scaling: DAG parallelism and shield capacity',
      'Parallelise encodes and collapse origin misses.',
      [
        'Chunk-level parallelism: one task per (chunk, rendition); retries are idempotent via deterministic output keys.',
        'Prioritise queues (live > new popular > backfill) and use spot capacity for backfill.',
        'Shield collapses concurrent misses per object and uses a consistent cache key (strip tracking params, normalise headers).',
      ],
      'A 10-minute video: 150 chunks x 8 renditions = 1,200 tasks. At 2,000 parallel workers the job completes in about 1.5x segment encode time (~4s), not the sum.',
      'tar',
      'tar -cf - ./chunks | xz -T0 -6 | aws s3 cp - s3://video-archive/v/123/chunks.tar.xz',
    ],
    [
      'Failure modes and blast radius',
      'Shield bypass, encoder scratch exhaustion and DNS failures.',
      [
        'If the shield is bypassed or a cache key mismatch spikes misses, origin sees N x regions load: protect with origin rate limits and stale-if-error.',
        'Encoder temp full: tasks fail and retry; set per-task disk quotas and clean on completion.',
        'DNS lookup failures take viewers offline even if CDNs are healthy: multi-provider DNS, long-lived steering answers with failover.',
      ],
      'Cache-key mismatch (e.g. varying on User-Agent) can cut hit ratio from 98% to 70%: origin traffic x15.',
      'curl',
      "curl -sI https://cdn.example/v/123/seg_0001.m4s | grep -iE 'x-cache|age|cache-control'",
    ],
    [
      'CLI observability and runbook',
      'Inspect cache behaviour and artefacts from a terminal.',
      [
        'Check x-cache and age headers to see which tier served an object.',
        'Verify origin objects with aws s3 cp/sync dry runs before invalidating anything.',
        'Use df/xz/tar on encoder hosts to confirm scratch space and archive packaging.',
      ],
      'Runbook SLI: edge hit ratio > 98%, shield collapse ratio > 20x, scratch < 70%.',
      'aws-s3-cp',
      'aws s3 cp s3://video-origin/v/123/hls/master.m3u8 - | head -20',
    ],
  ]),
  failurePresets: [
    preset(
      'shield-bypass',
      'Shield bypass',
      ['shield'],
      "A routing change sends edge misses straight to origin (or the shield cache disk fills so objects can't be stored); origin egress spikes.",
      'curl',
      'err-no-space-left-on-device',
      'Check x-cache/age with curl, free shield disk or restore routing, apply origin rate limits and verify hit ratios recover.'
    ),
    preset(
      'encoder-temp-full',
      'Encoder temp full',
      ['enc'],
      'Encoder hosts exhaust local scratch while handling 4K sources; tasks fail with ENOSPC and the DAG retries storm.',
      'tar',
      'err-no-space-left-on-device',
      'Quota scratch per task, stream archives (tar | xz | aws s3 cp -) instead of staging locally, clean temp files on exit.'
    ),
    preset(
      'dns-lookup-fail',
      'DNS lookup fail',
      ['dns'],
      'A steering provider outage makes the CDN hostname unresolvable; players show buffering although edges are healthy.',
      'curl',
      'err-net-could-not-resolve-host',
      'Test resolvers with curl -v, fail over to the secondary DNS provider, and serve stale steering answers.'
    ),
  ],
  quiz: [
    mcq(
      'q18-1',
      'What is the main purpose of an origin shield?',
      [
        'To encrypt traffic between edges and viewers',
        'To collapse many edge cache misses for the same object into one origin fetch',
        'To transcode videos closer to viewers',
        'To store user sessions',
      ],
      1,
      'A shield is a single caching tier in front of origin so a popular miss results in one origin request per region (or globally) instead of one per edge.',
      'curl'
    ),
    multi(
      'q18-2',
      'Which techniques reduce a thundering herd on a newly published, very popular video? Select all that apply.',
      [
        'Request collapsing at the shield',
        'Pre-warming the first segments and manifests at edges',
        'Setting segment TTL to 0',
        'Serving stale while revalidating the manifest',
      ],
      [0, 1, 3],
      'TTL=0 forces every request to origin and makes things worse. Collapse, pre-warm and stale serving reduce origin concurrency.',
      'curl'
    ),
    predict(
      'q18-3',
      'What does the following response tell you?',
      "$ curl -sI https://cdn.example/v/123/seg_0001.m4s | grep -iE 'x-cache|^age'\nx-cache: HIT from edge-sin-12\nage: 83",
      [
        'The edge fetched this object from origin 83 seconds ago',
        'The edge served a cached copy that has been in cache for about 83 seconds',
        'The origin is 83 seconds behind',
        'The object will expire in 83 seconds',
      ],
      1,
      'Age is how long the object has lived in cache; HIT means it was served from the edge without an origin trip.',
      'curl'
    ),
    fix(
      'q18-4',
      'The encoder host runs out of scratch space while archiving chunk files. Pick the best fix.',
      'tar -cf chunks.tar ./chunks && xz -9 chunks.tar && aws s3 cp chunks.tar.xz s3://archive/',
      [
        'Stream: tar -cf - ./chunks | xz -T0 -6 | aws s3 cp - s3://archive/chunks.tar.xz and delete chunks after success',
        'Run the same commands twice',
        'Use xz -9e to compress harder to a local file',
        'Move the temp files to /tmp on the same filesystem',
      ],
      0,
      'Streaming avoids holding the tarball and compressed copy on disk at once, so the scratch requirement drops dramatically.',
      'tar'
    ),
  ],
  interviewQuestions: [
    iq(
      'i18-1',
      'Chunked uploads',
      'Design resumable uploads of 20GB files over flaky mobile networks.',
      'Parts, checksums and idempotent commits.',
      'Use multipart uploads in fixed-size parts (8-16MB) with per-part checksums. The client stores an upload id and resumes by asking which parts exist. Parts are idempotent (same part number overwrites), and completion verifies the manifest of ETags. Use pre-signed part URLs to bypass the app tier, and expire incomplete uploads with lifecycle rules.',
      'Candidate proposes a single POST with a long timeout.',
      'What happens at 99% when the connection drops?',
      'Resumes from the last committed part and avoids re-uploading data.'
    ),
    iq(
      'i18-2',
      'Transcoding DAG',
      "How do you structure the transcoding pipeline so a failed worker doesn't restart a 2-hour film?",
      'Break the work into independent units with deterministic outputs.',
      'Split by GOP-aligned chunks, then fan out one task per chunk and rendition. Outputs have deterministic keys so retries overwrite safely, and a join step validates completeness. Add priority queues, straggler mitigation (speculative duplicates) and per-task resource quotas. Checkpoint DAG state in a durable store.',
      "Candidate says 'retry the whole job'.",
      'Cost impact on a 2-hour 4K source?',
      'Quantifies wasted compute and moves to chunk-level retries.'
    ),
    iq(
      'i18-3',
      'Origin shield',
      'Your origin egress tripled overnight with no traffic change. What do you suspect and how do you confirm?',
      'Look at hit ratio and cache keys.',
      'Suspect cache-key fragmentation (varying on cookies, user-agent or query params), shield bypass, shortened TTLs, or purge storms. Confirm with edge and shield hit ratio, x-cache headers, and origin request logs grouped by object and key. Fix by normalising keys, restoring shield routing, and adding origin rate limits and stale-if-error.',
      'Candidate suggests adding origin capacity.',
      'What does that do to cost when misses are 15x higher?',
      'Treats it as a caching regression, not a capacity problem.'
    ),
    iq(
      'i18-4',
      'Invalidation',
      'How do you invalidate regional caches when a creator replaces a video?',
      'Immutable keys vs purge.',
      'Prefer versioned, immutable object keys (content hash or version in the path) so segments never need invalidation; only the short-TTL manifest changes. If a purge is required, issue tiered purges (shield first, then edges) with soft-purge/stale semantics and rate limits, and verify via x-cache and age headers.',
      'Candidate wants to purge everything globally.',
      'What does a global purge do to origin load?',
      'Understands purge storms and prefers versioned URLs.'
    ),
  ],
};

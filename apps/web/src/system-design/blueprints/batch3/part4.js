import { node, edge, step, preset, quizQ, ask } from './helpers';

/* ───────────────────────── #27 CI/CD Build Runner & Registry Platform ───────────────────────── */

export const DESIGN_27 = {
  id: 'sd-27',
  number: 27,
  pill: 'Runners · Cache · Registry',
  title: 'CI/CD Build Runner & Registry Platform',
  subtitle:
    'Ephemeral build runners, BuildKit layer cache mounts, SBOM and signing, pull-through rate-limit shields and multi-arch image builds.',
  category: 'Platform Engineering',
  difficulty: 'Staff',
  sloP99Ms: 45000,
  availability: '99.9%',
  baseQps: 400,
  visualizerKey: 'docker',
  nodes: [
    node('dev', 'Git Push / PR Event', 'client', 0, 170, 50, 20000, {
      c: ['docker-build'],
      v: ['docker'],
    }),
    node('sched', 'Build Scheduler & Queue', 'service', 230, 170, 400, 8000, {
      c: ['docker-build'],
      v: ['docker'],
    }),
    node('runner', 'Ephemeral Runner Pool', 'worker', 460, 170, 8000, 2500, {
      c: ['docker-build', 'docker-pull'],
      e: ['err-docker-exec-format-error'],
      w: ['containerize-and-run-an-app'],
      v: ['docker'],
    }),
    node('cache', 'Layer Cache Mount (BuildKit)', 'cache', 690, 40, 5, 8000, {
      c: ['docker-system-prune', 'docker-build'],
      e: ['err-no-space-left-on-device'],
      w: ['clean-up-docker-disk-space'],
      v: ['docker'],
    }),
    node('shield', 'Pull-Through Mirror', 'gateway', 690, 170, 300, 5000, {
      c: ['docker-pull'],
      e: ['err-docker-pull-rate-limit'],
      v: ['docker'],
    }),
    node('upstream', 'Docker Hub (upstream)', 'external', 920, 170, 1500, 500, {
      c: ['docker-pull'],
      e: ['err-docker-pull-rate-limit'],
      v: ['docker'],
    }),
    node('sbom', 'SBOM + Sign (cosign)', 'service', 690, 300, 1500, 1200, {
      c: ['docker-build', 'docker-push'],
      v: ['docker'],
    }),
    node('reg', 'OCI Registry', 'storage', 920, 300, 1200, 3000, {
      c: ['docker-push', 'docker-pull'],
      e: ['err-docker-manifest-unknown'],
      v: ['docker'],
    }),
    node('deploy', 'Deploy Hosts (Ansible)', 'service', 1150, 300, 6000, 800, {
      c: ['ansible-playbook', 'docker-pull'],
      e: ['err-docker-manifest-unknown', 'err-docker-exec-format-error'],
      w: ['containerize-and-run-an-app'],
      v: ['docker'],
    }),
    node('gc', 'Prune & GC Job', 'worker', 460, 410, 10, 100, {
      c: ['docker-system-prune'],
      w: ['clean-up-docker-disk-space'],
      v: ['docker'],
    }),
  ],
  edges: [
    edge('dev', 'sched', 'webhook', 100, 'shed'),
    edge('sched', 'runner', 'lease a runner', 2000, 'queue'),
    edge('runner', 'cache', 'bind mount', 2, 'none', false),
    edge('runner', 'shield', 'HTTPS pull (base images)', 60, 'retry'),
    edge('shield', 'upstream', 'HTTPS (authenticated)', 120, 'breaker', false),
    edge('runner', 'sbom', 'artifact handoff', 400, 'queue'),
    edge('sbom', 'reg', 'docker push (multi-arch)', 3000, 'retry'),
    edge('reg', 'deploy', 'docker pull', 4000, 'retry'),
    edge('gc', 'cache', 'prune policy', 5, 'none', false),
    edge('gc', 'reg', 'tag GC', 5, 'none', false),
  ],
  buildSteps: [
    step(
      0,
      'A build platform is a queueing system: runner start time and cache hit rate dominate user-perceived latency.',
      [
        '400 jobs/s peak across the org, median build 60 s uncached and 12 s with a warm layer cache.',
        'Budget (p99 cache-hit path): queue 2 s + runner 8 s + build/push ≈ 25 s + deploy pull 10 s ≈ 45 s SLO.',
        'Registry egress: 3 TB/day of pulls; upstream anonymous limit is 100 pulls / 6 h per IP, so a shield is mandatory.',
        'Disk budget per runner: 200 GB, with cache capped at 60% and pruned by age.',
      ],
      ['dev', 'runner', 'reg'],
      ['docker-build']
    ),
    step(
      1,
      'Scheduler leases a clean ephemeral runner; BuildKit mounts a shared cache; artifacts are scanned, signed and pushed to the registry.',
      [
        'Each job runs on a fresh VM/container: no state leakage between tenants.',
        'Base images come via the pull-through mirror; builds are pinned by digest.',
        'SBOM generated at build, image signed (cosign) with a keyless/OIDC identity; registry admission verifies signatures.',
        'Deploy hosts converge via ansible-playbook pulling by digest.',
      ],
      ['sched', 'runner', 'shield', 'sbom', 'reg', 'deploy'],
      ['docker-build', 'docker-push', 'docker-pull', 'ansible-playbook']
    ),
    step(
      2,
      'Scale runners horizontally and partition caches by repo + architecture.',
      [
        'Runner pools per architecture (amd64/arm64) plus QEMU or native builders for multi-arch manifests.',
        'Remote cache (registry or S3) keyed by lockfile hash; local mount for same-host speed.',
        'Registry sharded by namespace behind a CDN; tag immutability for release tags.',
        'Autoscale on queue age, not CPU, with warm pool for peak.',
      ],
      ['runner', 'cache', 'reg'],
      ['docker-build', 'docker-push']
    ),
    step(
      3,
      'The three classic failures are all environmental: rate limits, wrong architecture and disk.',
      [
        'Rate-limit 429 from upstream stalls every build; shield + authenticated pulls + digest pinning.',
        'Architecture mismatch (arm64 host, amd64 image) shows up at deploy as exec format error; publish a multi-arch manifest.',
        'Cache disk bloat: unpruned layers fill the volume and builds fail with ENOSPC.',
        'Manifest unknown at deploy means tag/digest absent; never GC a digest still referenced by a deployment.',
      ],
      ['shield', 'runner', 'cache', 'deploy'],
      ['docker-pull', 'docker-system-prune']
    ),
    step(
      4,
      'Runbook: reproduce what the runner sees.',
      [
        'docker pull registry/app@sha256:… from a deploy host to prove the image exists for that platform.',
        'docker build --platform linux/amd64,linux/arm64 with a buildx builder to publish multi-arch manifests.',
        'docker system df then docker system prune --filter until=72h to reclaim space safely.',
        'ansible-playbook --check --diff before rolling a new digest to the fleet.',
      ],
      ['runner', 'deploy', 'gc'],
      ['docker-build', 'docker-push', 'docker-pull', 'docker-system-prune', 'ansible-playbook']
    ),
  ],
  failurePresets: [
    preset(
      'rate-limit-429',
      'Rate-limit 429',
      ['shield', 'upstream'],
      'Anonymous pulls exhaust the upstream limit: builds fail with “toomanyrequests” and the queue age climbs past 10 minutes.',
      'docker-pull',
      'err-docker-pull-rate-limit'
    ),
    preset(
      'arch-mismatch',
      'Arch mismatch',
      ['runner', 'reg'],
      'An amd64-only image is rolled to arm64 hosts; containers exit immediately with “exec format error”.',
      'docker-build',
      'err-docker-exec-format-error'
    ),
    preset(
      'cache-disk-bloat',
      'Cache disk bloat',
      ['cache', 'gc'],
      'BuildKit cache and dangling layers fill the runner volume; builds fail with ENOSPC and the GC job is overdue.',
      'docker-system-prune',
      'err-no-space-left-on-device'
    ),
  ],
  quiz: [
    quizQ(
      'q27-1',
      'mcq',
      'A deploy fails with “manifest unknown”. What is the most likely cause?',
      [
        'The tag or digest does not exist in the registry for that name/platform (never pushed or garbage-collected); verify with docker pull and re-push',
        'The host disk is full',
        'The SSH key has the wrong mode',
        'DNS returned NXDOMAIN',
      ],
      0,
      'manifest unknown means the registry has no manifest for that reference. Reproduce with docker pull, then check push success and GC policy.',
      'docker-pull'
    ),
    quizQ(
      'q27-2',
      'multi',
      'Which controls reduce exposure to Docker Hub rate limits? (select all)',
      [
        'Authenticate pulls',
        'Run a pull-through cache/mirror',
        'Pin base images by digest and mirror them in your own registry',
        'Retry failed pulls in a tight loop',
      ],
      [0, 1, 2],
      'Authentication raises limits, mirrors absorb repeat pulls, and digest-pinned local copies remove runtime dependency. Tight retry loops make the 429s worse.',
      'docker-pull'
    ),
    quizQ(
      'q27-3',
      'predict',
      'What is the cause of this failure?',
      [
        'The image architecture does not match the host CPU',
        'A file permission problem',
        'A port conflict',
        'The container ran out of memory',
      ],
      0,
      'exec format error means the kernel cannot execute the binary: typically an amd64 image on arm64 (or vice versa). Build a multi-arch manifest.',
      'docker-build',
      '$ uname -m\naarch64\n$ docker run --rm registry.local/app:1.4\nexec /usr/local/bin/app: exec format error'
    ),
    quizQ(
      'q27-4',
      'fix',
      'Runner disks fill up, but a purge-everything job makes builds 6× slower. Pick the fix.',
      [
        'Scheduled docker system prune --filter until=72h and cap the BuildKit cache size, keeping recent layers',
        'Run docker system prune -a --volumes before every build',
        'Disable layer caching entirely',
        'Increase job retries',
      ],
      0,
      'Age- and size-based pruning keeps hot layers (fast builds) and removes cold ones (free space).',
      'docker-system-prune',
      '0 3 * * * docker system prune -a --volumes -f'
    ),
  ],
  interviewQuestions: [
    ask(
      'i27-1',
      'Ephemeral runners & cache',
      'How do ephemeral runners stay fast without sharing state between jobs?',
      'Isolation for correctness, shared caches for speed.',
      'Runners are disposable VMs/containers for isolation and security; speed comes from an external content-addressed cache (remote BuildKit cache, lockfile-keyed dependency cache) plus a warm pool. Cache entries are immutable and keyed by inputs, so sharing is safe across tenants as long as keys are namespaced and untrusted PR builds cannot poison trusted caches.',
      'How do you stop cache poisoning from forks? Separate read-only caches for untrusted builds and write access only for protected branches.'
    ),
    ask(
      'i27-2',
      'Supply chain',
      'What do SBOMs and signing buy you, and where do you enforce them?',
      'Generation is easy; enforcement is the point.',
      'The SBOM records what is inside an image so you can answer “are we affected?” in minutes. Signing binds an image digest to a trusted build identity. Enforce at deploy admission and in the registry: only signed digests produced by the protected pipeline can run; verify provenance, not just the signature.',
      'What if the signing key leaks? Prefer keyless short-lived identities, keep a revocation/deny list, and make rebuild + re-sign automatable.'
    ),
    ask(
      'i27-3',
      'Rate-limit shielding',
      'Upstream registry limits you to 100 pulls per 6 hours. Design the shield.',
      'Caching, authentication, and failure behavior.',
      'Put a pull-through mirror in front with authenticated upstream access and long-lived caching keyed by digest. Pre-warm common base images, pin by digest, and serve stale on upstream failure. Add per-tenant quotas at the mirror so one team cannot exhaust shared upstream credit.',
      'What happens when the mirror is down? Runners fall back to a secondary mirror, then fail fast with a clear error instead of hammering upstream.'
    ),
    ask(
      'i27-4',
      'Multi-arch',
      'How do you publish and verify multi-arch images safely?',
      'Manifest lists, build strategy, and verification at deploy.',
      'Build each platform natively or via emulation, push a manifest list that references per-arch digests, and run a smoke test per architecture. At deploy, resolve the manifest for the node platform and verify via docker pull on a representative host. Treat a single-arch push as a release-blocker.',
      'How do you migrate a fleet to arm64 gradually? Use node labels and a canary pool, and keep both architectures published until amd64 traffic hits zero.'
    ),
  ],
};

/* ───────────────────────── #28 Multi-Cloud IaC & Drift Control Plane ───────────────────────── */

export const DESIGN_28 = {
  id: 'sd-28',
  number: 28,
  pill: 'Terraform · Drift · Vault',
  title: 'Multi-Cloud IaC & Drift Control Plane',
  subtitle:
    'Terraform state locking, scheduled drift detection, Ansible convergence, secret vaulting and IAM identity verification across clouds.',
  category: 'Infrastructure & Governance',
  difficulty: 'Staff',
  sloP99Ms: 90000,
  availability: '99.9%',
  baseQps: 40,
  visualizerKey: 'commandGraph',
  nodes: [
    node('git', 'Git (PR + Plan Review)', 'client', 0, 170, 200, 5000, {
      w: ['provision-infrastructure-with-terraform'],
      v: ['commandGraph'],
    }),
    node('ci', 'CI Plan Runner', 'worker', 230, 170, 15000, 300, {
      c: ['terraform-init', 'terraform-plan'],
      w: ['provision-infrastructure-with-terraform'],
      v: ['commandGraph'],
    }),
    node('sts', 'Cloud Identity (STS)', 'external', 460, 40, 120, 1000, {
      c: ['aws-sts-get-caller-identity'],
      e: ['err-permission-denied'],
      v: ['permissions'],
    }),
    node('lock', 'State Lock (DynamoDB / etcd)', 'db', 460, 170, 40, 500, {
      c: ['terraform-plan', 'terraform-apply'],
      e: ['err-fs-device-or-resource-busy'],
      v: ['commandGraph'],
    }),
    node('state', 'Remote State (versioned S3)', 'storage', 460, 300, 150, 400, {
      c: ['terraform-state-list', 'terraform-init'],
      v: ['storageDag'],
    }),
    node('apply', 'Apply Runner (approved)', 'worker', 690, 170, 12000, 150, {
      c: ['terraform-apply', 'terraform-plan'],
      e: ['err-permission-denied'],
      w: ['provision-infrastructure-with-terraform'],
      v: ['commandGraph'],
    }),
    node('vault', 'Secrets Vault (KMS + ansible-vault)', 'control', 690, 40, 60, 300, {
      c: ['ansible-vault'],
      e: ['err-permission-denied'],
      v: ['permissions'],
    }),
    node('cloud', 'AWS / GCP / Azure APIs', 'external', 920, 170, 20000, 400, {
      c: ['aws-sts-get-caller-identity', 'terraform-apply'],
      e: ['err-permission-denied'],
      v: ['commandGraph'],
    }),
    node('ansible', 'Ansible Convergence', 'worker', 920, 300, 25000, 120, {
      c: ['ansible-playbook', 'ansible-vault'],
      w: ['configure-servers-with-ansible'],
      v: ['commandGraph'],
    }),
    node('drift', 'Scheduled Drift Detector', 'worker', 230, 380, 20000, 60, {
      c: ['terraform-plan', 'terraform-state-list'],
      v: ['commandGraph'],
    }),
    node('alert', 'Drift Alert & Ticket', 'observability', 690, 420, 100, 2000, {
      c: ['terraform-plan'],
      v: ['commandGraph'],
    }),
  ],
  edges: [
    edge('git', 'ci', 'webhook', 500, 'queue'),
    edge('ci', 'sts', 'AssumeRoleWithWebIdentity', 120, 'reject'),
    edge('ci', 'lock', 'conditional put', 40, 'block'),
    edge('ci', 'state', 'S3 GET', 150, 'retry'),
    edge('ci', 'apply', 'approved plan artifact', 800, 'queue'),
    edge('vault', 'apply', 'short-lived secrets', 60, 'retry', false),
    edge('apply', 'cloud', 'provider API', 4000, 'retry'),
    edge('apply', 'ansible', 'dynamic inventory', 2000, 'queue'),
    edge('apply', 'state', 'S3 PUT + unlock', 300, 'retry'),
    edge('drift', 'state', 'read-only plan', 150, 'none', false),
    edge('drift', 'cloud', 'describe APIs', 2500, 'retry', false),
    edge('drift', 'alert', 'webhook', 100, 'buffer', false),
  ],
  buildSteps: [
    step(
      0,
      'IaC at scale is a concurrency and safety problem: many pipelines, one state, one truth.',
      [
        '40 plan/apply runs per second org-wide at peak (monorepo + 300 workspaces); 99% of runs are plans.',
        'Budget (plan → apply): CI 15 s + lock/state 0.3 s + approval handoff + apply 12 s + cloud 20 s ≈ 55 s; SLO 90 s p99.',
        'State locking must be strongly consistent; a lost lock means two concurrent applies and corrupt state.',
        'Drift scan every 4 h per workspace ≈ 1800 scans/day with read-only credentials.',
      ],
      ['git', 'ci', 'lock'],
      ['terraform-plan']
    ),
    step(
      1,
      'PR → plan → human approval → apply → converge servers; identity and secrets are resolved per run.',
      [
        'CI authenticates via OIDC and verifies identity with aws sts get-caller-identity before touching anything.',
        'terraform init (backend config) → plan (saved) → review → apply of the exact saved plan.',
        'Secrets come from vault/KMS at runtime; ansible-vault protects playbook variables at rest.',
        'Ansible converges the servers created by Terraform using dynamic inventory.',
      ],
      ['ci', 'sts', 'lock', 'state', 'apply', 'vault', 'ansible'],
      [
        'terraform-init',
        'terraform-plan',
        'terraform-apply',
        'aws-sts-get-caller-identity',
        'ansible-vault',
      ]
    ),
    step(
      2,
      'Partition state by blast radius: account/region/layer, never one giant state.',
      [
        'Separate states for network, data, and app layers; cross-state data via outputs/remote state data sources.',
        'Per-workspace lock keys so unrelated teams never block each other.',
        'Runner pools per cloud with scoped roles; apply roles differ from plan (read-only) roles.',
        'Drift scans staggered with jitter to avoid cloud API throttling.',
      ],
      ['lock', 'state', 'drift', 'cloud'],
      ['terraform-state-list']
    ),
    step(
      3,
      'Failure modes: stale locks, identity breakage and unreviewed drift.',
      [
        'Runner killed mid-apply leaves a stale lock; verify holder, check state integrity, then force-unlock deliberately.',
        'Expired or wrong IAM role causes “permission denied”; verify the effective identity first.',
        'Console hotfixes create drift; if nobody reviews it the next apply silently reverts production.',
        'Never run apply from a laptop; keep break-glass identity audited.',
      ],
      ['lock', 'sts', 'drift', 'alert'],
      ['terraform-state-list', 'aws-sts-get-caller-identity']
    ),
    step(
      4,
      'Runbook: identity → lock → state → plan.',
      [
        'aws sts get-caller-identity: who am I and in which account?',
        'terraform state list to confirm the workspace state is readable and sane.',
        'terraform plan -detailed-exitcode: 0 clean, 1 error, 2 changes (drift).',
        'ansible-playbook --check --diff after infra changes; ansible-vault view for secret issues.',
      ],
      ['ci', 'drift', 'ansible'],
      [
        'aws-sts-get-caller-identity',
        'terraform-state-list',
        'terraform-plan',
        'ansible-playbook',
        'ansible-vault',
      ]
    ),
  ],
  failurePresets: [
    preset(
      'stale-state-lock',
      'Stale state lock',
      ['lock', 'state'],
      'A killed runner left the lock behind: every plan waits on “Error acquiring the state lock” and deployments queue up.',
      'terraform-state-list',
      'err-fs-device-or-resource-busy'
    ),
    preset(
      'iam-auth-fail',
      'IAM auth fail',
      ['sts', 'ci'],
      'The CI role trust policy changed: runs fail with “AccessDenied / permission denied” before any plan output.',
      'aws-sts-get-caller-identity',
      'err-permission-denied'
    ),
    preset(
      'unreviewed-drift',
      'Unreviewed drift',
      ['drift', 'cloud'],
      'A console hotfix changed a security group; the drift alert went to an unwatched channel and the next apply will revert it.',
      'terraform-plan',
      'err-permission-denied'
    ),
  ],
  quiz: [
    quizQ(
      'q28-1',
      'mcq',
      'Which command confirms exactly which AWS identity the pipeline is using?',
      [
        'aws sts get-caller-identity',
        'terraform state list',
        'ansible-vault view secrets.yml',
        'terraform init',
      ],
      0,
      'STS returns the account, user/role ARN and user id of the active credentials. It is the first check for any permission-denied failure.',
      'aws-sts-get-caller-identity'
    ),
    quizQ(
      'q28-2',
      'multi',
      'Which practices make drift detection safe? (select all)',
      [
        'Run scheduled terraform plan -detailed-exitcode against the remote state',
        'Route exit code 2 to a reviewed ticket or approval',
        'Auto-apply any drift immediately',
        'Use read-only credentials and -lock=false for the scan',
      ],
      [0, 1, 3],
      'Detection should never mutate. Auto-apply can erase an emergency fix. Read-only scans do not need to take the write lock.',
      'terraform-plan'
    ),
    quizQ(
      'q28-3',
      'predict',
      'What does the printed 2 mean?',
      [
        'Succeeded and the diff is non-empty (changes or drift present)',
        'The plan errored',
        'No changes',
        'The state lock timed out',
      ],
      0,
      '-detailed-exitcode returns 0 for no changes, 1 for error and 2 for a successful plan with changes, perfect for scheduled drift jobs.',
      'terraform-plan',
      '$ terraform plan -detailed-exitcode; echo $?\n...\nPlan: 0 to add, 1 to change, 0 to destroy.\n2'
    ),
    quizQ(
      'q28-4',
      'fix',
      'A production password is committed in plaintext in group_vars. Pick the fix.',
      [
        'Encrypt it with ansible-vault and supply the vault password from the CI secret store at run time',
        'Rename the variable to something less obvious',
        'Move the file to a different folder in the same repo',
        'Base64-encode the value',
      ],
      0,
      'ansible-vault encrypts at rest with a key not stored in the repo. Base64 and renaming are not protection.',
      'ansible-vault',
      '# group_vars/prod.yml\ndb_password: hunter2'
    ),
  ],
  interviewQuestions: [
    ask(
      'i28-1',
      'State locking',
      'How should Terraform state locking work for 300 workspaces and many CI runners?',
      'Strong consistency, per-workspace keys and stale lock handling.',
      'Use a backend with atomic conditional writes (DynamoDB conditional put or etcd lease) with one lock per workspace, so teams never contend. Locks carry holder metadata and a TTL/heartbeat for visibility. Stale locks are resolved by verifying the holder is dead and the state version is intact before a deliberate force-unlock, audited.',
      'What if two applies still race? Require saved plans bound to a state serial, so an apply of a stale plan fails closed.'
    ),
    ask(
      'i28-2',
      'Drift detection',
      'Design scheduled drift detection that teams actually act on.',
      'Signal quality, ownership and remediation policy.',
      'Run read-only plans on a schedule with jitter, classify drift by resource risk (security groups/IAM high, tags low), and open tickets owned by the workspace team with SLA. Remediation is reconcile-to-code by default; for intentional changes the PR updates code. Track drift age as a KPI and block unrelated applies on high-risk unresolved drift.',
      'How do you avoid noise from provider-computed attributes? Ignore lists reviewed in code and provider version pinning.'
    ),
    ask(
      'i28-3',
      'Secrets',
      'Where should secrets live in an IaC + Ansible pipeline?',
      'At rest, in transit and in logs.',
      'Secrets live in a vault/KMS-backed store and are fetched with short-lived, scoped identity at run time. ansible-vault protects repo-resident variables, but the vault password itself comes from the CI secret store. Mark outputs sensitive, avoid secrets in state where possible (use references), encrypt the state bucket and restrict who can read it.',
      'State often contains secrets. How do you limit exposure? Per-layer state, encrypted bucket with tight IAM, and audit reads.'
    ),
    ask(
      'i28-4',
      'Identity & blast radius',
      'How do you structure IAM for plan vs apply across multiple clouds?',
      'Least privilege and separation of duties.',
      'Plan runs use read-only roles available to PRs; apply uses a separate, tightly-scoped role assumed only from the protected branch pipeline via OIDC. Each cloud/account has its own role, and every run first verifies the effective identity (aws sts get-caller-identity or equivalent) and fails if it is not the expected principal.',
      'What about emergency changes? A time-boxed, approved break-glass role with full session logging, followed by a mandatory code reconciliation PR.'
    ),
  ],
};

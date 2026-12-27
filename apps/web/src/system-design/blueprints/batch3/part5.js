import { node, edge, step, preset, quizQ, ask } from './helpers';

/* ───────────────────────── #29 Zero-Trust SSH Bastion & Session Audit ───────────────────────── */

export const DESIGN_29 = {
  id: 'sd-29',
  number: 29,
  pill: 'SSH CA · ProxyJump · Audit',
  title: 'Zero-Trust SSH Bastion & Session Audit',
  subtitle:
    'Short-lived SSH certificates, ProxyJump multiplexing, autossh tunnel resilience and private-key / host-key hygiene with recorded sessions.',
  category: 'Security & Access',
  difficulty: 'Senior',
  sloP99Ms: 250,
  availability: '99.99%',
  baseQps: 1500,
  visualizerKey: 'sshDag',
  nodes: [
    node('eng', 'Engineer Laptop (ssh-agent)', 'client', 0, 170, 15, 100000, {
      c: ['ssh', 'ssh-agent', 'ssh-add', 'chmod'],
      e: ['err-ssh-unprotected-private-key-file', 'err-ssh-permission-denied-publickey'],
      v: ['sshDag'],
    }),
    node('idp', 'IdP + MFA', 'external', 230, 40, 90, 3000, {
      c: ['ssh-keygen'],
      v: ['permissions'],
    }),
    node('ca', 'SSH CA (cert issuer)', 'control', 460, 40, 20, 2000, {
      c: ['ssh-keygen'],
      v: ['sshDag'],
    }),
    node('lb', 'NLB :22 (health-checked)', 'edge', 230, 200, 2, 50000, {
      c: ['ssh'],
      v: ['networking'],
    }),
    node('bastion', 'Bastion Fleet (sshd)', 'gateway', 460, 200, 25, 4000, {
      c: ['sshd', 'ssh', 'ssh-keygen'],
      e: ['err-ssh-permission-denied-publickey'],
      t: ['secure-ssh-server'],
      v: ['sshDag'],
    }),
    node('mux', 'ControlMaster Multiplexer', 'service', 690, 200, 1, 6000, {
      c: ['ssh'],
      v: ['sshDag'],
    }),
    node('targets', 'Private Hosts (sshd, CA-trusted)', 'service', 920, 200, 60, 12000, {
      c: ['sshd', 'ssh-keygen'],
      e: ['err-ssh-host-key-verification-failed'],
      t: ['secure-ssh-server'],
      v: ['sshDag'],
    }),
    node('recorder', 'Session Recorder (pty tee)', 'observability', 690, 330, 5, 3000, {
      c: ['ssh'],
      v: ['sshDag'],
    }),
    node('audit', 'Audit Store (WORM)', 'storage', 920, 330, 20, 5000, {
      c: ['ssh-keygen'],
      v: ['storageDag'],
    }),
    node('tunnel', 'autossh Tunnel Supervisor', 'worker', 230, 360, 8, 800, {
      c: ['autossh', 'ssh'],
      t: ['keep-an-ssh-tunnel-alive'],
      v: ['sshDag'],
    }),
  ],
  edges: [
    edge('eng', 'idp', 'OIDC + WebAuthn (login, not per-session)', 90, 'block', false),
    edge('idp', 'ca', 'signed token → cert (8 h TTL)', 15, 'reject', false),
    edge('eng', 'lb', 'TCP/22', 10, 'shed'),
    edge('lb', 'bastion', 'TCP/22', 1, 'queue'),
    edge('bastion', 'mux', 'unix control socket', 0.2, 'none'),
    edge('mux', 'targets', 'ProxyJump (-J)', 6, 'queue'),
    edge('bastion', 'recorder', 'pty tee', 1, 'drop', false),
    edge('recorder', 'audit', 'batched upload', 20, 'buffer', false),
    edge('tunnel', 'bastion', 'ssh -N -L / -R (keepalive)', 5, 'retry', false),
  ],
  buildSteps: [
    step(
      0,
      'Bastion traffic is low volume but high consequence: size for handshake cost, not bandwidth.',
      [
        '1.5k new sessions/s at peak; each public-key/cert handshake ≈ 2–3 ms CPU on the bastion.',
        'Budget: LB 2 + bastion auth 25 + mux 1 + target hop 60 ≈ 100 ms; SLO p99 250 ms for session establishment.',
        'Credentials live ≤ 8 h (cert TTL) so revocation is mostly expiry.',
        'Audit completeness target: 100% of sessions have a recording or an explicit denial.',
      ],
      ['eng', 'bastion', 'targets'],
      ['ssh']
    ),
    step(
      1,
      'Engineer authenticates to the IdP with MFA, gets a short-lived SSH certificate, and reaches private hosts only through the bastion.',
      [
        'SSH CA signs the engineer’s public key with principals and a TTL; no long-lived keys on laptops.',
        'sshd on bastion and targets trusts only the CA (TrustedUserCAKeys) and hardens ciphers/auth methods.',
        'ProxyJump keeps the private key local; avoid agent forwarding to the bastion.',
        'Every session is recorded and shipped to a write-once audit store.',
      ],
      ['idp', 'ca', 'lb', 'bastion', 'mux', 'targets', 'recorder', 'audit'],
      ['ssh-keygen', 'sshd', 'ssh']
    ),
    step(
      2,
      'Scale with stateless bastions behind an NLB; multiplex connections to cut handshake load.',
      [
        'ControlMaster/ControlPersist reuses one authenticated bastion connection for many hops.',
        'Bastions per region; each target host reachable only from its regional bastion CIDR.',
        'autossh supervises long-lived tunnels with ServerAliveInterval so dead links reconnect automatically.',
        'CA signing is rate-limited per user and audited.',
      ],
      ['lb', 'bastion', 'mux', 'tunnel'],
      ['autossh', 'ssh']
    ),
    step(
      3,
      'Failure modes are mostly hygiene: key modes, host keys and agent state.',
      [
        'A private key readable by others (0644) is ignored by ssh: fix with chmod 600.',
        'Host-key rotation (rebuilt hosts) trips strict checking; distribute known_hosts via the CA (@cert-authority) rather than disabling checks.',
        'Agent socket dies after sleep/network change: sessions fail with permission denied (publickey).',
        'Bastion outage must be survivable: N+1 across zones and a documented break-glass path.',
      ],
      ['eng', 'targets', 'tunnel'],
      ['chmod', 'ssh-keygen', 'ssh-add']
    ),
    step(
      4,
      'Runbook: client → agent → bastion → target.',
      [
        'ssh -vvv -J bastion app01 shows which key/cert is offered and where it is rejected.',
        'ssh-add -l verifies the agent holds a valid, unexpired certificate; ssh-keygen -L -f id-cert.pub prints validity.',
        'sshd -T on the server prints the effective configuration; journal shows the auth failure reason.',
        'ssh-keygen -R host removes a stale known_hosts entry only after verifying the rotation was authorized.',
      ],
      ['eng', 'bastion'],
      ['ssh', 'ssh-add', 'ssh-keygen', 'sshd', 'ssh-agent', 'autossh', 'chmod']
    ),
  ],
  failurePresets: [
    preset(
      'key-mode-0644',
      'Key mode 0644',
      ['eng', 'bastion'],
      'The private key has mode 0644: ssh prints “UNPROTECTED PRIVATE KEY FILE” and ignores it, so sessions fail to authenticate.',
      'chmod',
      'err-ssh-unprotected-private-key-file'
    ),
    preset(
      'host-key-rotation',
      'Host-key rotation',
      ['targets', 'lb'],
      'The fleet was rebuilt behind the same names: clients see “REMOTE HOST IDENTIFICATION HAS CHANGED” and strict checking blocks every session.',
      'ssh-keygen',
      'err-ssh-host-key-verification-failed'
    ),
    preset(
      'agent-socket-drop',
      'Agent socket drop',
      ['eng', 'tunnel'],
      'After laptop sleep SSH_AUTH_SOCK points to a dead agent: ProxyJump fails with permission denied (publickey) and autossh tunnels flap.',
      'ssh-add',
      'err-ssh-permission-denied-publickey'
    ),
  ],
  quiz: [
    quizQ(
      'q29-1',
      'mcq',
      'ssh prints “UNPROTECTED PRIVATE KEY FILE!”. What is the correct fix?',
      [
        'chmod 600 ~/.ssh/id_ed25519',
        'chmod 777 ~/.ssh/id_ed25519',
        'ssh -o StrictHostKeyChecking=no',
        'rm -rf ~/.ssh',
      ],
      0,
      'OpenSSH refuses private keys accessible by group/others. Mode 600 (owner read/write) is required; 777 makes it worse and disabling host checks is unrelated.',
      'chmod'
    ),
    quizQ(
      'q29-2',
      'multi',
      'What makes a bastion setup genuinely zero-trust? (select all)',
      [
        'Short-lived certificates issued only after MFA',
        'Targets trust the SSH CA (TrustedUserCAKeys) instead of static authorized_keys',
        'One shared bastion account with a team key',
        'Every session recorded into an append-only audit store',
      ],
      [0, 1, 3],
      'Identity-bound, expiring credentials, central trust anchors and non-repudiable audit are the pillars. Shared accounts destroy attribution.',
      'ssh-keygen'
    ),
    quizQ(
      'q29-3',
      'predict',
      'How does the second ssh -J bastion invocation behave?',
      [
        'It reuses the existing authenticated master connection to the bastion, with no new handshake or MFA prompt',
        'It prompts for MFA again every time',
        'It fails because the ControlPath is busy',
        'It disables ProxyJump',
      ],
      0,
      'With ControlMaster auto and ControlPersist, later invocations attach to the persistent master socket, saving handshake time and load.',
      'ssh',
      'Host bastion\n  ControlMaster auto\n  ControlPath ~/.ssh/cm-%r@%h:%p\n  ControlPersist 10m\n$ ssh -J bastion app01 hostname   # first\n$ ssh -J bastion app02 hostname   # 3 s later'
    ),
    quizQ(
      'q29-4',
      'fix',
      'ProxyJump fails with “Permission denied (publickey)” after waking the laptop. Pick the fix.',
      [
        'Restore the agent (eval "$(ssh-agent -s)") and ssh-add the key or certificate',
        'Enable PasswordAuthentication on the bastion',
        'chmod 777 ~/.ssh',
        'Disable host key checking',
      ],
      0,
      'The agent socket is gone, so no identity is offered. Re-establish the agent and load the credential; never weaken server auth to compensate.',
      'ssh-add',
      '$ ssh -J bastion app01\nPermission denied (publickey).\n$ ssh-add -l\nCould not open a connection to your authentication agent.'
    ),
  ],
  interviewQuestions: [
    ask(
      'i29-1',
      'Short-lived credentials',
      'Why SSH certificates instead of distributing public keys?',
      'Think revocation, onboarding, audit and blast radius.',
      'Certificates are signed by a CA, bound to an identity and a TTL, so access expires automatically and there are no authorized_keys files to sprawl or revoke. Principals map to roles; servers trust only the CA. The cost is a highly available, audited issuer, so keep the CA key in an HSM/KMS and rate-limit signing.',
      'What if the CA is down? Allow already-issued certs to work until expiry, and keep a break-glass path with tight audit.'
    ),
    ask(
      'i29-2',
      'Jump host design',
      'ProxyJump or agent forwarding? Which would you allow?',
      'Where does the private key material end up?',
      'ProxyJump tunnels the TCP stream through the bastion while authentication to the target happens end-to-end from the client; the bastion never sees credentials. Agent forwarding exposes the agent socket to anyone with root on the bastion. Prefer ProxyJump (+ControlMaster) and disallow forwarding by default.',
      'What about auditing if the bastion cannot see inside the end-to-end session? Record on the target (auditd/session logging) or use a recording proxy that terminates SSH.'
    ),
    ask(
      'i29-3',
      'Resilience',
      'How do you keep a long-lived SSH tunnel alive across flaky networks?',
      'Keepalives, supervision and idempotent reconnect.',
      'Set ServerAliveInterval/CountMax so dead peers are detected quickly, run the tunnel under autossh (or a systemd unit with Restart=always) with a monitoring port, use ExitOnForwardFailure so partial setups die, and make the reverse side tolerate reconnects. Alert on flap rate.',
      'How do you avoid thundering reconnects? Jittered backoff and per-client rate limits at the bastion.'
    ),
    ask(
      'i29-4',
      'Host-key hygiene',
      'How do you handle host key changes without telling people to disable StrictHostKeyChecking?',
      'Trust should be anchored, not trusted-on-first-use.',
      'Sign host keys with a host CA and publish @cert-authority in a managed known_hosts, so rebuilt hosts present valid certificates and clients never see a mismatch. For legacy hosts, rotate with a controlled ssh-keygen -R plus verification of the new fingerprint via an out-of-band channel.',
      'What if a mismatch is a real MITM? A mismatch outside a declared rotation window pages security and blocks automation.'
    ),
  ],
};

/* ───────────────────────── #30 Distributed Lock Service & Leader Election ───────────────────────── */

export const DESIGN_30 = {
  id: 'sd-30',
  number: 30,
  pill: 'Leases · Fencing · Orphans',
  title: 'Distributed Lock Service & Leader Election',
  subtitle:
    'Quorum leases, fencing tokens, split-brain prevention, process-group cleanup and orphan reparenting under load.',
  category: 'Consensus & OS Internals',
  difficulty: 'Staff',
  sloP99Ms: 40,
  availability: '99.99%',
  baseQps: 20000,
  visualizerKey: 'kernel',
  nodes: [
    node('clients', 'Lock Clients', 'client', 0, 170, 3, 500000, { c: ['ps'], v: ['kernel'] }),
    node('api', 'Lock API (gRPC)', 'gateway', 230, 170, 3, 80000, {
      c: ['ps', 'lsof'],
      v: ['kernel'],
    }),
    node('leader', 'Raft Leader', 'service', 460, 170, 4, 60000, {
      c: ['ps', 'pstree', 'kill'],
      e: ['err-fs-device-or-resource-busy'],
      v: ['kernel'],
    }),
    node('f1', 'Follower A', 'service', 690, 0, 6, 40000, { c: ['ps', 'sysctl'], v: ['kernel'] }),
    node('f2', 'Follower B', 'service', 690, 90, 6, 40000, { c: ['ps', 'sysctl'], v: ['kernel'] }),
    node('wal', 'WAL + fsync (NVMe)', 'storage', 690, 180, 5, 30000, {
      c: ['lsof', 'sysctl'],
      e: ['err-fs-device-or-resource-busy'],
      v: ['storageDag'],
    }),
    node('lease', 'Lease Manager (TTL + fencing token)', 'service', 690, 270, 3, 25000, {
      c: ['ps', 'kill', 'pkill'],
      v: ['kernel'],
    }),
    node('fence', 'Fencing-Token Verifier', 'service', 920, 270, 3, 50000, {
      c: ['lsof'],
      v: ['kernel'],
    }),
    node('reaper', 'Process-Group Reaper', 'worker', 920, 380, 50, 2000, {
      c: ['pkill', 'kill', 'pstree', 'ps', 'lsof'],
      e: ['err-fs-device-or-resource-busy'],
      t: ['kill-process-group', 'orphan-reparenting'],
      v: ['kernel'],
    }),
    node('clock', 'Clock Sync (chrony)', 'control', 230, 330, 1, 5000, {
      c: ['sysctl'],
      v: ['kernel'],
    }),
  ],
  edges: [
    edge('clients', 'api', 'gRPC', 1, 'shed'),
    edge('api', 'leader', 'gRPC (forward)', 1, 'queue'),
    edge('leader', 'f1', 'AppendEntries', 1.5, 'block'),
    edge('leader', 'f2', 'AppendEntries', 1.5, 'block'),
    edge('leader', 'wal', 'fsync', 3, 'block'),
    edge('leader', 'lease', 'grant / renew', 2, 'reject'),
    edge('lease', 'fence', 'monotonic token', 2, 'reject'),
    edge('lease', 'reaper', 'expiry event', 5, 'queue', false),
    edge('clock', 'leader', 'time source', 1, 'none', false),
  ],
  buildSteps: [
    step(
      0,
      'A lock service is correctness first: the latency budget is the cost of a quorum round trip plus one fsync.',
      [
        '20k lock ops/s; each needs majority replication (1 RTT ≈ 1.5 ms in-AZ) and a WAL fsync (≈ 3–5 ms on NVMe).',
        'Budget: client 3 + API 3 + leader 4 + replicate 6 + lease 3 + fence 3 ≈ 25 ms; SLO p99 40 ms.',
        'Lease TTL 10 s with renewal at TTL/3; election timeout 1–2 s with randomization.',
        'Safety bound: max clock drift × TTL must be < lease safety margin.',
      ],
      ['clients', 'leader', 'wal'],
      ['sysctl']
    ),
    step(
      1,
      'Raft-style replicated log elects a leader; the leader grants leases with monotonically increasing fencing tokens.',
      [
        'Writes commit after a majority of 3 or 5 voters acknowledge and fsync.',
        'Lease manager returns (lock, owner, expiry, fencing_token); token is the log index of the grant.',
        'Protected resources verify the token and reject lower ones, which is the only real defense against paused clients.',
        'Reaper terminates local work whose lease expired.',
      ],
      ['api', 'leader', 'f1', 'f2', 'wal', 'lease', 'fence', 'reaper'],
      ['ps', 'pstree']
    ),
    step(
      2,
      'Scale reads with followers (stale-ok) and shard locks across independent Raft groups.',
      [
        'Shard keyspace into groups of 3–5 nodes; groups are placed across AZs.',
        'Linearizable lock operations go through the leader; watches can be served by followers.',
        'Heartbeat batching and WAL group commit keep per-op fsync cost bounded under load.',
        'Tune the kernel for long-lived connections (sysctl keepalive, backlog) and file descriptors.',
      ],
      ['leader', 'f1', 'f2', 'wal'],
      ['sysctl', 'lsof']
    ),
    step(
      3,
      'Split-brain, leaks and clock skew are the three classical killers.',
      [
        'Partition: the old leader serves until it notices; quorum + step-down on lost heartbeat and fencing bound the damage.',
        'Process leak: holder crashed, children survive as orphans; kill the whole process group, not one PID.',
        'Clock skew: leases appear expired early/late; use monotonic clocks locally and rely on quorum, not wall time, for safety.',
        'A new leader must not start work while orphans still hold files/devices ("resource busy").',
      ],
      ['leader', 'lease', 'reaper', 'clock'],
      ['kill', 'pkill', 'lsof']
    ),
    step(
      4,
      'Runbook: find who holds what, and clean up deliberately.',
      [
        'ps -eo pid,ppid,pgid,stat,cmd and pstree -p show orphans (PPID 1) and process groups.',
        'lsof +D /path or lsof -p PID finds who holds a busy resource.',
        'kill -TERM -- -PGID then kill -KILL -- -PGID after a grace period; pkill -g for scripted cleanup.',
        'sysctl net.ipv4.tcp_keepalive_time and friends to verify dead-peer detection.',
      ],
      ['reaper', 'leader'],
      ['ps', 'pstree', 'lsof', 'kill', 'pkill', 'sysctl']
    ),
  ],
  failurePresets: [
    preset(
      'lease-split-brain',
      'Lease split-brain',
      ['leader', 'f1', 'f2'],
      'A partition isolates the old leader; two holders believe they own the lock and the downstream accepts stale writes without fencing.',
      'kill',
      'err-net-connection-refused'
    ),
    preset(
      'zombie-group-leak',
      'Zombie group leak',
      ['reaper', 'lease'],
      'Workers that lost their lease keep running as orphans under PID 1 and still hold files, so the new owner hits “device or resource busy”.',
      'lsof',
      'err-fs-device-or-resource-busy'
    ),
    preset(
      'clock-skew-stall',
      'Clock skew stall',
      ['clock', 'leader'],
      'NTP steps the clock backwards: leases appear expired early, renewals are rejected and the leader repeatedly steps down.',
      'sysctl',
      'err-net-empty-reply-from-server'
    ),
  ],
  quiz: [
    quizQ(
      'q30-1',
      'mcq',
      'Why are fencing tokens required even when you already have leases?',
      [
        'A paused or partitioned old holder can still write after its lease expired; the resource must reject lower tokens',
        'They encrypt lock traffic',
        'They make consensus faster',
        'They remove the need for fsync',
      ],
      0,
      'Leases are time-based and a process can pause (GC, VM stall) past expiry. Only a monotonically increasing token validated by the protected resource makes stale holders harmless.',
      'ps'
    ),
    quizQ(
      'q30-2',
      'multi',
      'Which commands help find who holds a busy resource and what is orphaned? (select all)',
      [
        'lsof +D /mnt/data',
        'pstree -p',
        'pkill -9 -f . (kill everything matching anything)',
        'ps -eo pid,ppid,pgid,stat,cmd',
      ],
      [0, 1, 3],
      'lsof reveals file holders, pstree and ps show parents, groups and state. Mass-killing is reckless and does not explain anything.',
      'lsof'
    ),
    quizQ(
      'q30-3',
      'predict',
      'What does PPID 1 tell you?',
      [
        'The worker was orphaned and reparented to init/a subreaper when its parent died, but it is still running in the old process group',
        'The worker is a kernel thread',
        'The worker holds the newest fencing token',
        'The worker is a zombie',
      ],
      0,
      'When a parent exits, the kernel reparents its children to PID 1 (or the nearest subreaper). They keep running and keep their PGID.',
      'ps',
      '$ kill -9 4100   # supervisor\n$ ps -o pid,ppid,pgid,cmd -p 4120\n  PID  PPID  PGID CMD\n 4120     1  4100 worker --lease=jobs'
    ),
    quizQ(
      'q30-4',
      'fix',
      'Killing the supervisor leaves its workers running. Pick the correct cleanup.',
      [
        'kill -TERM -- -4100, then kill -KILL -- -4100 after a grace period (signal the whole process group)',
        'kill -9 each PID guessed from ps output',
        'Reboot the host',
        'Increase pid_max with sysctl',
      ],
      0,
      'A negative PID targets the entire process group, so every child receives the signal. Escalate TERM → KILL after a grace period to allow clean release of locks.',
      'kill',
      '$ kill 4100\n$ pstree -p 4100\nworker(4120)  worker(4121)  worker(4122)   # still running'
    ),
  ],
  interviewQuestions: [
    ask(
      'i30-1',
      'Quorum leases',
      'Explain how leader election and leases interact, and what guarantees you get.',
      'Elections give you one leader per term; leases give clients bounded ownership.',
      'Raft elects at most one leader per term via majority votes. The leader grants leases through the replicated log, so a lease is committed state. Followers will not elect a new leader (and the old leader steps down) after missing heartbeats, bounding how long two leaders can believe they are in charge to roughly the election timeout plus clock drift allowance.',
      'Is that enough for mutual exclusion on an external resource? No, add fencing tokens at the resource, because pauses can exceed any TTL.'
    ),
    ask(
      'i30-2',
      'Fencing tokens',
      'A client holds a lock, GC-pauses for 20 s, and wakes up writing to storage. How do you stop corruption?',
      'The lock service cannot stop a paused process; the resource must.',
      'Every grant returns a monotonically increasing token. The storage layer remembers the highest token seen per resource and rejects writes with lower tokens. The resumed client’s writes fail, it learns it lost the lease on its next renew, and it must abort. Designs without resource-side checks rely on timing assumptions and are unsafe.',
      'What if the resource cannot validate tokens? Interpose a small gateway that does, or use conditional writes (compare-and-swap on a version).'
    ),
    ask(
      'i30-3',
      'Clock skew',
      'How do you stay safe when clocks drift or step backwards?',
      'Separate safety from liveness.',
      'Safety must not depend on synchronized wall clocks: use quorum commits and terms for correctness, monotonic clocks for local timers, and conservative lease margins for liveness. Monitor offset (chrony) and alert before skew approaches the margin; refuse to serve leases if the local clock is unsynchronized.',
      'Why not use TrueTime-style bounds? They give tight bounds with specialized hardware; otherwise assume wide bounds and design for them.'
    ),
    ask(
      'i30-4',
      'Process cleanup',
      'When a lease is lost, how do you ensure the old owner’s processes are really gone?',
      'Process groups, signals, and the reparenting rules.',
      'Run work in its own process group/session (or cgroup). On lease loss send SIGTERM to the whole group (kill -- -PGID), wait a grace period, then SIGKILL. Children of a dead parent are reparented to PID 1 or a subreaper and keep running, so identify them via PGID and cgroup. Verify the resource is free with lsof before the new owner starts.',
      'What about processes that call setsid and escape the group? Use cgroups (or a PID namespace) as the containment boundary.'
    ),
  ],
};

export const keepAnSshTunnelAlive = {
  engine: 'topology',
  slug: 'keep-an-ssh-tunnel-alive',
  title: 'Keep an SSH Tunnel Alive',
  subtitle:
    'Wrap a localhost-bound SSH tunnel in autossh and systemd so it survives NAT drops and reboots.',
  category: 'ssh',
  zones: [
    { id: 'local', title: 'Local Workstation / Host' },
    { id: 'network', title: 'Untrusted Network / NAT' },
    { id: 'remote', title: 'Remote Server (203.0.113.10)' },
  ],
  nodes: [
    {
      id: 'local-client',
      zoneId: 'local',
      label: 'Local App / psql',
      port: '127.0.0.1:15432',
      risk: 'safe',
      command: 'psql -h 127.0.0.1 -p 15432 -U appuser mydb -c "SELECT inet_server_addr(), now();"',
      output:
        ' inet_server_addr |              now\n------------------+-------------------------------\n 127.0.0.1        | 2026-12-06 22:15:02.114+00\n(1 row)',
      explanation:
        'Connects to local loopback `127.0.0.1:15432` as if PostgreSQL were local; binding strictly to `127.0.0.1` keeps the tunnel private to your host.',
      whatToLookFor:
        'Use `-h 127.0.0.1` (not `localhost`, which can make `psql` try a local Unix socket file) and verify a query returns rows cleanly.',
    },
    {
      id: 'systemd-autossh',
      zoneId: 'local',
      label: 'systemd + autossh',
      port: 'db-tunnel.service',
      risk: 'caution',
      command:
        'systemctl --user daemon-reload && systemctl --user enable --now db-tunnel.service && systemctl --user status db-tunnel.service --no-pager',
      output:
        '● db-tunnel.service - Persistent SSH Tunnel to Remote DB\n     Loaded: loaded (/home/alex/.config/systemd/user/db-tunnel.service; enabled)\n     Active: active (running) since Sun 2026-12-06 22:10:04 IST; 5min ago\n   Main PID: 29412 (autossh)\n      Tasks: 2 (limit: 9412)',
      explanation:
        'Runs `autossh` under systemd with `Environment="AUTOSSH_GATETIME=0"` and `Restart=always` so it retries even if networking is not ready at boot.',
      whatToLookFor:
        'Confirm `Active: active (running)` and `Tasks: 2` (both `autossh` supervisor + child `ssh` process). If it loops in `activating`, inspect `journalctl --user -u db-tunnel.service`.',
    },
    {
      id: 'nat-firewall',
      zoneId: 'network',
      label: 'NAT / Firewall',
      port: 'TCP 22 only',
      risk: 'safe',
      command:
        'ssh -N -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -L 127.0.0.1:15432:127.0.0.1:5432 tunneluser@203.0.113.10',
      output:
        '(Encrypted keepalive sent every 30s -> resets NAT state table; disconnects cleanly after 90s dead link so autossh reconnects)',
      explanation:
        'Stateful NAT routers silently expire idle TCP sessions. `ServerAliveInterval=30` keeps the session fresh and detects dead links cleanly.',
      whatToLookFor:
        'Testing with `-o BatchMode=yes` upfront guarantees zero interactive passphrase or host-key prompts that would otherwise hang a background systemd unit.',
    },
    {
      id: 'remote-sshd',
      zoneId: 'remote',
      label: 'OpenSSH sshd',
      port: 'Port 22',
      risk: 'safe',
      command: "sudo ss -tulpn 'sport = :22 or sport = :5432'",
      output:
        'tcp  LISTEN 0  128  0.0.0.0:22      0.0.0.0:*  users:(("sshd",pid=912,fd=3))\ntcp  LISTEN 0  244  127.0.0.1:5432  0.0.0.0:*  users:(("postgres",pid=1104,fd=6))',
      explanation:
        'Terminates the encrypted SSH channel on port 22 and forwards decrypted packets internally to `127.0.0.1:5432` without opening port 5432 in the firewall.',
      whatToLookFor:
        'Verify `postgres` is bound strictly to `127.0.0.1:5432` (never `0.0.0.0:5432`) and `AllowTcpForwarding yes` is enabled in `/etc/ssh/sshd_config`.',
    },
    {
      id: 'remote-db',
      zoneId: 'remote',
      label: 'PostgreSQL DB',
      port: '127.0.0.1:5432',
      risk: 'safe',
      command: 'sudo -u postgres pg_isready -h 127.0.0.1 -p 5432',
      output: '127.0.0.1:5432 - accepting connections',
      explanation:
        'Remains completely unreachable from the public internet while serving authorized tunneled clients cleanly.',
      whatToLookFor:
        '`accepting connections` confirms any connection error is in the tunnel or `pg_hba.conf`, not a stopped database.',
    },
  ],
  flows: [
    {
      id: 'flow-autossh-tunnel',
      from: '127.0.0.1:15432',
      to: 'Remote 127.0.0.1:5432',
      protocol: 'autossh -M 0 · SSH -L',
      label: 'Encrypted Persistent Local Forward',
      risk: 'caution',
      command:
        'AUTOSSH_GATETIME=0 autossh -M 0 -N -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -i ~/.ssh/id_ed25519_tunnel -L 127.0.0.1:15432:127.0.0.1:5432 tunneluser@203.0.113.10',
      output:
        '(autossh disables legacy -M echo ports and relies on OpenSSH ServerAliveInterval to tear down and rebuild dropped tunnels automatically)',
      explanation:
        'Disabling `-M 0` avoids needing extra monitoring ports while `ExitOnForwardFailure=yes` ensures `autossh` retries cleanly if the local port was temporarily busy.',
      whatToLookFor:
        'Verify `ss -tlnp | grep 15432` shows `127.0.0.1:15432` owned by `ssh`—never `0.0.0.0:15432`.',
    },
  ],
};

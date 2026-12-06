export const sshLocalVsReverseVsSocks = {
  engine: 'topology',
  slug: 'ssh-local-vs-reverse-vs-socks',
  title: 'SSH Tunneling: Local (-L) vs Reverse (-R) vs SOCKS (-D)',
  subtitle:
    'Compare which side listens and where traffic exits across all three SSH forwarding modes.',
  category: 'ssh',
  zones: [
    { id: 'laptop', title: 'Your Laptop (SSH Client)' },
    { id: 'bastion', title: 'Remote SSH Server' },
    { id: 'targets', title: 'Private / Target Services' },
  ],
  nodes: [
    {
      id: 'laptop-listener',
      zoneId: 'laptop',
      label: 'Local Listener / Dev App',
      port: '127.0.0.1:15432 / :3000 / :1080',
      risk: 'safe',
      command: 'ss -tlnp | grep -E "15432|3000|1080"',
      output:
        'LISTEN 0  128  127.0.0.1:15432  0.0.0.0:*  users:(("ssh",pid=14012,fd=4))\nLISTEN 0  511  127.0.0.1:3000   0.0.0.0:*  users:(("node",pid=14098,fd=21))\nLISTEN 0  128  127.0.0.1:1080   0.0.0.0:*  users:(("ssh",pid=14120,fd=5))',
      explanation:
        'With `-L` and `-D`, your local `ssh` process opens the listening port. With `-R`, your local dev app listens on `:3000` while the *remote* server opens the listening port.',
      whatToLookFor:
        'Confirm every local tunnel listener binds `127.0.0.1` so other devices on public Wi-Fi cannot connect to your forwarded database or SOCKS proxy.',
    },
    {
      id: 'ssh-server',
      zoneId: 'bastion',
      label: 'Remote sshd Relay',
      port: 'TCP 22',
      risk: 'safe',
      command: 'ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=60 alex@203.0.113.10',
      output:
        '(Single outbound TCP 22 connection carries -L, -R, and -D multiplexed streams simultaneously)',
      explanation:
        'All three forwarding modes ride inside one encrypted outbound SSH connection initiated from your laptop.',
      whatToLookFor:
        'If a tunnel silently fails to bind, add `-v` and look for `administratively prohibited` (meaning `AllowTcpForwarding no` is set on the remote server).',
    },
    {
      id: 'private-vpc',
      zoneId: 'targets',
      label: 'Internal DB / Web / Internet',
      port: 'db.internal:5432 / :443',
      risk: 'safe',
      command: 'curl -sS --socks5-hostname 127.0.0.1:1080 https://internal.corp/health',
      output: '{"status":"ok","region":"vpc-private-1"}',
      explanation:
        'Traffic exits from the remote server network perspective, allowing access to private VPC databases and internal DNS names.',
      whatToLookFor:
        'Always use `--socks5-hostname` (not `--socks5`) so private hostnames like `internal.corp` resolve on the remote server instead of failing on your laptop DNS.',
    },
  ],
  flows: [
    {
      id: 'mode-local',
      from: 'Laptop :15432',
      to: 'Remote db.internal:5432',
      protocol: 'ssh -L (Local Forward)',
      label: 'Local Forward (-L): Pull Remote Service to Laptop',
      risk: 'safe',
      command:
        'ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15432:db.internal:5432 alex@203.0.113.10',
      output: 'Local 127.0.0.1:15432 -> [SSH Tunnel] -> 203.0.113.10 -> db.internal:5432',
      explanation:
        'Use `-L` when your laptop needs to reach one specific private database, Redis instance, or dashboard behind a remote SSH server.',
      whatToLookFor:
        'Remember the destination host (`db.internal` or `127.0.0.1`) is resolved *from the remote server*, not from your laptop.',
    },
    {
      id: 'mode-reverse',
      from: 'Remote :9000',
      to: 'Laptop :3000',
      protocol: 'ssh -R (Reverse Forward)',
      label: 'Reverse Forward (-R): Expose Local Dev App Remotely',
      risk: 'caution',
      command:
        'ssh -N -o ExitOnForwardFailure=yes -R 127.0.0.1:9000:127.0.0.1:3000 alex@203.0.113.10',
      output:
        'Remote 127.0.0.1:9000 -> [SSH Tunnel] -> Laptop 127.0.0.1:3000 (your local dev server)',
      explanation:
        'Use `-R` to receive webhooks or let a remote reverse proxy (like Nginx) reach a web app running locally on your laptop.',
      whatToLookFor:
        'On the remote host, test with `curl http://127.0.0.1:9000`—you should see requests appear live in your laptop dev server logs.',
      warning:
        'Keep the remote bind on `127.0.0.1` unless you intentionally configure `GatewayPorts clientspecified` and protect the exposed endpoint with auth/TLS.',
    },
    {
      id: 'mode-socks',
      from: 'Laptop :1080',
      to: 'Any Host via Remote',
      protocol: 'ssh -D (Dynamic SOCKS5)',
      label: 'Dynamic Proxy (-D): Route Any App Through Remote',
      risk: 'safe',
      command: 'ssh -N -o ExitOnForwardFailure=yes -D 127.0.0.1:1080 alex@203.0.113.10',
      output:
        'SOCKS5 proxy listening on 127.0.0.1:1080 -> dynamic forwarding to any host reachable from 203.0.113.10',
      explanation:
        'Use `-D` when you want to browse multiple internal web dashboards or curl arbitrary private endpoints without adding separate `-L` rules for every port.',
      whatToLookFor:
        'Verify your traffic routes through the remote server by comparing `curl -s https://ifconfig.me` vs `curl -s --socks5-hostname 127.0.0.1:1080 https://ifconfig.me`.',
    },
  ],
};

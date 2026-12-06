export const openAndVerifyAFirewallPort = {
  engine: 'topology',
  slug: 'open-and-verify-a-firewall-port',
  title: 'Open a Firewall Port and Verify It',
  subtitle:
    'Check app bind address, host UFW rules, cloud security group, and external TCP probes.',
  category: 'networking',
  zones: [
    { id: 'external', title: 'External Test Client' },
    { id: 'perimeter', title: 'Host Firewall (UFW)' },
    { id: 'server', title: 'Application Socket' },
  ],
  nodes: [
    {
      id: 'ext-probe',
      zoneId: 'external',
      label: 'nc / nmap Probe',
      port: 'Outbound TCP 8080',
      risk: 'safe',
      command: 'nc -vz -w 3 203.0.113.10 8080',
      output: 'Connection to 203.0.113.10 8080 port [tcp/http-alt] succeeded!',
      explanation:
        'Run this from a *separate* machine outside the server to prove both host UFW and any cloud provider security group allow TCP 8080 end to end.',
      whatToLookFor:
        '`succeeded!` = fully open; `Connection refused` = firewall allowed traffic but nothing is listening on 0.0.0.0:8080; `timed out` = UFW or cloud security group is still dropping packets.',
    },
    {
      id: 'ufw-gate',
      zoneId: 'perimeter',
      label: 'UFW Inbound Rules',
      port: 'Allow 22 & 8080/tcp',
      risk: 'destructive',
      command: 'sudo ufw status numbered && sudo ufw allow 8080/tcp && sudo ufw status verbose',
      output:
        'Status: active\nLogging: on (low)\nDefault: deny (incoming), allow (outgoing), disabled (routed)\n\n     To                         Action      From\n     --                         ------      ----\n[ 1] OpenSSH                    ALLOW IN    Anywhere\n[ 2] 8080/tcp                   ALLOW IN    Anywhere',
      explanation:
        'Inspects numbered rules first, opens only TCP port `8080` (or restrict by subnet: `sudo ufw allow from 203.0.113.0/24 to any port 8080 proto tcp`), and verifies the default-deny policy.',
      whatToLookFor:
        'Confirm `Status: active`, `Default: deny (incoming)`, and rule `[1] OpenSSH ALLOW IN` are all present alongside `[2] 8080/tcp`.',
      warning:
        'Always verify OpenSSH (or your custom SSH port) is allowed BEFORE running `sudo ufw enable`, or you will lock yourself out immediately.',
    },
    {
      id: 'app-socket',
      zoneId: 'server',
      label: 'App Listener Socket',
      port: '0.0.0.0:8080 (NOT 127.0.0.1)',
      risk: 'safe',
      command: "sudo ss -tulpn 'sport = :8080'",
      output:
        'Netid  State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process\ntcp    LISTEN  0       511     0.0.0.0:8080        0.0.0.0:*          users:(("node",pid=8112,fd=19))',
      explanation:
        'Verifies the application itself is bound to all interfaces (`0.0.0.0` or `*`) rather than loopback-only `127.0.0.1`.',
      whatToLookFor:
        'If Local Address shows `127.0.0.1:8080`, opening UFW will never make it externally reachable—update the app bind host to `0.0.0.0` or front it with Nginx.',
    },
  ],
  flows: [
    {
      id: 'tcp-verify',
      from: 'External Client',
      to: 'Server 0.0.0.0:8080',
      protocol: 'TCP SYN -> SYN-ACK',
      label: 'Verify External Exposure With nmap',
      risk: 'caution',
      command: 'nmap -Pn -p 22,80,443,8080,5432 203.0.113.10',
      output:
        'PORT     STATE    SERVICE\n22/tcp   open     ssh\n80/tcp   filtered http\n443/tcp  filtered https\n8080/tcp open     http-proxy\n5432/tcp filtered postgresql',
      explanation:
        'Confirms from outside that port `8080` is `open` while database and unused ports remain `filtered` (dropped by the firewall).',
      whatToLookFor:
        'Verify `8080/tcp open` and `5432/tcp filtered`—if a database port unexpectedly shows `open`, check for a Docker `-p 5432:5432` rule bypassing UFW.',
      warning:
        'Only scan hosts and networks you own or have explicit written authorization to test.',
    },
  ],
};

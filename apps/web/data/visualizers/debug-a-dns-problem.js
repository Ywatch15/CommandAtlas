export const debugADnsProblem = {
  engine: 'decision-tree',
  slug: 'debug-a-dns-problem',
  title: 'Debug a DNS Problem',
  subtitle:
    'Separate local cache, recursive propagation, authoritative zone, and registrar issues.',
  category: 'networking',
  nodes: [
    {
      id: 'dig-compare',
      level: 0,
      label: 'Compare Local vs Public Resolver',
      sublabel: 'dig vs dig @1.1.1.1',
      risk: 'safe',
      command: 'dig +noall +answer example.com A && dig @1.1.1.1 +noall +answer example.com A',
      output:
        ';; Local resolver answer:\nexample.com.            142     IN      A       198.51.100.10\n;; Cloudflare 1.1.1.1 answer:\nexample.com.            300     IN      A       203.0.113.25',
      explanation:
        'Compares your OS/ISP resolver directly against Cloudflare 1.1.1.1, printing both the resolved IP and remaining TTL seconds.',
      whatToLookFor:
        'Different IPs = change is live and your local cache still holds the old record for 142 more seconds; identical old IP or empty answer = check upstream authoritative NS.',
    },
    {
      id: 'flush-local',
      level: 1,
      parentId: 'dig-compare',
      branchCondition: 'Only Local Resolver Stale',
      label: 'Flush Local DNS Cache',
      sublabel: 'resolvectl flush-caches',
      risk: 'caution',
      command:
        'sudo resolvectl flush-caches && resolvectl statistics | grep -i "Current Cache Size"',
      output: 'Current Cache Size: 0',
      explanation:
        'Clears the systemd-resolved stub cache on Linux (on macOS: sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder; on Windows: ipconfig /flushdns).',
      whatToLookFor:
        'Current Cache Size drops to 0 and re-running dig +short example.com immediately returns the new IP (203.0.113.25).',
    },
    {
      id: 'host-authoritative',
      level: 1,
      parentId: 'dig-compare',
      branchCondition: 'Both Return Old IP / NXDOMAIN',
      label: 'Query Authoritative Nameserver',
      sublabel: 'host -t NS && dig @ns',
      risk: 'safe',
      command: 'host -t NS example.com && dig @a.iana-servers.net +noall +answer example.com A',
      output:
        'example.com name server a.iana-servers.net.\nexample.com name server b.iana-servers.net.\nexample.com.            300     IN      A       203.0.113.25',
      explanation:
        'Queries the domain authoritative nameserver directly, bypassing every recursive cache on the internet.',
      whatToLookFor:
        'If the authoritative NS still returns the old IP, your DNS edit was never saved/published at your DNS provider; if it returns the new IP, recursive caches just need the old TTL to expire.',
    },
    {
      id: 'whois-registrar',
      level: 2,
      parentId: 'host-authoritative',
      branchCondition: 'Wrong NS or SERVFAIL',
      label: 'Audit Registrar Delegation & Status',
      sublabel: 'whois example.com',
      risk: 'safe',
      command: 'whois example.com | grep -iE "Name Server|Expiry|Expiration|Status"',
      output:
        'Domain Status: clientHold https://icann.org/epp#clientHold\nName Server: NS1.OLD-PROVIDER.COM\nName Server: NS2.OLD-PROVIDER.COM\nRegistry Expiry Date: 2026-12-01T00:00:00Z',
      explanation:
        'Inspects registrar-level delegation and EPP status codes that DNS queries alone cannot explain.',
      whatToLookFor:
        'clientHold or serverHold suspends DNS resolution completely (usually unpaid renewal or unverified email); mismatched Name Server lines mean your registrar still points to an old DNS host.',
    },
  ],
};

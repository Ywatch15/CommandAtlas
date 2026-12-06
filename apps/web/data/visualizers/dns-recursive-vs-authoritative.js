export const dnsRecursiveVsAuthoritative = {
  engine: 'topology',
  slug: 'dns-recursive-vs-authoritative',
  title: 'DNS Resolution: Stub Cache vs Recursive vs Authoritative',
  subtitle:
    'See which DNS layer answers your query and why stale TTLs linger after a record change.',
  category: 'networking',
  zones: [
    { id: 'stub', title: 'Local OS Cache' },
    { id: 'recursive', title: 'Recursive Resolver (1.1.1.1)' },
    { id: 'auth', title: 'Authoritative Hierarchy' },
  ],
  nodes: [
    {
      id: 'os-stub',
      zoneId: 'stub',
      label: 'hosts + systemd-resolved',
      port: '127.0.0.53:53',
      risk: 'safe',
      command: 'getent ahosts example.com && dig +noall +answer example.com A',
      output:
        '198.51.100.10   STREAM example.com\nexample.com.            48      IN      A       198.51.100.10',
      explanation:
        'Your OS checks `/etc/hosts` first (`getent ahosts` honors `/etc/hosts`, whereas `dig` skips it), then queries the local stub resolver cache (`127.0.0.53`) before hitting the network.',
      whatToLookFor:
        'If `getent ahosts` returns a different IP than `dig`, you have a forgotten override sitting in `/etc/hosts` (or `C:\\Windows\\System32\\drivers\\etc\\hosts`).',
    },
    {
      id: 'pub-resolver',
      zoneId: 'recursive',
      label: 'Public Recursive Resolver',
      port: '1.1.1.1 / 8.8.8.8:53',
      risk: 'safe',
      command:
        'dig @1.1.1.1 +noall +answer example.com A && dig @8.8.8.8 +noall +answer example.com A',
      output:
        'example.com.            299     IN      A       203.0.113.25\nexample.com.            284     IN      A       203.0.113.25',
      explanation:
        'Caches answers globally for up to the record TTL and walks the Root -> TLD -> Authoritative chain automatically whenever an entry expires.',
      whatToLookFor:
        'Watch the middle TTL column (`299`, `284`) count down toward `0`—that exact number of seconds is the maximum time stale caches can linger.',
    },
    {
      id: 'auth-ns',
      zoneId: 'auth',
      label: 'Authoritative Nameserver',
      port: 'ns1.provider.net:53',
      risk: 'safe',
      command:
        'dig +short example.com NS && dig @a.iana-servers.net +noall +answer +comments example.com A',
      output:
        'a.iana-servers.net.\nb.iana-servers.net.\n;; flags: qr aa rd; QUERY: 1, ANSWER: 1\nexample.com.            300     IN      A       203.0.113.25',
      explanation:
        'Holds the source-of-truth DNS zone file and serves fresh updates immediately with zero caching delay.',
      whatToLookFor:
        'Look for the `aa` (Authoritative Answer) flag in `;; flags: qr aa`—if the authoritative server still returns the old IP, the DNS edit was not published.',
    },
  ],
  flows: [
    {
      id: 'flow-dns-trace',
      from: 'Local dig',
      to: 'Root -> TLD -> Authoritative NS',
      protocol: 'Iterative DNS Trace (+trace)',
      label: 'Walk Full DNS Delegation Chain',
      risk: 'safe',
      command: 'dig +trace +nodnssec example.com A',
      output:
        '.                       518400  IN  NS  a.root-servers.net.\ncom.                    172800  IN  NS  a.gtld-servers.net.\nexample.com.            172800  IN  NS  a.iana-servers.net.\nexample.com.            300     IN  A   203.0.113.25',
      explanation:
        'Performs iterative referrals from Root (`.`) -> TLD (`.com`) -> Authoritative NS directly from your machine, exposing any broken delegation hop.',
      whatToLookFor:
        'Verify the `NS` records returned by the `.com` TLD match your intended DNS provider—mismatched TLD delegations cause intermittent resolution failures.',
    },
  ],
};

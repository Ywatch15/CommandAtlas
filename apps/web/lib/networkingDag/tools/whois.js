export const meta = {
  name: 'whois',
  title: 'Domain & IP registration lookup',
  categories: ['DNS & Lookup'],
  summary:
    'Follows referrals from IANA to the registry and registrar to show who registered a domain or IP block.',
  examples: [
    {
      cmd: 'whois example.com',
      desc: 'Domain registration details.',
      focus: ['cli', 'iana', 'registry', 'registrar', 'record', 'out'],
    },
    {
      cmd: 'whois 8.8.8.8',
      desc: 'IP allocation: RIR, organisation, CIDR.',
      focus: ['cli', 'iana', 'registry', 'record', 'out'],
    },
    {
      cmd: 'whois -h whois.verisign-grs.com example.com',
      desc: 'Query a specific whois server.',
      focus: ['cli', 'registry', 'record', 'out'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'whois example.com',
      kind: 'cmd',
      desc: 'Opens TCP/43, sends the query as a line of text.',
    },
    {
      id: 'iana',
      label: 'whois.iana.org',
      kind: 'remote',
      desc: 'Tells you which server is responsible for the TLD or IP block.',
    },
    {
      id: 'registry',
      label: 'Registry (e.g. Verisign)',
      kind: 'remote',
      desc: 'Authoritative for the TLD; returns dates, status and registrar.',
    },
    {
      id: 'registrar',
      label: 'Registrar whois',
      kind: 'remote',
      desc: 'Detailed registrant and contact data (often redacted by GDPR).',
    },
    {
      id: 'record',
      label: 'Parsed record',
      kind: 'net',
      desc: 'Creation / expiry dates, name servers, status flags.',
    },
    { id: 'out', label: 'Whois text', kind: 'out', desc: 'Raw text response plus disclaimer.' },
  ],
  edges: [
    ['cli', 'iana', 'refer?'],
    ['iana', 'registry', 'referral'],
    ['cli', 'registry', '-h'],
    ['registry', 'registrar', 'referral'],
    ['registry', 'record'],
    ['registrar', 'record'],
    ['record', 'out'],
  ],
};

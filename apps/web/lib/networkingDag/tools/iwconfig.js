export const meta = {
  name: 'iwconfig',
  title: 'Wireless extensions (legacy)',
  categories: ['Wireless'],
  summary:
    'Like ifconfig for Wi-Fi: ESSID, mode, frequency, bit-rate, TX power and link quality via Wireless Extensions.',
  examples: [
    {
      cmd: 'iwconfig wlan0',
      desc: 'ESSID, mode, frequency, signal quality.',
      focus: ['cli', 'wext', 'driver', 'params', 'quality', 'out'],
    },
    {
      cmd: 'iwconfig wlan0 essid "HomeNet" key s:password',
      desc: 'Associate (WEP-era syntax).',
      focus: ['cli', 'wext', 'driver', 'params'],
    },
    {
      cmd: 'iwconfig wlan0 txpower 15',
      desc: 'Set transmit power in dBm.',
      focus: ['cli', 'wext', 'driver', 'params'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'iwconfig wlan0',
      kind: 'cmd',
      desc: 'Legacy tool using the SIOCGIW* / SIOCSIW* ioctls.',
    },
    {
      id: 'wext',
      label: 'Wireless Extensions',
      kind: 'kernel',
      desc: 'Deprecated ioctl API; replaced by nl80211 (iw).',
    },
    {
      id: 'driver',
      label: 'Wi-Fi driver',
      kind: 'kernel',
      desc: 'Reports statistics and applies settings.',
    },
    {
      id: 'params',
      label: 'ESSID · mode · freq · rate',
      kind: 'net',
      desc: 'Tunable parameters of the wireless link.',
    },
    {
      id: 'quality',
      label: 'Link quality · signal',
      kind: 'net',
      desc: 'Link Quality 70/70, Signal level -40 dBm, noise.',
    },
    {
      id: 'out',
      label: 'Wireless report',
      kind: 'out',
      desc: 'IEEE 802.11 ESSID:"…" Mode:Managed Frequency:5.18 GHz…',
    },
  ],
  edges: [
    ['cli', 'wext', 'ioctl()'],
    ['wext', 'driver'],
    ['driver', 'params', 'get / set'],
    ['driver', 'quality', 'stats'],
    ['params', 'out'],
    ['quality', 'out'],
  ],
};

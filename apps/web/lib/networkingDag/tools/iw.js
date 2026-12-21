export const meta = {
  name: 'iw',
  title: 'nl80211 wireless configuration',
  categories: ['Wireless'],
  summary:
    'The modern Wi-Fi tool: scans, link info, channels and power, via the nl80211 netlink family.',
  examples: [
    {
      cmd: 'sudo iw dev wlan0 scan | grep SSID',
      desc: 'Active scan for nearby access points.',
      focus: ['cli', 'nl80211', 'cfg', 'mac', 'driver', 'radio', 'aps', 'out'],
    },
    {
      cmd: 'iw dev wlan0 link',
      desc: 'Current connection, signal and bitrate.',
      focus: ['cli', 'nl80211', 'cfg', 'driver', 'out'],
    },
    { cmd: 'iw reg get', desc: 'Regulatory domain in force.', focus: ['cli', 'nl80211', 'cfg'] },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'iw dev wlan0 scan',
      kind: 'cmd',
      desc: 'Sends nl80211 commands, no ioctls involved.',
    },
    {
      id: 'nl80211',
      label: 'nl80211 (genl)',
      kind: 'kernel',
      desc: 'Generic-netlink family for 802.11 configuration.',
    },
    {
      id: 'cfg',
      label: 'cfg80211',
      kind: 'kernel',
      desc: 'Kernel config layer: regulatory domain, wiphy, scan cache.',
    },
    {
      id: 'mac',
      label: 'mac80211',
      kind: 'kernel',
      desc: 'Soft-MAC stack: association, rate control, aggregation.',
    },
    {
      id: 'driver',
      label: 'Wi-Fi driver',
      kind: 'kernel',
      desc: 'iwlwifi, ath10k, mt76… talks to the firmware.',
    },
    {
      id: 'radio',
      label: '802.11 radio',
      kind: 'net',
      desc: 'Sends probe requests on each channel.',
    },
    {
      id: 'aps',
      label: 'Access points',
      kind: 'remote',
      desc: 'Reply with probe responses / beacons: SSID, BSSID, signal, capabilities.',
    },
    {
      id: 'out',
      label: 'BSS list',
      kind: 'out',
      desc: 'Frequency, signal dBm, SSID, security IEs.',
    },
  ],
  edges: [
    ['cli', 'nl80211', 'NL80211_CMD_*'],
    ['nl80211', 'cfg'],
    ['cfg', 'mac'],
    ['mac', 'driver'],
    ['driver', 'radio'],
    ['radio', 'aps', 'probe req'],
    ['aps', 'out', 'probe resp'],
    ['cfg', 'out', 'link / reg info'],
  ],
};

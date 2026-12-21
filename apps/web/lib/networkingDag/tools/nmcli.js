export const meta = {
  name: 'nmcli',
  title: 'NetworkManager command-line client',
  categories: ['Wireless', 'Interface & Link'],
  summary: 'Controls NetworkManager: connection profiles, Wi-Fi, devices, VPNs. All through D-Bus.',
  examples: [
    {
      cmd: 'nmcli device status',
      desc: 'List devices and their state.',
      focus: ['cli', 'dbus', 'nm', 'dev'],
    },
    {
      cmd: 'nmcli dev wifi connect HomeNet password s3cret',
      desc: 'Create a profile, authenticate, get an IP.',
      focus: ['cli', 'dbus', 'nm', 'conn', 'dev', 'supp', 'dhcp', 'state'],
    },
    {
      cmd: 'nmcli con mod eth0 ipv4.method manual ipv4.addresses 10.0.0.9/24',
      desc: 'Edit a saved profile.',
      focus: ['cli', 'dbus', 'nm', 'conn'],
    },
  ],
};

export const graph = {
  nodes: [
    {
      id: 'cli',
      label: 'nmcli',
      kind: 'cmd',
      desc: 'Client for the org.freedesktop.NetworkManager D-Bus API.',
    },
    {
      id: 'dbus',
      label: 'D-Bus',
      kind: 'kernel',
      desc: 'System bus; polkit decides who may change what.',
    },
    {
      id: 'nm',
      label: 'NetworkManager',
      kind: 'kernel',
      desc: 'The daemon that orchestrates everything.',
    },
    {
      id: 'conn',
      label: 'Connection profiles',
      kind: 'kernel',
      desc: '/etc/NetworkManager/system-connections/*.nmconnection.',
    },
    {
      id: 'dev',
      label: 'Devices',
      kind: 'kernel',
      desc: 'Ethernet, Wi-Fi, bridges, VPNs: matched against profiles.',
    },
    {
      id: 'supp',
      label: 'wpa_supplicant',
      kind: 'net',
      desc: 'Performs the WPA2/WPA3 authentication on Wi-Fi.',
    },
    {
      id: 'dhcp',
      label: 'DHCP client',
      kind: 'net',
      desc: 'DISCOVER → OFFER → REQUEST → ACK for address and DNS.',
    },
    {
      id: 'state',
      label: 'Connected + IP',
      kind: 'out',
      desc: 'Device activated: address, gateway, DNS applied via netlink.',
    },
  ],
  edges: [
    ['cli', 'dbus', 'method call'],
    ['dbus', 'nm'],
    ['nm', 'conn', 'load / save'],
    ['nm', 'dev', 'manage'],
    ['conn', 'supp', 'credentials'],
    ['dev', 'supp', 'iface'],
    ['supp', 'dhcp', 'link up'],
    ['dhcp', 'state', 'lease'],
  ],
};

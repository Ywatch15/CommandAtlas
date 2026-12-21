// Static registry of all 27 networking DAG tool modules (pure JS data, no Vite globs).
import * as tool_arp from './tools/arp.js';
import * as tool_curl from './tools/curl.js';
import * as tool_dig from './tools/dig.js';
import * as tool_ethtool from './tools/ethtool.js';
import * as tool_firewall_cmd from './tools/firewall-cmd.js';
import * as tool_host from './tools/host.js';
import * as tool_hostname from './tools/hostname.js';
import * as tool_ifconfig from './tools/ifconfig.js';
import * as tool_ip from './tools/ip.js';
import * as tool_iptables from './tools/iptables.js';
import * as tool_iw from './tools/iw.js';
import * as tool_iwconfig from './tools/iwconfig.js';
import * as tool_mtr from './tools/mtr.js';
import * as tool_nc from './tools/nc.js';
import * as tool_netstat from './tools/netstat.js';
import * as tool_nmap from './tools/nmap.js';
import * as tool_nmcli from './tools/nmcli.js';
import * as tool_nslookup from './tools/nslookup.js';
import * as tool_openssl from './tools/openssl.js';
import * as tool_ping from './tools/ping.js';
import * as tool_route from './tools/route.js';
import * as tool_ss from './tools/ss.js';
import * as tool_tcpdump from './tools/tcpdump.js';
import * as tool_traceroute from './tools/traceroute.js';
import * as tool_ufw from './tools/ufw.js';
import * as tool_wget from './tools/wget.js';
import * as tool_whois from './tools/whois.js';

export const CATEGORIES = {
  'Interface & Link': '#22d3ee',
  'Routing & Path': '#a78bfa',
  'Sockets & Connections': '#34d399',
  'DNS & Lookup': '#fbbf24',
  Reachability: '#f472b6',
  'Transfer & TLS': '#60a5fa',
  Wireless: '#fb923c',
  Firewall: '#f87171',
  'Capture & Scan': '#c084fc',
};

export const TOOLS = [
  {
    name: tool_arp.meta.name,
    meta: tool_arp.meta,
    graph: tool_arp.graph,
    file: 'lib/networkingDag/tools/arp.js',
  },
  {
    name: tool_curl.meta.name,
    meta: tool_curl.meta,
    graph: tool_curl.graph,
    file: 'lib/networkingDag/tools/curl.js',
  },
  {
    name: tool_dig.meta.name,
    meta: tool_dig.meta,
    graph: tool_dig.graph,
    file: 'lib/networkingDag/tools/dig.js',
  },
  {
    name: tool_ethtool.meta.name,
    meta: tool_ethtool.meta,
    graph: tool_ethtool.graph,
    file: 'lib/networkingDag/tools/ethtool.js',
  },
  {
    name: tool_firewall_cmd.meta.name,
    meta: tool_firewall_cmd.meta,
    graph: tool_firewall_cmd.graph,
    file: 'lib/networkingDag/tools/firewall-cmd.js',
  },
  {
    name: tool_host.meta.name,
    meta: tool_host.meta,
    graph: tool_host.graph,
    file: 'lib/networkingDag/tools/host.js',
  },
  {
    name: tool_hostname.meta.name,
    meta: tool_hostname.meta,
    graph: tool_hostname.graph,
    file: 'lib/networkingDag/tools/hostname.js',
  },
  {
    name: tool_ifconfig.meta.name,
    meta: tool_ifconfig.meta,
    graph: tool_ifconfig.graph,
    file: 'lib/networkingDag/tools/ifconfig.js',
  },
  {
    name: tool_ip.meta.name,
    meta: tool_ip.meta,
    graph: tool_ip.graph,
    file: 'lib/networkingDag/tools/ip.js',
  },
  {
    name: tool_iptables.meta.name,
    meta: tool_iptables.meta,
    graph: tool_iptables.graph,
    file: 'lib/networkingDag/tools/iptables.js',
  },
  {
    name: tool_iw.meta.name,
    meta: tool_iw.meta,
    graph: tool_iw.graph,
    file: 'lib/networkingDag/tools/iw.js',
  },
  {
    name: tool_iwconfig.meta.name,
    meta: tool_iwconfig.meta,
    graph: tool_iwconfig.graph,
    file: 'lib/networkingDag/tools/iwconfig.js',
  },
  {
    name: tool_mtr.meta.name,
    meta: tool_mtr.meta,
    graph: tool_mtr.graph,
    file: 'lib/networkingDag/tools/mtr.js',
  },
  {
    name: tool_nc.meta.name,
    meta: tool_nc.meta,
    graph: tool_nc.graph,
    file: 'lib/networkingDag/tools/nc.js',
  },
  {
    name: tool_netstat.meta.name,
    meta: tool_netstat.meta,
    graph: tool_netstat.graph,
    file: 'lib/networkingDag/tools/netstat.js',
  },
  {
    name: tool_nmap.meta.name,
    meta: tool_nmap.meta,
    graph: tool_nmap.graph,
    file: 'lib/networkingDag/tools/nmap.js',
  },
  {
    name: tool_nmcli.meta.name,
    meta: tool_nmcli.meta,
    graph: tool_nmcli.graph,
    file: 'lib/networkingDag/tools/nmcli.js',
  },
  {
    name: tool_nslookup.meta.name,
    meta: tool_nslookup.meta,
    graph: tool_nslookup.graph,
    file: 'lib/networkingDag/tools/nslookup.js',
  },
  {
    name: tool_openssl.meta.name,
    meta: tool_openssl.meta,
    graph: tool_openssl.graph,
    file: 'lib/networkingDag/tools/openssl.js',
  },
  {
    name: tool_ping.meta.name,
    meta: tool_ping.meta,
    graph: tool_ping.graph,
    file: 'lib/networkingDag/tools/ping.js',
  },
  {
    name: tool_route.meta.name,
    meta: tool_route.meta,
    graph: tool_route.graph,
    file: 'lib/networkingDag/tools/route.js',
  },
  {
    name: tool_ss.meta.name,
    meta: tool_ss.meta,
    graph: tool_ss.graph,
    file: 'lib/networkingDag/tools/ss.js',
  },
  {
    name: tool_tcpdump.meta.name,
    meta: tool_tcpdump.meta,
    graph: tool_tcpdump.graph,
    file: 'lib/networkingDag/tools/tcpdump.js',
  },
  {
    name: tool_traceroute.meta.name,
    meta: tool_traceroute.meta,
    graph: tool_traceroute.graph,
    file: 'lib/networkingDag/tools/traceroute.js',
  },
  {
    name: tool_ufw.meta.name,
    meta: tool_ufw.meta,
    graph: tool_ufw.graph,
    file: 'lib/networkingDag/tools/ufw.js',
  },
  {
    name: tool_wget.meta.name,
    meta: tool_wget.meta,
    graph: tool_wget.graph,
    file: 'lib/networkingDag/tools/wget.js',
  },
  {
    name: tool_whois.meta.name,
    meta: tool_whois.meta,
    graph: tool_whois.graph,
    file: 'lib/networkingDag/tools/whois.js',
  },
].sort((a, b) => a.name.localeCompare(b.name));

export const toolColor = (tool) => CATEGORIES[tool.meta.categories[0]] || '#22d3ee';

export function buildOverviewGraph() {
  const nodes = [
    {
      id: 'root',
      label: 'Linux networking',
      kind: 'hub',
      desc: `${TOOLS.length} command-line tools, grouped by what they inspect or change. Click a category to see its tools, or a tool to open its own 3D DAG.`,
    },
  ];
  const edges = [];
  Object.entries(CATEGORIES).forEach(([cat, color]) => {
    const members = TOOLS.filter((t) => t.meta.categories.includes(cat));
    nodes.push({
      id: `cat:${cat}`,
      label: cat,
      kind: 'hub',
      color,
      desc: `${members.length} tools: ${members.map((m) => m.name).join(', ')}.`,
    });
    edges.push(['root', `cat:${cat}`]);
  });
  TOOLS.forEach((t) => {
    nodes.push({
      id: t.name,
      label: t.name,
      kind: 'cmd',
      color: toolColor(t),
      desc: `${t.meta.title}. ${t.meta.summary}`,
      action: t.name,
    });
    t.meta.categories.forEach((c) => edges.push([`cat:${c}`, t.name]));
  });
  return { nodes, edges };
}

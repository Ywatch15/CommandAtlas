---
slug: how-check-ip-address-and-interfaces
question: How do I find my machine's local IP address, network interfaces, and default gateway?
alsoAsked:
  - find my local IP address in linux terminal
  - ip addr show command explained
  - check default gateway IP in linux
  - list all network interfaces UP or DOWN linux
  - ip command replacement for ifconfig linux
  - check only IPv4 address of eth0 or wlan0
  - why is ifconfig command not found on ubuntu
category: networking
difficulty: intermediate
platforms: [ unix ]
commands: [ ip ]
relatedTasks: [ how-inspect-socket-and-routing-path, how-test-network-and-port-connectivity, how-check-and-open-firewall-ports, how-find-what-is-using-a-port ]
status: draft
---

## Short answer
Run `ip -br -c addr` to list every network interface, link state, and IP address concisely, and `ip route show default` to check your default gateway.

```bash
ip -br -c addr && ip route show default
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print a compact, readable table of all network interfaces, their `UP`/`DOWN` status, and assigned IP addresses:
   ```bash
   ip -br -c addr
   ```
   > Prints one line per interface (such as `lo UNKNOWN 127.0.0.1/8` and `eth0 UP 192.168.1.42/24`).

2. Print only IPv4 addresses if IPv6 entries clutter the output:
   ```bash
   ip -4 -br addr
   ```
   > Shows interface names, link states, and IPv4 CIDR addresses only.

3. Check your default gateway and which interface handles outbound internet traffic:
   ```bash
   ip route show default
   ```
   > Prints the default route line such as `default via 192.168.1.1 dev eth0 proto dhcp src 192.168.1.42`.

#### Variations
- Inspect full details (including MAC address and MTU) for one specific interface: `ip addr show dev eth0`
- Output machine-readable JSON for scripting with `jq`: `ip -j addr`
- Check which local interface and source IP Linux will pick to reach a specific destination IP: `ip route get 8.8.8.8`
- Check local IP and default gateway on macOS (macOS does not include Linux `iproute2`): `ipconfig getifaddr en0 && route -n get default`

## How it works
`ip` (part of Linux `iproute2`) communicates directly with the Linux kernel over netlink sockets to read and configure link interfaces (`ip link`), IP addresses (`ip addr`), and routing tables (`ip route`). It replaced the deprecated `net-tools` utilities (`ifconfig`, `route`, `arp`), which are no longer installed by default on most modern Linux distributions.

## Common mistakes
- **Linux and macOS:** Expecting `ip addr` to show your *public* internet IP address when your machine sits behind a home router or cloud NAT gateway (like AWS EC2); `ip` reports only the addresses assigned to local OS interfaces (`192.168.x.x`, `10.x.x.x`), so query an external echo service like `curl -s https://ifconfig.me` if you need your public WAN IP.
- **Linux and macOS:** Confusing `127.0.0.1` (`lo` loopback) with your LAN address when sharing a dev server URL with another device on your network; use the IP shown on `eth0`, `ens*`, or `wlan0` instead.
- **Linux and macOS:** Running `ip addr` on macOS and getting `command not found`; use `ifconfig` or `ipconfig getifaddr en0` on macOS.

## See also
- [ip](/command/ip)
- [Traffic to an internal IP is failing or taking the wrong interface—how do I check the Linux routing table and trace the path?](/how/how-inspect-socket-and-routing-path)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [A service is listening locally but unreachable externally—how do I inspect active firewall rules and allow a port?](/how/how-check-and-open-firewall-ports)

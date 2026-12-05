---
slug: how-check-and-open-firewall-ports
question: A service is listening locally but unreachable externally—how do I inspect active firewall rules and allow a port?
alsoAsked:
  - open port in ubuntu firewall ufw
  - service works on localhost but unreachable from outside linux
  - check active ufw firewall rules and port status
  - allow port only from specific IP address ufw
  - delete ufw firewall rule safely by number
  - enable ufw without locking yourself out of ssh
  - ufw vs firewalld vs cloud security group linux
category: networking
difficulty: advanced
platforms: [ unix ]
commands: [ ufw, ss ]
relatedTasks: [ how-find-what-is-using-a-port, how-test-network-and-port-connectivity, how-check-ip-address-and-interfaces, how-inspect-socket-and-routing-path ]
status: draft
---

## Short answer
Verify your service is bound to `0.0.0.0` or `::` (not `127.0.0.1`) with `sudo ss -tulpn`, inspect firewall rules with `sudo ufw status numbered`, and open the port with `sudo ufw allow <port>/tcp`.

```bash
sudo ss -tulpn 'sport = :8080' && sudo ufw status numbered
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Confirm the service is listening on all external interfaces (`0.0.0.0:8080` or `*:8080`), not loopback-only (`127.0.0.1:8080`):
   ```bash
   sudo ss -tulpn 'sport = :8080'
   ```
   > Prints the bound address and owning PID; if it shows `127.0.0.1:8080`, opening the firewall will not help until you configure the app to bind `0.0.0.0` (or place a reverse proxy in front of it).

2. Inspect the current UFW firewall state and numbered rule table:
   ```bash
   sudo ufw status verbose
   ```
   > Shows `Status: active` (or `inactive`), default policies (`deny (incoming)`), and every currently allowed or denied port.

3. Allow incoming TCP traffic on port `8080` (or restrict it to a trusted source IP for sensitive admin/database ports):
   ```bash
   sudo ufw allow 8080/tcp comment "App API"
   ```
   > Adds the rule immediately (no daemon restart required) and prints `Rule added` for IPv4 and IPv6.

4. Verify the active numbered rule list:
   ```bash
   sudo ufw status numbered
   ```
   > Prints each rule with an index number (`[ 1]`, `[ 2]`, ...) so you can audit or remove rules cleanly later.

#### Variations
- Allow a sensitive port (like PostgreSQL `5432`) strictly from one trusted IP address instead of the whole internet: `sudo ufw allow from 203.0.113.50 to any port 5432 proto tcp comment "App server"`
- Preview and delete a rule safely by its rule number from `sudo ufw status numbered`: `sudo ufw delete 3`
- Check and open a port on RHEL, Rocky Linux, or Fedora (which use `firewalld` instead of `ufw`): `sudo firewall-cmd --list-all` and `sudo firewall-cmd --permanent --add-port=8080/tcp && sudo firewall-cmd --reload`
- Inspect raw underlying kernel firewall rules when neither `ufw` nor `firewalld` is installed: `sudo nft list ruleset` (or `sudo iptables -S`)

## How it works
External traffic to a Linux service must pass three gates: any upstream cloud/network firewall (such as an AWS Security Group or router NAT), the host's kernel packet filter (`nftables`/`iptables`, managed cleanly by `ufw` on Ubuntu/Debian or `firewalld` on RHEL/Fedora), and the application socket binding (`0.0.0.0` vs `127.0.0.1`). `ufw` writes persistent netfilter rules that take effect immediately and survive reboots.

## Common mistakes
- **Linux and macOS:** Running `sudo ufw enable` on a remote VPS before explicitly allowing SSH—**warning:** UFW defaults to denying all incoming connections, so enabling it without an SSH rule can immediately lock you out of your server! Always run `sudo ufw allow OpenSSH` (or `sudo ufw allow 2222/tcp` for a custom SSH port) and verify with `sudo ufw show added` *before* running `sudo ufw enable`.
- **Linux and macOS:** Allowing a port with `sudo ufw allow 8080` without `/tcp` or `/udp`, which opens *both* TCP and UDP unnecessarily; always specify the exact protocol (`8080/tcp`).
- **Linux and macOS:** Opening a port in `ufw` while the service still remains unreachable externally because (1) the app only listens on `127.0.0.1` (check Step 1 with `ss`), or (2) a cloud provider Security Group / VPC firewall (AWS, GCP, Azure, DigitalOcean) is still blocking that port upstream.
- **Linux and macOS:** Exposing a Docker-published port (`-p 8080:8080`) and assuming `ufw` blocks it; by default Docker inserts its own `iptables` NAT rules that bypass `ufw`, so bind internal container ports to `-p 127.0.0.1:8080:8080` instead.

## See also
- [ufw](/command/ufw)
- [ss](/command/ss)
- [My server says "address already in use"—how do I find what is using port 8080 and stop it?](/how/how-find-what-is-using-a-port)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [How do I find my machine's local IP address, network interfaces, and default gateway?](/how/how-check-ip-address-and-interfaces)

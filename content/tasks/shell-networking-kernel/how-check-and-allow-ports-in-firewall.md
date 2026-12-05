---
slug: how-check-and-allow-ports-in-firewall
question: A program works locally but is blocked from outside—how do I inspect active firewall rules and allow a port safely?
alsoAsked:
- open port in firewall ufw linux
- check firewall rules and allow port 8080
- allow port in windows firewall powershell
- netsh advfirewall allow port cmd
- service blocked externally firewall port
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ufw, ss]
relatedTasks: [how-see-all-active-network-connections-and-states, how-trace-network-hops-to-find-where-traffic-stops]
status: draft
---

## Short answer
Confirm the service is listening, inspect firewall rules, and allow the specific port needed.
- **Linux and macOS:** `sudo ufw status verbose && sudo ufw allow 8080/tcp` (on UFW-managed Linux systems)
- **PowerShell:** `Get-NetFirewallRule -Enabled True | Select-Object Name, DisplayName, Direction, Action` and `New-NetFirewallRule -DisplayName "Allow 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow`
- **Command Prompt:** `netsh advfirewall firewall show allprofiles state` and `netsh advfirewall firewall add rule name="Allow 8080" dir=in action=allow protocol=TCP localport=8080` (run as administrator)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Verify the service is listening and check UFW status/rules:
   ```bash
   ss -tulpn && sudo ufw status verbose
   ```
   > Shows listening sockets (`ss`) and current UFW firewall status (`inactive` or `active`) with existing rules.
2. Allow inbound traffic on TCP port `8080` and verify rules:
   ```bash
   sudo ufw allow 8080/tcp && sudo ufw status numbered
   ```
   > Adds the allow rule for TCP port `8080` and lists numbered firewall rules.
#### Variations
- Scope the allow rule to a specific source IP/subnet rather than all sources: `sudo ufw allow from 192.168.1.50 to any port 8080 proto tcp`
- Note that macOS uses `pf` (`pfctl`) rather than `ufw` or `ss` (`netstat -an` / `lsof -iTCP -sTCP:LISTEN` are used on macOS).
#### Gotchas
- Enabling `ufw` (`sudo ufw enable`) when it is currently inactive can drop active remote connections if SSH (`22/tcp`) is not allowed first—allow SSH before enabling `ufw`.

### Windows PowerShell
#### Steps
1. Inspect enabled firewall rules and check listening TCP ports:
   ```powershell
   Get-NetFirewallRule -Enabled True | Select-Object -First 20 Name, DisplayName, Direction, Action
   Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
   ```
   > Lists active firewall rules and listening TCP ports on the host.
2. Create an inbound allow rule for TCP port `8080` (requires an elevated/Administrator PowerShell session):
   ```powershell
   New-NetFirewallRule -DisplayName "Allow TCP 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
   ```
   > Creates the inbound firewall rule allowing TCP port `8080`.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Get-NetFirewallRule` and `New-NetFirewallRule` are Windows Defender Firewall cmdlets.
- Restrict the rule to a specific remote IP range with `-RemoteAddress 192.168.1.0/24`.
#### Gotchas
- Creating or modifying firewall rules requires running PowerShell as Administrator; also ensure your app binds to `0.0.0.0` or the host IP rather than `127.0.0.1` alone.

### Windows Command Prompt (cmd)
#### Steps
1. Check firewall profile states and listening sockets:
   ```bat
   netsh advfirewall firewall show allprofiles state && netstat -ano | findstr LISTENING
   ```
   > Shows whether Domain, Private, and Public firewall profiles are ON or OFF along with listening ports.
2. Add an inbound TCP rule for port `8080` (run `cmd` as administrator):
   ```bat
   netsh advfirewall firewall add rule name="Allow TCP 8080" dir=in action=allow protocol=TCP localport=8080
   ```
   > Adds the firewall rule and prints `Ok.` when successful.
#### Variations
- Delete the test rule later when no longer needed (run as administrator): `netsh advfirewall firewall delete rule name="Allow TCP 8080"`
- Scope to a private network profile with `profile=private`.
#### Gotchas
- Cloud security groups, VPC NACLs, or home router port forwarding can still block external traffic even when the local host firewall allows the port.

## How it works
Host firewalls inspect packet headers against ordered rules (`ALLOW` / `BLOCK`) by direction, protocol, port, and address before or after network stack processing, while sockets must also listen on a reachable interface address (`0.0.0.0` or host IP) rather than loopback (`127.0.0.1`) alone.

## Common mistakes
- **Linux and macOS:** Enabling `ufw` on a remote server without first allowing SSH (`sudo ufw allow OpenSSH` or `22/tcp`), locking out your SSH session.
- **Windows:** Binding a service only to `127.0.0.1` (localhost) and expecting external clients to reach it after opening the firewall port.

## See also
- [ufw](/command/ufw)
- [ss](/command/ss)
- [How do I list all established, listening, and TIME_WAIT network sockets on my computer?](/how/how-see-all-active-network-connections-and-states)
- [A connection times out halfway—how do I trace every router hop along the path to see where packets drop?](/how/how-trace-network-hops-to-find-where-traffic-stops)

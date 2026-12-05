---
slug: how-find-what-is-using-a-port
question: My server says "address already in use"—how do I find what is using port 8080 and stop it?
alsoAsked:
  - find which process is using port 8080 linux
  - address already in use EADDRINUSE fix linux
  - ss -tulpn find listening ports and PID
  - lsof check what is listening on a port
  - kill process occupying port 3000 or 8080
  - see all open listening TCP ports in linux
  - port already allocated find and stop program
category: networking
difficulty: intermediate
platforms: [ unix ]
commands: [ ss, lsof, kill, ps ]
relatedTasks: [ how-stop-frozen-or-runaway-process, how-check-running-processes, how-check-and-open-firewall-ports, how-test-network-and-port-connectivity ]
status: draft
---

## Short answer
On Linux, run `sudo ss -tulpn | grep ':8080'` (or `sudo lsof -nP -iTCP:8080 -sTCP:LISTEN` on Linux and macOS) to get the PID holding the port, then stop it cleanly with `kill <PID>`.

```bash
sudo ss -tulpn | grep ':8080'
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find the process listening on port 8080 on Linux (`sudo` reveals processes owned by other users or `root`):
   ```bash
   sudo ss -tulpn 'sport = :8080'
   ```
   > Prints the socket state, bound address (`127.0.0.1:8080` or `*:8080`), and process info such as `users:(("node",pid=18422,fd=21))`.

2. Or use `lsof` (works identically on both Linux and macOS):
   ```bash
   sudo lsof -nP -iTCP:8080 -sTCP:LISTEN
   ```
   > Displays the command name, `PID`, `USER`, and listening address without slow DNS or service-name lookups (`-nP`).

3. Inspect the full command line for that PID before terminating it so you do not stop the wrong service:
   ```bash
   ps -fp 18422
   ```
   > Shows the owner, start time, and exact command arguments for PID `18422`.

4. Send a graceful stop signal to the process (or use `systemctl stop <service>` if it is managed by systemd):
   ```bash
   kill 18422
   ```
   > Sends `SIGTERM` so the server closes sockets cleanly; confirm port 8080 is free by re-running Step 1 or Step 2, and escalate to `kill -9 18422` only if it hangs.

#### Variations
- List all listening TCP and UDP ports across the entire Linux machine: `sudo ss -tulpn`
- Check a UDP port instead of TCP with `lsof`: `sudo lsof -nP -iUDP:5353`
- Find the PID using `fuser` on Linux without parsing columns: `sudo fuser -n tcp 8080`
- Check listening ports on macOS (where `ss` is not available): `lsof -nP -iTCP:8080 -sTCP:LISTEN`

## How it works
Only one process can bind to a given IP address and TCP port pair at a time (unless `SO_REUSEPORT` is configured). `ss` queries Linux kernel netlink socket tables directly to map listening sockets to owning PIDs, while `lsof` inspects open file descriptors across `/proc` (Linux) or kernel tables (macOS).

## Common mistakes
- **Linux and macOS:** Running `ss -tulpn` or `lsof -i :8080` without `sudo` and seeing blank process columns or empty output; the kernel hides socket ownership for processes owned by `root` or service users like `www-data` from unprivileged users.
- **Linux and macOS:** Killing a PID directly when it belongs to a systemd service or Docker container—systemd or Docker immediately restarts it on the same port; check `ps -fp <PID>` first and stop it cleanly via `sudo systemctl stop <service>` or `docker stop <container>`.
- **Linux and macOS:** Running `kill -9 $(lsof -t -i:8080)` blindly in one line—**warning:** without `-sTCP:LISTEN`, `lsof -i:8080` also matches client browsers or curl processes *connected to* port 8080 and force-kills them too. Always inspect `lsof -nP -iTCP:8080 -sTCP:LISTEN` first and send plain `kill <PID>`.

## See also
- [ss](/command/ss)
- [lsof](/command/lsof)
- [kill](/command/kill)
- [How do I stop a thing running forever or kill a frozen program safely before resorting to force-kill?](/how/how-stop-frozen-or-runaway-process)
- [A service is listening locally but unreachable externally—how do I inspect active firewall rules and allow a port?](/how/how-check-and-open-firewall-ports)

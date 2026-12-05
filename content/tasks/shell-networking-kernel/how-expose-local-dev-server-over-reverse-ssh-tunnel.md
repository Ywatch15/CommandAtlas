---
slug: how-expose-local-dev-server-over-reverse-ssh-tunnel
question: How do I temporarily expose a local web app running on my computer to a remote machine using reverse SSH forwarding?
alsoAsked:
- expose localhost over reverse ssh tunnel
- ssh -R remote port forwarding local server
- share local dev server via ssh tunnel
- reverse ssh tunnel bind public interface
- forward remote port to localhost ssh
category: shell-networking-kernel
difficulty: advanced
platforms: [any]
commands: [ssh]
relatedTasks: [how-create-socks-proxy-over-ssh, how-capture-live-network-packets-on-port]
status: draft
---

## Short answer
Use `ssh -R <remote-port>:localhost:<local-port> user@remote-host` (adding `-N` when you do not need an interactive remote shell) to forward connections from the remote server back to your local app.
- **Any shell:** `ssh -N -R 8080:localhost:3000 user@remote-host`

## Platforms

### Any shell
#### Steps
1. Open a reverse SSH tunnel forwarding remote port `8080` to local port `3000`:
   ```bash
   ssh -N -R 8080:localhost:3000 user@remote-host
   ```
   > Keeps the SSH session open (`-N` skips running a remote command) and tunnels TCP connections arriving at `127.0.0.1:8080` on `remote-host` to `localhost:3000` on your local machine.
2. Verify on the remote host that the forwarded port is listening and reaches your local service:
   ```bash
   curl -I http://127.0.0.1:8080
   ```
   > Returns the HTTP response headers served by your local app running on port `3000`.
#### Variations
- Bind the tunnel to all interfaces on the remote server (`0.0.0.0:8080:localhost:3000`) only when `GatewayPorts yes` (or `clientspecified`) is configured in the remote server's `/etc/ssh/sshd_config` and allowed by its firewall.
- Keep the connection alive through NAT/firewalls with keepalive options: `ssh -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -N -R 8080:localhost:3000 user@remote-host`
#### Shell differences
- OpenSSH (`ssh`) uses the same `-R` syntax across Linux, macOS, Windows PowerShell, and Command Prompt; ensure private key files have restricted permissions (`chmod 600` on Unix, or restricted NTFS ACLs on Windows).

## How it works
With `-R`, the SSH server listens on the specified remote port and encapsulates incoming TCP streams inside the encrypted SSH session back to the SSH client, which then opens a local TCP connection to `localhost:<local-port>`.

## Common mistakes
- **Any shell:** Binding `0.0.0.0:8080` in `-R` and expecting public external access when the remote `sshd` still has `GatewayPorts no` (the default), which forces the listening socket onto `127.0.0.1` only.
- **Any shell:** Exposing an unauthenticated local development server publicly without authentication or firewall restrictions.

## See also
- [ssh](/command/ssh)
- [How do I route my browser or CLI traffic securely through a remote machine using an SSH dynamic SOCKS5 proxy?](/how/how-create-socks-proxy-over-ssh)
- [How do I capture and inspect live network packets on a specific interface and port to debug traffic?](/how/how-capture-live-network-packets-on-port)

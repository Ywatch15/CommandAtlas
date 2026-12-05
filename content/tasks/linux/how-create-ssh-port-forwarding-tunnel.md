---
slug: how-create-ssh-port-forwarding-tunnel
question: How do I securely access a private database or web UI on a remote server through an SSH tunnel?
alsoAsked:
  - ssh local port forwarding to remote postgres or mysql
  - access remote localhost web dashboard through ssh tunnel
  - ssh -L flag syntax explained local port vs remote port
  - run ssh tunnel in background and close it cleanly
  - ssh tunnel through bastion or jump host to private RDS
  - ssh -R reverse port forwarding vs -L local forwarding
  - ssh dynamic SOCKS5 proxy tunnel -D
category: ssh
difficulty: advanced
platforms: [ unix ]
commands: [ ssh ]
relatedTasks: [ how-generate-and-copy-ssh-key, how-copy-files-over-ssh, how-find-what-is-using-a-port, how-test-network-and-port-connectivity ]
status: draft
---

## Short answer
Run `ssh -N -L 127.0.0.1:<local-port>:<target-host>:<target-port> user@<ssh-host>` to forward a local port on your machine securely through SSH to a private service reachable from the remote server.

```bash
ssh -N -L 127.0.0.1:15432:127.0.0.1:5432 user@203.0.113.10
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Open a foreground local port-forwarding tunnel (for example, mapping your local port `15432` to PostgreSQL on `127.0.0.1:5432` on the remote server):
   ```bash
   ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=60 -L 127.0.0.1:15432:127.0.0.1:5432 user@203.0.113.10
   ```
   > Keeps the terminal open with no remote shell (`-N`), aborts immediately if local port `15432` is already in use, sends keepalives every 60 seconds, and encrypts all traffic sent to `127.0.0.1:15432` directly to remote port `5432` (press `Ctrl+C` when finished).

2. In a second local terminal, verify the local tunnel port is listening before connecting your database client or browser:
   ```bash
   nc -vz 127.0.0.1 15432
   ```
   > Confirms `127.0.0.1:15432` is open locally—now point `psql -h 127.0.0.1 -p 15432` or your GUI tool at `127.0.0.1:15432`.

3. To reach a private database or internal host *behind* a bastion/jump server (not running on the bastion itself), replace the second `127.0.0.1` with the private target hostname:
   ```bash
   ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15432:db.internal.vpc:5432 user@bastion.example.com
   ```
   > Routes traffic from your local `127.0.0.1:15432` through `bastion.example.com` to `db.internal.vpc:5432` without exposing the database publicly.

#### Variations
- Run the tunnel in the background with a control socket so you can check or close it cleanly later without hunting for PIDs:
  `ssh -fN -M -S /tmp/db-tunnel.sock -o ExitOnForwardFailure=yes -L 127.0.0.1:15432:127.0.0.1:5432 user@203.0.113.10` (close later with `ssh -S /tmp/db-tunnel.sock -O exit user@203.0.113.10`)
- Forward multiple private ports (such as a database and a web admin UI) over one SSH connection: `ssh -N -L 127.0.0.1:15432:127.0.0.1:5432 -L 127.0.0.1:18080:127.0.0.1:8080 user@203.0.113.10`
- Expose your *local* dev server (`localhost:3000`) to a remote server using reverse forwarding (`-R`): `ssh -N -R 127.0.0.1:9000:127.0.0.1:3000 user@203.0.113.10`
- Create a dynamic SOCKS5 proxy on local port `1080` to route browser traffic through the remote server: `ssh -N -D 127.0.0.1:1080 user@203.0.113.10`

## How it works
Local port forwarding (`-L`) instructs your local `ssh` client to bind a listening TCP socket on your machine (`127.0.0.1:15432`). Whenever a local client connects to that port, `ssh` encapsulates the TCP stream inside your encrypted SSH session and instructs the remote `sshd` server to open a connection to `<target-host>:<target-port>` from the remote server's network perspective.

## Common mistakes
- **Linux and macOS:** Binding the local port to `0.0.0.0` (or passing `-g` / `GatewayPorts yes`) instead of `127.0.0.1`—**warning:** binding to `0.0.0.0` exposes the tunneled private database or admin panel to everyone on your local Wi-Fi or LAN. Always bind explicitly to `127.0.0.1:<local-port>`.
- **Linux and macOS:** Confusing which `127.0.0.1` means what in `-L local_addr:local_port:dest_host:dest_port`; the *second* host (`dest_host`) is resolved from the **remote SSH server's** point of view, so `127.0.0.1` there means the remote server itself, not your laptop.
- **Linux and macOS:** Connecting `psql` to `localhost` without `-h 127.0.0.1` on Linux, which can cause some database clients to try a local Unix domain socket instead of TCP port `15432`; always pass `-h 127.0.0.1` explicitly.

## See also
- [ssh](/command/ssh)
- [How do I generate an SSH key pair and install it on a remote server for passwordless login?](/how/how-generate-and-copy-ssh-key)
- [How do I securely copy files or folders between my machine and a remote Linux server?](/how/how-copy-files-over-ssh)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)

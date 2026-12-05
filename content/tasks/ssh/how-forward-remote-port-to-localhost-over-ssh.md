---
slug: how-forward-remote-port-to-localhost-over-ssh
question: How do I securely access a private database or dashboard on a remote machine through a local SSH tunnel?
alsoAsked:
- ssh local port forwarding -L explained
- connect to remote postgres or mysql over ssh tunnel
- access remote localhost web UI from my computer ssh
- ssh tunnel through bastion to private RDS database
- ssh -N -L ExitOnForwardFailure explained
- create ssh local port forward in windows powershell and cmd
- difference between local port and remote port in ssh -L
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh]
relatedTasks: [how-expose-local-dev-server-over-reverse-ssh-tunnel, how-create-socks-proxy-over-ssh, how-connect-through-jump-host-bastion-ssh, how-keep-ssh-connection-from-freezing-or-timing-out]
status: draft
---

## Short answer
Run `ssh -N -L 127.0.0.1:<local-port>:<target-host>:<target-port> <user>@<ssh-host>` to forward a local port on your computer securely through SSH to a private service reachable from the remote host.
- **Any shell:** `ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15432:127.0.0.1:5432 alex@203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Open a local port-forwarding tunnel (for example, mapping your local port `15432` to PostgreSQL listening on `127.0.0.1:5432` on the remote server):
   ```bash
   ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=60 -L 127.0.0.1:15432:127.0.0.1:5432 alex@203.0.113.10
   ```
   > Opens no remote shell (`-N`), aborts immediately if local port `15432` is already taken, keeps the tunnel alive, and stays open in your terminal until you press `Ctrl+C`.
2. In a second terminal (or your browser / database GUI), connect to `127.0.0.1:15432`:
   ```bash
   psql -h 127.0.0.1 -p 15432 -U appuser mydb
   ```
   > Sends your database traffic through the encrypted SSH tunnel straight to port `5432` on `203.0.113.10`.
3. To reach a private database or internal web UI hosted on *another* private machine behind a bastion (not on the bastion itself), replace the second `127.0.0.1` with that private hostname:
   ```bash
   ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15432:db.internal.vpc:5432 alex@bastion.example.com
   ```
   > Routes local port `15432` through `bastion.example.com` to `db.internal.vpc:5432` without exposing the database to the internet.
#### Variations
- Forward multiple private services over a single SSH connection: `ssh -N -L 127.0.0.1:15432:127.0.0.1:5432 -L 127.0.0.1:18080:127.0.0.1:8080 alex@203.0.113.10`
- Save a reusable tunnel alias in `~/.ssh/config` using `LocalForward 127.0.0.1:15432 127.0.0.1:5432`.
#### Shell differences
- **Windows PowerShell and Command Prompt:** Built-in `ssh.exe` supports the exact same `-N -L` syntax; keep the terminal open while using the tunnel and press `Ctrl+C` to close it.
#### Gotchas
- **Warning:** Always bind the local side explicitly to `127.0.0.1:<local-port>` instead of `0.0.0.0` (or `-g`); binding to `0.0.0.0` exposes the tunneled private database or admin panel to every device on your local Wi-Fi or LAN.

## How it works
Local port forwarding (`-L`) tells your local `ssh` client to listen on `127.0.0.1:<local-port>`. Each TCP connection you make to that local port is multiplexed inside the encrypted SSH tunnel and handed to the remote `sshd`, which opens a TCP connection to `<target-host>:<target-port>` from the remote server's network perspective.

## Common mistakes
- **Any platform:** Mixing up which `127.0.0.1` means which machine in `-L local_ip:local_port:dest_host:dest_port`; `dest_host` is always resolved *from the remote SSH server*, so `127.0.0.1` there means the remote server itself.
- **Linux and macOS:** Connecting `psql` or `mysql` to `localhost` instead of `127.0.0.1`, which makes some clients try a local Unix socket file instead of TCP port `15432`; always pass `-h 127.0.0.1`.

## See also
- [ssh](/command/ssh)
- [How do I temporarily expose a local web app running on my computer to a remote machine using reverse SSH forwarding?](/how/how-expose-local-dev-server-over-reverse-ssh-tunnel)
- [How do I route my browser or CLI traffic securely through a remote machine using an SSH dynamic SOCKS5 proxy?](/how/how-create-socks-proxy-over-ssh)
- [How do I SSH into a private machine that is only reachable through a jump host (bastion) in one command?](/how/how-connect-through-jump-host-bastion-ssh)

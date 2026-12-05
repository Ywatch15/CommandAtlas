---
slug: how-keep-ssh-connection-from-freezing-or-timing-out
question: My SSH session freezes or drops after a few minutes of inactivity—how do I enable keepalives?
alsoAsked:
- prevent ssh from disconnecting or freezing when idle
- ssh ServerAliveInterval and ServerAliveCountMax explained
- fix ssh client_loop send disconnect Broken pipe
- keep ssh connection alive in ~/.ssh/config
- unfreeze hung ssh terminal with tilde dot ~.
- keep ssh alive on windows powershell and cmd
- ssh drops after 5 minutes on Wi-Fi or NAT router
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh]
relatedTasks: [how-save-ssh-shortcuts-in-config-file, how-connect-to-remote-computer-over-ssh, how-forward-remote-port-to-localhost-over-ssh]
status: draft
---

## Short answer
Enable client keepalives with `ServerAliveInterval 60` and `ServerAliveCountMax 3` in your `~/.ssh/config` (or via `-o` on the command line) so OpenSSH sends periodic encrypted heartbeats that keep NAT routers and firewalls from dropping idle sessions.
- **Any shell:** `ssh -o ServerAliveInterval=60 -o ServerAliveCountMax=3 alex@203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Test keepalives on a single connection using `-o` flags:
   ```bash
   ssh -o ServerAliveInterval=60 -o ServerAliveCountMax=3 alex@203.0.113.10
   ```
   > Sends an encrypted keepalive packet every 60 seconds when idle and disconnects cleanly (instead of hanging forever) if 3 consecutive probes get no reply.
2. Make keepalives permanent for all SSH connections by adding a `Host *` block at the *bottom* of `~/.ssh/config` (`%USERPROFILE%\.ssh\config` on Windows):
   ```sshconfig
   Host *
     ServerAliveInterval 60
     ServerAliveCountMax 3
   ```
   > Applies automatically to every `ssh`, `scp`, `sftp` and SSH tunnel command you run.
3. If a session is *already* frozen right now and ignores `Ctrl+C`, force-close only the hung SSH client cleanly using the SSH escape sequence:
   ```text
   Enter  then  ~.
   ```
   > Immediately terminates the frozen SSH session and returns you to your local prompt (`Connection to ... closed.`).
#### Variations
- Use a shorter interval (such as `ServerAliveInterval 30`) on aggressive corporate firewalls or mobile hotspots that drop idle TCP states within 60 seconds.
- On a server you administer, configure server-side keepalives in `/etc/ssh/sshd_config` (`ClientAliveInterval 60`, `ClientAliveCountMax 3`) and validate with `sudo sshd -t` before reloading `sshd`.
#### Shell differences
- **Windows:** Save the `Host *` block in `C:\Users\<YourName>\.ssh\config` (no `.txt` extension); both PowerShell and Command Prompt read it automatically.
#### Gotchas
- `ServerAliveInterval` keeps *idle* connections from being dropped by NAT timeouts, and ensures broken connections fail fast rather than hanging, but it cannot survive a full laptop sleep or Wi-Fi IP change—for long-running server jobs that must survive disconnects, run them inside `tmux` or `screen` on the remote host.

## How it works
Home routers, cloud NAT gateways and corporate firewalls track active TCP connections in a state table and silently expire entries that send no packets for a few minutes. `ServerAliveInterval` sends an encrypted no-op message inside the SSH channel on a timer, resetting those NAT idle timers and detecting dead links after `ServerAliveCountMax` missed replies.

## Common mistakes
- **Any platform:** Setting `ServerAliveInterval` to `1` or `5` seconds on unstable links, which causes brief Wi-Fi hiccups to drop your session unnecessarily; `30`–`60` seconds with `ServerAliveCountMax 3` is a reliable balance.
- **Any platform:** Putting `Host *` at the *top* of `~/.ssh/config` and accidentally overriding host-specific settings below it; always place `Host *` defaults at the bottom.

## See also
- [ssh](/command/ssh)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)
- [How do I securely access a private database or dashboard on a remote machine through a local SSH tunnel?](/how/how-forward-remote-port-to-localhost-over-ssh)

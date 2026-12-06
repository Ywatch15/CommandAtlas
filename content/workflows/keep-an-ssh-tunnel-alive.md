---
slug: keep-an-ssh-tunnel-alive
title: Keep an SSH Tunnel Alive
category: ssh
difficulty: advanced
tags: [ssh, tunneling, autossh, systemd, networking]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: ssh
    note: Test the exact port-forwarding tunnel with keepalives and key-only login manually first.
  - command: autossh
    note: Wrap the tunnel in autossh so it automatically reconnects after network drops or NAT timeouts.
  - command: systemctl
    note: Run the autossh tunnel as a managed systemd service so it starts on boot and restarts on failure.
relatedWorkflows: [set-up-passwordless-ssh, secure-ssh-server, investigate-service-failure]
status: draft
---

## Overview
A manual `ssh -L` port-forwarding tunnel works for quick debugging, but Wi-Fi hiccups, ISP resets, or idle NAT timeouts silently kill it and leave dependent services disconnected. This workflow tests the raw SSH tunnel first, wraps it in `autossh` for automatic recovery, and registers it under `systemd` so it survives reboots cleanly. Targets systemd-based Linux hosts; requires passwordless SSH key authentication (or a dedicated unencrypted service key), `autossh`, and `sudo` for system units (or `systemctl --user` for user units).

## Workflow Execution

### Step 1: Verify the raw port-forwarding tunnel with `ssh`
```bash
ssh -N -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -i ~/.ssh/id_ed25519_tunnel -L 127.0.0.1:15432:127.0.0.1:5432 tunneluser@203.0.113.10
```
Opens a non-interactive (`-N`, `BatchMode=yes`) local tunnel forwarding `127.0.0.1:15432` to `127.0.0.1:5432` on the remote host, aborting immediately if port `15432` is already bound (`ExitOnForwardFailure=yes`). Test connecting to `127.0.0.1:15432` in another terminal, then press `Ctrl+C`.

Testing the raw `ssh` command with `BatchMode=yes` first catches host-key prompts, passphrase prompts, or port conflicts immediately—any interactive prompt would cause a background daemon to hang silently. Binding explicitly to `127.0.0.1` prevents exposing the forwarded port on your LAN.

### Step 2: Test automatic reconnection with `autossh`
```bash
AUTOSSH_GATETIME=0 autossh -M 0 -N \
  -o BatchMode=yes \
  -o ExitOnForwardFailure=yes \
  -o ServerAliveInterval=30 \
  -o ServerAliveCountMax=3 \
  -i ~/.ssh/id_ed25519_tunnel \
  -L 127.0.0.1:15432:127.0.0.1:5432 \
  tunneluser@203.0.113.10
```
Disables `autossh`'s legacy monitoring echo port (`-M 0`) in favor of OpenSSH's built-in `ServerAliveInterval` detection, and sets `AUTOSSH_GATETIME=0` so `autossh` keeps retrying even if the initial connection fails at boot before networking is ready. Press `Ctrl+C` once you verify `127.0.0.1:15432` responds.

Confirming `autossh` interactively before writing a service file guarantees every flag and key path works under the exact user account that will run the service.

### Step 3: Manage the persistent tunnel with `systemctl`
```bash
mkdir -p ~/.config/systemd/user
cat <<'EOF' > ~/.config/systemd/user/db-tunnel.service
[Unit]
Description=Persistent SSH Tunnel to Remote DB
After=network-online.target
Wants=network-online.target

[Service]
Environment="AUTOSSH_GATETIME=0"
ExecStart=/usr/bin/autossh -M 0 -N -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -i %h/.ssh/id_ed25519_tunnel -L 127.0.0.1:15432:127.0.0.1:5432 tunneluser@203.0.113.10
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload && systemctl --user enable --now db-tunnel.service && systemctl --user status db-tunnel.service --no-pager
```
Registers `db-tunnel.service` as a user `systemd` unit, starts it immediately, and prints its `active (running)` status. (If you want the user service to start at boot before login, run `sudo loginctl enable-linger "$USER"`.)

Wrapping `autossh` in `systemctl` gives you automatic startup after reboots, structured logs via `journalctl --user -u db-tunnel.service`, and clean start/stop control.

## References
- [ssh command reference](/command/ssh)
- [autossh command reference](/command/autossh)
- [systemctl command reference](/command/systemctl)

---
slug: how-check-and-restart-systemd-service
question: How do I check if a background service like nginx is running, restart it, or enable it on boot?
alsoAsked:
  - check status of service in linux systemctl
  - restart nginx or postgres service ubuntu
  - enable service to start automatically on boot
  - systemctl reload vs restart difference
  - list all failed systemd services linux
  - stop and disable a background daemon linux
  - systemctl daemon-reload after editing service file
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ systemctl ]
relatedTasks: [ how-read-systemd-service-logs, how-find-what-is-using-a-port, how-diagnose-oom-killer-and-kernel-errors ]
status: draft
---

## Short answer
Run `systemctl status <service>` to check state and recent logs, `sudo systemctl restart <service>` to restart it, and `sudo systemctl enable --now <service>` to both start it immediately and enable it at boot.

```bash
systemctl status nginx
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check whether the service is running, enabled at boot, and healthy:
   ```bash
   systemctl status nginx --no-pager
   ```
   > Prints the unit load state, active state (`active (running)` or `failed`), main PID, memory usage, and the most recent log lines.

2. Reload configuration cleanly without dropping active connections (when supported by the service), or restart it completely:
   ```bash
   sudo systemctl reload-or-restart nginx
   ```
   > Reloads `nginx` configuration in place if supported, or performs a full restart otherwise; prints no output on success.

3. Enable the service to start automatically on boot and start it immediately if stopped:
   ```bash
   sudo systemctl enable --now nginx
   ```
   > Creates the boot target symlink and starts the unit immediately.

4. Verify the service came up cleanly:
   ```bash
   systemctl is-active nginx && systemctl is-enabled nginx
   ```
   > Prints `active` and `enabled` on two lines and exits `0`.

#### Variations
- List every currently failing systemd unit across the entire server: `systemctl --failed`
- Stop a service immediately and prevent it from starting on reboot: `sudo systemctl disable --now nginx`
- Reload unit definitions after editing a `.service` file before restarting the service: `sudo systemctl daemon-reload && sudo systemctl restart myapp`
- Manage user-level services without `sudo`: `systemctl --user status syncthing`

## How it works
`systemctl` communicates with `systemd` (PID 1 on modern Linux distributions) to manage unit files stored under `/etc/systemd/system/` and `/lib/systemd/system/`. Starting or restarting affects the current runtime state, while enabling or disabling adds or removes symlinks inside boot targets (such as `multi-user.target.wants`) so the service starts automatically on reboot.

## Common mistakes
- **Linux and macOS:** Running `sudo systemctl enable nginx` and assuming it also started the service immediately; `enable` alone only schedules startup on the next reboot—pass `--now` (`sudo systemctl enable --now nginx`) to start it right away too.
- **Linux and macOS:** Editing a `/etc/systemd/system/*.service` file and running `systemctl restart` without running `sudo systemctl daemon-reload` first, leaving `systemd` running the old cached unit definition.
- **Linux and macOS:** Running `sudo systemctl restart ssh` on a remote server after editing `/etc/ssh/sshd_config` without testing syntax first (`sudo sshd -t`)—**warning:** a syntax error can prevent SSH from restarting and lock you out of the server. Always validate config files (`nginx -t`, `sshd -t`) before reloading or restarting.

## See also
- [systemctl](/command/systemctl)
- [A service crashed or refused to start—how do I inspect its recent logs and follow new errors?](/how/how-read-systemd-service-logs)
- [My server says "address already in use"—how do I find what is using port 8080 and stop it?](/how/how-find-what-is-using-a-port)

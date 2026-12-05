---
slug: how-read-systemd-service-logs
question: A service crashed or refused to start—how do I inspect its recent logs and follow new errors?
alsoAsked:
  - view logs for a systemd service journalctl
  - follow live service logs journalctl -u -f
  - check why nginx or myapp failed to start linux
  - journalctl show only errors from last hour
  - view logs from previous boot before crash
  - journalctl output cut off on the right side
  - inspect systemd journal logs without pager
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ journalctl, systemctl ]
relatedTasks: [ how-check-and-restart-systemd-service, how-watch-live-log-file, how-diagnose-oom-killer-and-kernel-errors ]
status: draft
---

## Short answer
Run `sudo journalctl -u <service> -n 100 --no-pager` to inspect the latest 100 log lines for a service, or add `-f` to stream new log entries live.

```bash
sudo journalctl -u nginx -n 100 --no-pager
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect the last 100 log lines for a specific service without truncating long lines:
   ```bash
   sudo journalctl -u nginx -n 100 --no-pager
   ```
   > Prints the 100 most recent journal entries for `nginx.service` directly to stdout so you can read full stack traces and error messages.

2. Stream live logs for the service while reproducing the crash or restarting it in another terminal:
   ```bash
   sudo journalctl -u nginx -f
   ```
   > Displays the latest 10 lines and continuously appends new log events in real time (press `Ctrl+C` to stop).

3. Filter down to errors and higher severities within a recent time window:
   ```bash
   sudo journalctl -u nginx --since "1 hour ago" -p err --no-pager
   ```
   > Shows only `err`, `crit`, `alert`, and `emerg` messages logged by `nginx` over the past 60 minutes.

#### Variations
- Inspect logs from the *previous* boot after an unexpected crash or reboot (requires persistent journal storage in `/var/log/journal`): `sudo journalctl -u nginx -b -1 --no-pager`
- Inspect logs across two services together (for example, web server and app backend): `sudo journalctl -u nginx -u myapp -f`
- Output structured JSON fields (useful for piping into `jq` or checking exact PIDs and exit codes): `sudo journalctl -u myapp -n 20 -o json-pretty`
- Check how much disk space the systemd journal is using: `journalctl --disk-usage`

## How it works
`systemd-journald` collects standard output, standard error, and structured syslog messages from every systemd unit into an indexed binary journal. `journalctl` queries that index by unit (`-u`), boot ID (`-b`), timestamp (`--since`/`--until`), and syslog priority (`-p`) without scanning flat text log files.

## Common mistakes
- **Linux and macOS:** Running `journalctl -u nginx` without `sudo` (when your user is not in the `systemd-journal` or `adm` group), which prints `-- No entries --` and misleads you into thinking nothing was logged.
- **Linux and macOS:** Passing the wrong unit name (for example, `postgres` instead of `postgresql`); verify the exact unit name first with `systemctl list-units --type=service --all | grep -i <name>`.
- **Linux and macOS:** Running `journalctl -b -1` and getting `Specifying boot ID or boot offset has no effect, no persistent journal was found`; by default some servers store journals in volatile `/run/log/journal` RAM only—create `/var/log/journal` (`sudo mkdir -p /var/log/journal && sudo systemctl restart systemd-journald`) to retain logs across reboots.

## See also
- [journalctl](/command/journalctl)
- [systemctl](/command/systemctl)
- [How do I check if a background service like nginx is running, restart it, or enable it on boot?](/how/how-check-and-restart-systemd-service)
- [My process vanished suddenly—how do I check kernel logs to see if the OOM killer or a hardware error killed it?](/how/how-diagnose-oom-killer-and-kernel-errors)

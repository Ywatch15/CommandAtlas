---
slug: how-set-timezone-and-check-ntp-sync
question: Server timestamps look wrong—how do I check NTP clock sync and change the system timezone cleanly?
alsoAsked:
  - change timezone on ubuntu or linux server timedatectl
  - check if NTP time sync is active on linux
  - fix server clock drift and wrong log timestamps
  - list available timezones in timedatectl
  - set linux server timezone to UTC or Asia/Kolkata
  - check systemd-timesyncd or chrony NTP peer status
  - timedatectl enable NTP synchronization
category: linux
difficulty: advanced
platforms: [ unix ]
commands: [ date ]
relatedTasks: [ how-read-systemd-service-logs, how-check-and-restart-systemd-service, how-schedule-recurring-job-with-cron ]
status: draft
---

## Short answer
Inspect your current clock, timezone, and NTP sync state with `timedatectl`, enable automatic network sync with `sudo timedatectl set-ntp true`, and change the timezone cleanly with `sudo timedatectl set-timezone <Region/City>`.

```bash
timedatectl && sudo timedatectl set-timezone UTC
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check local time, UTC time, configured timezone, and whether NTP synchronization is active:
   ```bash
   timedatectl
   ```
   > Prints `Local time`, `Universal time`, `Time zone`, `System clock synchronized: yes` (or `no`), and `NTP service: active` (or `inactive`).

2. Search for the exact IANA timezone identifier you want (production servers commonly use `UTC`):
   ```bash
   timedatectl list-timezones | grep -i "kolkata"
   ```
   > Prints exact valid strings such as `Asia/Kolkata` (or search `America/New_York`, `Europe/London`, or `UTC`).

3. Update the system timezone cleanly:
   ```bash
   sudo timedatectl set-timezone Asia/Kolkata
   ```
   > Atomically updates `/etc/localtime` to point to `/usr/share/zoneinfo/Asia/Kolkata` and prints no output on success.

4. Ensure NTP clock synchronization is enabled and inspect sync health:
   ```bash
   sudo timedatectl set-ntp true && timedatectl timesync-status
   ```
   > Activates NTP sync and displays the active NTP server, stratum, offset, and poll interval (if your server uses `chrony` instead of `systemd-timesyncd`, check peers with `chronyc tracking`).

#### Variations
- Display the current time in another timezone for one command without changing the system timezone: `TZ="Asia/Kolkata" date`
- Inspect detailed `chrony` NTP sources and clock offset on RHEL/Rocky/Fedora or Ubuntu servers running `chrony`: `chronyc tracking && chronyc sources -v`
- Keep the hardware RTC clock in UTC (recommended for Linux servers): `sudo timedatectl set-local-rtc 0`
- On macOS (which does not use `timedatectl`), check and set timezone with `sudo systemsetup -gettimezone` and `sudo systemsetup -settimezone Asia/Kolkata`.

## How it works
Linux keeps the kernel system clock internally in UTC and formats local timestamps using the symlink at `/etc/localtime`. `timedatectl` talks to `systemd-timedated` over D-Bus to update that symlink cleanly and toggle the system's active NTP daemon (`systemd-timesyncd`, `chronyd`, or `ntpd`), which slews clock drift continuously so TLS checks, JWT tokens, databases, and distributed logs stay synchronized.

## Common mistakes
- **Linux and macOS:** Manually copying a timezone file over `/etc/localtime` instead of using `timedatectl set-timezone`, which breaks symlink detection and can leave `/etc/timezone` out of sync on Debian/Ubuntu.
- **Linux and macOS:** Running `sudo timedatectl set-time "..."` while NTP is active, which fails with `Automatic time synchronization is enabled`; avoid manual clock jumps on live databases or distributed systems and let NTP stay enabled (`set-ntp true`) instead.
- **Linux and macOS:** Changing the system timezone on a running server and assuming already-running daemons (like `cron`, PostgreSQL, or Java/Node processes) immediately pick up the new local timezone—long-running processes often cache `TZ` at startup, so restart affected services (especially `sudo systemctl restart cron`) after changing timezones.
- **Linux and macOS:** Leaving firewall UDP port `123` outbound blocked while wondering why `System clock synchronized` stays `no`; check `timedatectl timesync-status` or `chronyc sources` to confirm NTP packets can reach upstream time servers.

## See also
- [How do I schedule a script to run automatically every day or hour and verify my cron jobs?](/how/how-schedule-recurring-job-with-cron)
- [A service crashed or refused to start—how do I inspect its recent logs and follow new errors?](/how/how-read-systemd-service-logs)

---
slug: how-schedule-recurring-job-with-cron
question: How do I schedule a script to run automatically every day or hour and verify my cron jobs?
alsoAsked:
  - schedule a cron job in linux crontab
  - run bash script every day at 2am cron
  - list all existing cron jobs for current user
  - why does my script work in terminal but fail in cron
  - crontab -e syntax five stars explained
  - log cron job output and errors to a file
  - edit root crontab safely linux
category: cron
difficulty: intermediate
platforms: [ unix ]
commands: [ crontab ]
relatedTasks: [ how-set-and-inspect-environment-variables, how-fix-permission-denied-script, how-save-output-and-see-it-on-screen ]
status: draft
---

## Short answer
Back up your existing schedule with `crontab -l`, edit your crontab safely with `crontab -e`, and use absolute paths plus log redirection (`>> /path/to/job.log 2>&1`) on every scheduled line.

```bash
crontab -e
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List your current scheduled cron jobs and save a backup copy before editing:
   ```bash
   crontab -l | tee ~/crontab.bak
   ```
   > Prints all currently active cron entries (or `no crontab for <user>`) and saves a backup in `~/crontab.bak`.

2. Open your crontab in your default editor:
   ```bash
   crontab -e
   ```
   > Opens a temporary buffer where you can add a schedule line such as `0 2 * * * /usr/local/bin/backup.sh >> /home/alex/backup.log 2>&1` (minute `0`, hour `2`, every day of month `*`, every month `*`, every day of week `*`), then validates syntax when you save and exit.

3. Confirm the new schedule was installed cleanly:
   ```bash
   crontab -l
   ```
   > Prints your updated crontab exactly as stored by the cron daemon.

#### Variations
- Use readable schedule shortcuts instead of five time fields: `@hourly /usr/local/bin/sync.sh`, `@daily /usr/local/bin/backup.sh`, or `@reboot /usr/local/bin/startup.sh`
- Run a script every 15 minutes: `*/15 * * * * /usr/local/bin/check-health.sh >> /var/log/health.log 2>&1`
- View or edit another user's or root's crontab: `sudo crontab -u www-data -l` or `sudo crontab -e`
- Check cron execution logs on Debian/Ubuntu (`grep CRON /var/log/syslog` or `sudo journalctl -u cron -n 50`) or RHEL/Fedora (`sudo journalctl -u crond -n 50`)

## How it works
The background `cron` daemon wakes once per minute, checks per-user crontabs (managed via `crontab`) and system tables (`/etc/crontab`, `/etc/cron.d/*`), and spawns matching commands inside a minimal non-interactive shell environment (`/bin/sh` with a restricted default `PATH`).

## Common mistakes
- **Linux and macOS:** Accidentally typing `crontab -r` instead of `crontab -e` (`r` sits directly beside `e` on standard keyboards)—**warning:** `crontab -r` deletes your entire crontab immediately with no confirmation on most systems. Always back up first with `crontab -l > ~/crontab.bak` so you can restore instantly via `crontab ~/crontab.bak`.
- **Linux and macOS:** Relying on interactive shell `PATH` or environment variables (such as NVM `node`, virtualenv `python`, or `~/.bashrc` exports); cron runs with a minimal `PATH=/usr/bin:/bin`, so use full binary paths (`/usr/bin/python3`) or explicitly declare `PATH=...` at the top of your crontab.
- **Linux and macOS:** Putting an unescaped `%` sign inside a cron command (for example, `date +%F`); cron interprets `%` as a newline and feeds the rest as stdin, so escape every percent sign as `\%` (`date +\%F`).

## See also
- [crontab](/command/crontab)
- [How do I check my PATH and environment variables, or set a variable for one command vs permanently?](/how/how-set-and-inspect-environment-variables)
- [Linux says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-fix-permission-denied-script)

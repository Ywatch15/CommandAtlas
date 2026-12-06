---
slug: schedule-a-recurring-backup
title: Schedule a Recurring Backup
category: cron
difficulty: intermediate
tags: [backup, cron, automation, scheduling]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: tar
    note: Test the exact backup archive command manually first to confirm paths and permissions.
  - command: crontab
    note: Install the scheduled job into your user crontab using full paths and log redirection.
  - command: cron
    note: Confirm the cron daemon is active so scheduled jobs actually execute.
  - command: tail
    note: Check the backup log file after the first scheduled run to verify completion.
relatedWorkflows: [archive-and-rotate-logs, write-a-safe-backup-script, free-up-disk-space]
status: draft
---

## Overview
Manual backups are easy to forget, while untested cron jobs often fail silently because cron runs with a minimal `PATH` and no interactive shell environment. This workflow tests your archive command first, schedules it cleanly in `crontab`, verifies the `cron` daemon is running, and checks the job's log output. Targets Linux shells (cron is also available on macOS, though `launchd` is preferred there); requires write permission to the backup destination.

## Workflow Execution

### Step 1: Test the backup command manually with `tar`
```bash
mkdir -p /home/alex/backups
/usr/bin/tar -czf /home/alex/backups/project-$(date +\%Y-\%m-\%d).tar.gz -C /home/alex project && ls -lh /home/alex/backups/
```
Creates a gzip-compressed backup of `/home/alex/project` (run without backslashes before `%` when testing in your interactive shell: `$(date +%Y-%m-%d)`) and lists the resulting archive size. Confirm the file is non-empty and extracts cleanly with `tar -tzf`.

Always prove the exact command works interactively before scheduling it. Using absolute paths (`/usr/bin/tar`, `/home/alex/...`) from the start prevents the most common cron failure: `command not found` or relative-path errors when cron runs from your home directory with a minimal `PATH`.

### Step 2: Add the recurring schedule with `crontab`
```bash
crontab -e
```
Opens your user crontab in your default editor. Add the following line to run the backup daily at 02:30 AM and log both stdout and stderr (note that `%` must be escaped as `\%` inside `crontab`):
```cron
30 2 * * * /usr/bin/tar -czf /home/alex/backups/project-$(/usr/bin/date +\%Y-\%m-\%d).tar.gz -C /home/alex project >> /home/alex/backups/backup.log 2>&1
```
Save and exit, then confirm the saved schedule with `crontab -l`.

Always edit with `crontab -e` rather than editing files under `/var/spool/cron/` directly, because `crontab` validates syntax before installing and signals the daemon to reload. Redirecting `>> backup.log 2>&1` ensures any errors are captured instead of vanishing silently.

### Step 3: Verify the scheduling daemon is running with `cron`
```bash
systemctl is-active cron 2>/dev/null || systemctl is-active crond 2>/dev/null || pgrep -a cron
```
Confirms the `cron` (Debian/Ubuntu) or `crond` (RHEL/Fedora) background daemon is actively running (`active` or a running PID). If it is stopped, enable and start it with `sudo systemctl enable --now cron` (or `crond`).

A valid crontab entry never fires if the `cron` daemon is stopped or not installed on a minimal server or container image. Checking this right after `crontab -e` prevents waiting until tomorrow only to discover nothing ran.

### Step 4: Verify the scheduled run output with `tail`
```bash
tail -n 30 /home/alex/backups/backup.log && ls -lht /home/alex/backups/ | head -n 5
```
Displays the most recent lines written by your cron job alongside the newest backup archives sorted by modification time. For a quick first verification, temporarily schedule the job 2 minutes ahead, confirm the new `.tar.gz` appears and `backup.log` shows no errors, then change the schedule back to `30 2 * * *`.

Checking `tail` after a real cron-triggered run confirms that non-interactive cron permissions, escaped `\%` characters, and full paths all work as intended.

## References
- [tar command reference](/command/tar)
- [crontab command reference](/command/crontab)
- [cron command reference](/command/cron)
- [tail command reference](/command/tail)

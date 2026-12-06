---
slug: watch-live-logs
title: Watch Live Logs and Filter Errors
category: linux
difficulty: beginner
tags: [logs, monitoring, grep, debugging]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: tail
    note: Stream new lines appended to an active log file in real time.
  - command: grep
    note: Filter the live stream down to errors and warnings with line-buffered output.
  - command: less
    note: Open the log file to search backward and inspect surrounding context around an error.
  - command: watch
    note: Poll error counts or log file growth repeatedly on a fixed interval.
relatedWorkflows: [search-and-copy-logs, investigate-service-failure, analyze-web-server-logs]
status: draft
---

## Overview
Busy applications can write hundreds of informational lines per second, making raw log files impossible to read by eye during an incident. This workflow streams live output, filters out noise without buffering delays, lets you scroll back for context, and tracks whether error volume is rising or falling. Targets Linux and macOS shells; requires read access (or `sudo`) on the target log file.

## Workflow Execution

### Step 1: Stream live log entries with `tail`
```bash
tail -n 50 -F /var/log/myapp/app.log
```
Prints the last 50 lines of `app.log` and keeps streaming new lines as they are written (`Ctrl+C` exits). Using uppercase `-F` instead of lowercase `-f` follows the filename even if `logrotate` renames and recreates `app.log` mid-session.

Starting with `tail -F` confirms the service is actively writing logs and lets you see the log format (timestamps, severity labels, JSON keys) before you write a filter pattern.

### Step 2: Filter the live stream for errors with `grep`
```bash
tail -n 50 -F /var/log/myapp/app.log | grep --line-buffered -iE "error|warn|exception|fatal"
```
Streams only lines matching error or warning keywords, ignoring noisy `INFO` and `DEBUG` traffic. Passing `--line-buffered` forces `grep` to flush every matching line immediately instead of holding output in an internal 4 KB buffer.

Without `--line-buffered`, a piped `tail | grep` often looks completely frozen until enough matches accumulate to fill the pipe buffer, which can make you miss live failures during a deploy.

### Step 3: Inspect surrounding context with `less`
```bash
less +G /var/log/myapp/app.log
```
Opens the log file positioned at the very bottom (`+G`) without loading the entire multi-gigabyte file into RAM. Press `?ERROR` to search backward for the last error, `n` for earlier matches, `Shift+F` to enter live-follow mode (`Ctrl+C` to pause), and `q` to quit.

A filtered `grep` line rarely shows the request ID or stack trace that occurred three lines earlier. Switching to `less +G` gives you full upward and downward context around the exact failure you spotted in Step 2.

### Step 4: Track error rate over time with `watch`
```bash
watch -n 5 -d 'tail -n 500 /var/log/myapp/app.log | grep -icE "error|exception"'
```
Re-runs the error count across the last 500 lines every 5 seconds (`-n 5`) and highlights changes (`-d`). Press `Ctrl+C` when finished.

Watching a rolling error count tells you immediately whether a fix or rollback is actually reducing error volume, without manually re-running commands or reading every line.

## References
- [tail command reference](/command/tail)
- [grep command reference](/command/grep)
- [less command reference](/command/less)
- [watch command reference](/command/watch)

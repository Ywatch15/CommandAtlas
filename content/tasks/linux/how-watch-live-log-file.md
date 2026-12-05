---
slug: how-watch-live-log-file
question: How do I watch a log file update in real time as my app runs?
alsoAsked:
  - tail log file live in linux
  - monitor log file changes in real time
  - stream new lines of a log file terminal
  - tail -f vs tail -F explained
  - follow multiple log files at once linux
  - watch log file and filter for errors live
  - stop tail -f running in terminal
category: text-processing
difficulty: beginner
platforms: [ unix ]
commands: [ tail, grep ]
relatedTasks: [ how-view-first-or-last-lines, how-view-file-contents, how-read-systemd-service-logs, how-save-output-and-see-it-on-screen ]
status: draft
---

## Short answer
Run `tail -F <logfile>` to stream new lines as they are written to the file and keep following even if the log rotates.

```bash
tail -F /var/log/nginx/error.log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print the last 50 lines and stream all newly appended lines in real time:
   ```bash
   tail -n 50 -F /var/log/app.log
   ```
   > Prints the 50 most recent lines immediately, then keeps the terminal open displaying every new line appended to `/var/log/app.log` (press `Ctrl+C` to stop).

2. Filter the live stream for specific keywords such as errors:
   ```bash
   tail -F /var/log/app.log | grep --line-buffered -i "error"
   ```
   > Displays only matching lines in real time without buffering output into delayed chunks.

#### Variations
- Watch multiple log files simultaneously with filename headers printed as each updates: `tail -F /var/log/nginx/access.log /var/log/nginx/error.log`
- Follow a log inside `less` so you can press `Ctrl+C` to pause and scroll backward, then `Shift+F` to resume following: `less +F /var/log/app.log`
- Automatically stop following when a specific process ID exits (GNU/Linux `tail` only; not supported on macOS BSD `tail`): `tail -f --pid=12345 /var/log/app.log`

## How it works
`tail -f` opens the file and watches its file descriptor for appended bytes. `tail -F` (equivalent to `--follow=name --retry` on GNU/Linux and filename-following on macOS/BSD) watches the path name instead, so when a log rotator renames `app.log` to `app.log.1` and creates a fresh `app.log`, `tail` automatically switches to the new file.

## Common mistakes
- **Linux and macOS:** Using lowercase `tail -f` on production logs managed by `logrotate`; once the file rotates at midnight or a size limit, `tail -f` silently stalls on the renamed old file—use uppercase `tail -F` instead.
- **Linux and macOS:** Chaining multiple `grep` filters after `tail -F` without `--line-buffered`, which makes output appear frozen because standard pipes buffer 4 KB before flushing; pass `--line-buffered` to each intermediate `grep`.
- **Linux and macOS:** Trying to follow a systemd service that logs only to the systemd journal instead of a flat text file; use `journalctl -u <service> -f` for journald logs.

## See also
- [tail](/command/tail)
- [grep](/command/grep)
- [How do I print just the first 20 or last 50 lines of a huge file?](/how/how-view-first-or-last-lines)
- [A service crashed or refused to start—how do I inspect its recent logs and follow new errors?](/how/how-read-systemd-service-logs)

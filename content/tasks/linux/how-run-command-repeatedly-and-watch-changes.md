---
slug: how-run-command-repeatedly-and-watch-changes
question: How do I re-run a diagnostic command every 2 seconds and highlight what changes?
alsoAsked:
  - repeat linux command every 2 seconds watch
  - watch command highlight differences in output
  - monitor folder size or disk usage live with watch
  - watch command with pipes and quotes linux
  - watch stop automatically when output changes
  - watch command not found on macos alternative
  - preserve colors inside linux watch command
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ watch ]
relatedTasks: [ how-check-ram-and-swap-usage, how-check-disk-space-left, how-watch-live-log-file, how-check-running-processes ]
status: draft
---

## Short answer
Run `watch -n 2 -d '<command>'` (wrapping pipelines in single quotes) to re-run the command every 2 seconds in a full-screen view and highlight every character that changes.

```bash
watch -n 2 -d 'df -h /'
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Re-run a command every 2 seconds and highlight differences between updates:
   ```bash
   watch -n 2 -d 'free -h'
   ```
   > Clears the screen, displays a header with the interval and current timestamp, refreshes `free -h` every 2 seconds, and highlights changed numbers (press `Ctrl+C` to exit).

2. Wrap commands containing pipes, redirects, or shell variables in single quotes so they re-evaluate on every refresh:
   ```bash
   watch -n 2 -d 'ss -tulpn | head -n 20'
   ```
   > Passes the entire pipeline string to `sh -c` on every 2-second tick rather than piping `watch` itself into `head`.

3. Keep highlights sticky across refreshes so you can spot any value that changed since you started watching:
   ```bash
   watch -n 2 -d=cumulative 'ls -lh /var/backups'
   ```
   > Keeps changed file sizes highlighted permanently until you stop `watch` (note `-d=cumulative` is supported by Linux `procps` `watch`).

#### Variations
- Exit automatically the instant a command's output changes (for example, waiting for a deploy file or DNS record to update): `watch -n 5 -g 'dig +short example.com A'`
- Preserve ANSI color codes from commands like `ls --color=always` or `ip -c`: `watch -n 2 -c 'ip -br -c addr'`
- Run a command faster than 1 second (for example, every 0.5 seconds): `watch -n 0.5 'cat /proc/loadavg'`
- Use a portable loop on macOS where `watch` is not pre-installed (or install it with `brew install watch`): `while true; do clear; date; ls -lh /tmp; sleep 2; done`

## How it works
`watch` runs your command string repeatedly through `/bin/sh -c` at a fixed interval (`-n`, defaulting to 2 seconds), redraws output into a full-screen curses buffer without scrolling your terminal history, and diffs consecutive screens character by character when `-d` (`--differences`) is active.

## Common mistakes
- **Linux and macOS:** Forgetting to quote pipes (`watch -n 2 ps aux | grep node` instead of `watch -n 2 'ps aux | grep "[n]ode"'`); without quotes, your shell pipes `watch`'s full-screen curses output into `grep`, breaking the display completely.
- **Linux and macOS:** Using double quotes around shell variables or command substitutions (`watch -n 2 "date; echo $SECONDS"`), which expands them once before `watch` starts; always use single quotes (`'...'`) so they evaluate fresh every interval.
- **Linux and macOS:** Expecting `watch` to recognize your interactive Bash/Zsh aliases or shell functions; `watch` runs commands in a non-interactive `/bin/sh`, so pass the real command and flags explicitly.

## See also
- [watch](/command/watch)
- [How do I watch a log file update in real time as my app runs?](/how/how-watch-live-log-file)
- [How do I check how much memory (RAM) and swap space my system is using?](/how/how-check-ram-and-swap-usage)
- [My disk is full—how do I check how much free space is left on each drive?](/how/how-check-disk-space-left)

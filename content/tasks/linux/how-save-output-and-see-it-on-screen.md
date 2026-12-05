---
slug: how-save-output-and-see-it-on-screen
question: How do I save a command's output (including errors) to a log file while still watching it live?
alsoAsked:
  - save terminal output to file and display on screen
  - tee command with stderr and stdout linux
  - append command output to log file while watching
  - pipe output to sudo tee to write root file
  - capture stdout and stderr together with tee
  - why is tee missing error messages from my script
  - preserve exit code when piping to tee
category: unix
difficulty: intermediate
platforms: [ unix ]
commands: [ tee ]
relatedTasks: [ how-watch-live-log-file, how-keep-command-running-after-ssh-disconnect, how-view-file-contents ]
status: draft
---

## Short answer
Redirect `stderr` into `stdout` with `2>&1` and pipe into `tee <logfile>` so you see all output and errors live while saving a copy to disk.

```bash
./deploy.sh 2>&1 | tee deploy.log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Run a command, merging standard error (`2`) into standard output (`1`), and write to both the terminal and a log file:
   ```bash
   ./deploy.sh 2>&1 | tee deploy.log
   ```
   > Displays both normal output and error messages on your screen in real time while overwriting `deploy.log` with the exact same text.

2. Append to an existing log file instead of overwriting it:
   ```bash
   ./deploy.sh 2>&1 | tee -a deploy.log
   ```
   > Keeps previous log entries in `deploy.log` and appends the new run to the bottom.

3. Confirm the saved log captured the output:
   ```bash
   tail -n 20 deploy.log
   ```
   > Prints the last 20 lines recorded in `deploy.log`.

#### Variations
- Use Bash/Zsh shorthand for `2>&1 |`: `./deploy.sh |& tee deploy.log` (not portable to POSIX `/bin/sh`)
- Write to a root-owned config file when normal redirection fails with `Permission denied`: `echo "127.0.0.1 myapp.local" | sudo tee -a /etc/hosts >/dev/null`
- Preserve the failing exit code of the left-hand command in Bash/Zsh scripts (otherwise `$?` reflects `tee`'s exit code `0`): `set -o pipefail; ./deploy.sh 2>&1 | tee deploy.log`
- Save to two log files simultaneously: `./deploy.sh 2>&1 | tee latest.log "run-$(date +%F).log"`

## How it works
Like a T-shaped pipe fitting, `tee` reads bytes from standard input and writes identical copies simultaneously to standard output (your terminal) and one or more file paths. Because shell pipes (`|`) carry only `stdout` (file descriptor `1`), adding `2>&1` before the pipe merges `stderr` (file descriptor `2`) into the stream so errors are saved too.

## Common mistakes
- **Linux and macOS:** Forgetting `2>&1` (`./deploy.sh | tee deploy.log`), which shows errors on screen but leaves `deploy.log` missing every error message; always redirect `2>&1` before `| tee`.
- **Linux and macOS:** Forgetting `-a` when running `sudo tee /etc/hosts` or `tee existing.log`—**warning:** without `-a`, `tee` truncates and overwrites the entire target file immediately. Double-check `-a` whenever updating existing config or log files.
- **Linux and macOS:** Writing `sudo echo "line" >> /etc/file` and hitting `Permission denied` because your unprivileged shell opens the redirect before `sudo` runs; pipe into `sudo tee -a /etc/file` instead.

## See also
- [tee](/command/tee)
- [How do I watch a log file update in real time as my app runs?](/how/how-watch-live-log-file)
- [My long-running script dies when I close SSH—how do I keep a job running in the background?](/how/how-keep-command-running-after-ssh-disconnect)

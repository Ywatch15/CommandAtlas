---
slug: how-keep-command-running-after-ssh-disconnect
question: My long-running script dies when I close SSH—how do I keep a job running in the background?
alsoAsked:
  - keep script running after closing ssh terminal
  - nohup command in background with log file
  - tmux detach and reattach session ssh
  - prevent ssh disconnect from killing long process
  - run background command that survives logout linux
  - nohup vs tmux which should I use
  - disconnect from ssh without stopping build or backup
category: processes
difficulty: intermediate
platforms: [ unix ]
commands: [ nohup, tmux, ps, tail ]
relatedTasks: [ how-pause-and-background-running-command, how-watch-live-log-file, how-check-running-processes, how-stop-frozen-or-runaway-process ]
status: draft
---

## Short answer
For interactive sessions you want to check back on later, run the job inside `tmux`; for a quick fire-and-forget command, run `nohup <command> > job.log 2>&1 < /dev/null &`.

```bash
nohup ./backup.sh > backup.log 2>&1 < /dev/null &
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Option A (Best for interactive monitoring and reattaching): Start a named `tmux` session:
   ```bash
   tmux new -s migration
   ```
   > Opens a persistent terminal session named `migration` that stays alive on the server even if SSH drops.

2. Inside `tmux`, start your long-running command, then detach cleanly by pressing `Ctrl+B` followed by `d`:
   ```bash
   ./run-migration.sh
   ```
   > Prints `[detached (from session migration)]` when you press `Ctrl+B` then `d`, returning you to your normal SSH shell while the script keeps running.

3. Later (even from a new SSH connection), list and reattach to your session:
   ```bash
   tmux ls && tmux attach -t migration
   ```
   > Lists active sessions and drops you right back into the live terminal output of `migration`.

4. Option B (No `tmux` installed — fire-and-forget with `nohup`): Start the command detached from hangup signals and redirect all I/O:
   ```bash
   nohup ./backup.sh > backup.log 2>&1 < /dev/null &
   ```
   > Prints the background job number and PID (such as `[1] 24910`); monitor its progress anytime with `tail -F backup.log` and confirm it is running with `ps -p 24910`.

#### Variations
- Detach a job you *already* started in Bash without `nohup` (pause with `Ctrl+Z`, resume with `bg`, then remove it from the shell's job table): `disown -h %1`
- Check output of a `nohup` job started without explicit log redirection: `tail -F nohup.out`
- Run a one-off command inside a detached `tmux` session in a single line: `tmux new -d -s build './build.sh 2>&1 | tee build.log'`

## How it works
When an SSH connection closes, the kernel sends `SIGHUP` (hangup) to every process attached to that terminal, killing foreground and normal background jobs. `nohup` configures the process to ignore `SIGHUP` so it survives logout, while `tmux` runs a background server process that owns a virtual terminal—letting your job continue untouched whether your SSH session disconnects intentionally or crashes.

## Common mistakes
- **Linux and macOS:** Running `nohup ./backup.sh &` without redirecting stdin/stdout/stderr (`> backup.log 2>&1 < /dev/null`), which can cause your SSH client to hang on `exit` waiting for open file descriptors to close.
- **Linux and macOS:** Typing `exit` inside `tmux` instead of detaching with `Ctrl+B` then `d`; typing `exit` closes the `tmux` pane and terminates the session rather than detaching it.
- **Linux and macOS:** Using `nohup` or `tmux` for permanent production web servers or APIs that must restart automatically after a server reboot; configure a proper `systemd` service unit for always-on daemons instead.

## See also
- [nohup](/command/nohup)
- [tmux](/command/tmux)
- [I started a slow command in the foreground—how do I pause it, move it to the background, or bring it back?](/how/how-pause-and-background-running-command)
- [How do I watch a log file update in real time as my app runs?](/how/how-watch-live-log-file)

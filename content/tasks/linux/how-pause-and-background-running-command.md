---
slug: how-pause-and-background-running-command
question: I started a slow command in the foreground—how do I pause it, move it to the background, or bring it back?
alsoAsked:
  - move running command to background linux
  - ctrl+z pause process and resume with bg or fg
  - list background jobs in current terminal
  - bring paused vim or script back to foreground
  - bash job control jobs bg fg explained
  - accidentally pressed ctrl+z how to resume program
  - kill a stopped background job in bash
category: bash
difficulty: intermediate
platforms: [ unix ]
commands: [ jobs, bg, fg, kill ]
relatedTasks: [ how-keep-command-running-after-ssh-disconnect, how-stop-frozen-or-runaway-process, how-check-running-processes ]
status: draft
---

## Short answer
Press `Ctrl+Z` to pause the foreground command, run `bg` to resume it in the background, `jobs -l` to list active jobs, and `fg %1` to bring job 1 back to the foreground.

```bash
jobs -l && bg %1
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Press `Ctrl+Z` while the slow command is running in your terminal:
   ```bash
   # Press Ctrl+Z on your keyboard
   ```
   > Sends `SIGTSTP` to pause execution, frees your shell prompt, and prints a job ID such as `[1]+  Stopped                 tar -czf backup.tar.gz /data`.

2. List all paused and background jobs in your current shell along with their PIDs:
   ```bash
   jobs -l
   ```
   > Displays each job number (`[1]`), PID, state (`Stopped` or `Running`), and command line.

3. Resume the paused job in the background so you can keep typing in the same terminal:
   ```bash
   bg %1
   ```
   > Sends `SIGCONT` to job 1 so it continues running in the background and prints `[1]+ tar -czf backup.tar.gz /data &`.

4. Bring the background job back to the foreground whenever you need to interact with it or stop it with `Ctrl+C`:
   ```bash
   fg %1
   ```
   > Reattaches job 1 to your terminal input and prints the command name.

#### Variations
- Start a command directly in the background from the beginning by appending `&`: `./generate-report.sh > report.log 2>&1 &`
- Terminate a specific job cleanly by job spec instead of looking up its PID: `kill %1`
- Detach a background job in Bash so closing the terminal will not send it `SIGHUP`: `disown -h %1`
- Wait for all background jobs started in the current shell or script to finish before continuing: `wait`

## How it works
POSIX shells manage job control within your current terminal session using signals: `Ctrl+Z` sends `SIGTSTP` (suspend), `bg` sends `SIGCONT` while leaving the shell prompt active, and `fg` sends `SIGCONT` and hands terminal focus back to that job. Job numbers (`%1`, `%2`) are scoped strictly to the shell window where they were started.

## Common mistakes
- **Linux and macOS:** Closing the SSH terminal after moving a job to the background with `bg`, which kills the job with `SIGHUP` unless you also run `disown -h %1` (or started it inside `tmux`/`nohup`).
- **Linux and macOS:** Backgrounding an interactive command (like `vim` or a command waiting for a `sudo` password); it immediately pauses again with `Stopped (tty input)` until you pull it back with `fg`.
- **Linux and macOS:** Forgetting you paused `vim` with `Ctrl+Z` and opening the same file in a second `vim` instance, triggering swap-file warnings; check `jobs` first and run `fg` to return to the paused editor.

## See also
- [jobs](/command/jobs)
- [bg](/command/bg)
- [fg](/command/fg)
- [My long-running script dies when I close SSH—how do I keep a job running in the background?](/how/how-keep-command-running-after-ssh-disconnect)
- [How do I stop a thing running forever or kill a frozen program safely before resorting to force-kill?](/how/how-stop-frozen-or-runaway-process)

---
slug: how-keep-program-running-after-closing-terminal
question: My long-running script stops the moment I close my terminal—how do I keep it running in the background?
alsoAsked:
- keep command running after closing ssh or terminal
- run script in background after exit
- nohup command in linux and macos
- script dies when terminal closes
- detach process from terminal
- how to stop process from getting SIGHUP
category: processes
difficulty: intermediate
platforms: [unix]
commands: [nohup, ps]
relatedTasks: [how-see-parent-and-child-process-tree, how-pause-and-resume-running-process, how-check-how-long-process-has-been-running]
status: draft
---

## Short answer
Prefix your command with `nohup` and append `&` so it ignores hangup signals and stays running after you close the terminal.
- **Linux and macOS:** `nohup ./my-script.sh > output.log 2>&1 &`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Start the script detached from hangup signals and redirect output to a log file:
   ```bash
   nohup ./my-script.sh > output.log 2>&1 &
   ```
   > Prints the background job number and PID, redirects stdout and stderr to `output.log`, and keeps running after the shell exits.
2. Confirm the process is still running using `ps`:
   ```bash
   ps -fp <PID>
   ```
   > Shows the process row with its PID, PPID, elapsed/start info, and command line.
#### Variations
- Keep `nohup.out` in the current directory when omitting output redirection: `nohup ./my-script.sh &`
- For persistent interactive sessions across disconnects, consider a terminal multiplexer such as `tmux` or a service manager such as `systemd` user units.
#### Gotchas
- Windows has no `nohup` equivalent; use `Start-Process` in PowerShell or `start` in Command Prompt to launch background processes.

## How it works
Closing a terminal typically sends `SIGHUP` (hangup) to processes attached to that controlling terminal. `nohup` sets the process to ignore `SIGHUP` and redirects standard output to `nohup.out` if stdout is a terminal, allowing the process to continue after the session ends.

## Common mistakes
- **Linux and macOS:** Starting a job with `&` alone without `nohup` or detaching still exposes it to `SIGHUP` when the terminal session closes.
- **Linux and macOS:** Forgetting to redirect output or check `nohup.out` can leave logs scattered or hard to inspect later.

## See also
- [nohup](/command/nohup)
- [ps](/command/ps)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
- [How do I temporarily freeze a runaway or noisy program and resume it later without killing it?](/how/how-pause-and-resume-running-process)

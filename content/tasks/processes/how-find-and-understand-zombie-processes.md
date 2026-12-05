---
slug: how-find-and-understand-zombie-processes
question: Why do I see "zombie" or defunct processes in my process list, and how do I find their parent to clear them?
alsoAsked:
- what is a zombie or defunct process in linux
- why does kill -9 not kill a zombie process
- find parent PID of zombie process
- how to remove defunct processes in linux or macos
- ps find all processes in Z state
- clear zombie processes by restarting parent
- do zombie processes use CPU or RAM
category: processes
difficulty: intermediate
platforms: [unix]
commands: [ps, pstree, kill]
relatedTasks: [how-see-parent-and-child-process-tree, how-force-kill-stuck-process, how-close-frozen-program-safely]
status: draft
---

## Short answer
A zombie (`Z` / `<defunct>`) process is already dead and cannot be killed with `kill -9`; find its parent PID (`PPID`) and notify or restart the parent so the entry is reaped.
- **Linux and macOS:** `ps -eo pid,ppid,stat,user,comm | awk 'NR==1 || $3 ~ /Z/'`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List all zombie processes along with their parent PID (`PPID`):
   ```bash
   ps -eo pid,ppid,stat,user,comm | awk 'NR==1 || $3 ~ /Z/'
   ```
   > Prints every process whose `STAT` column contains `Z` (zombie/defunct) alongside its `PPID` in column 2.
2. Inspect the parent process that failed to reap the zombie (replace `4821` with the `PPID` from step 1):
   ```bash
   ps -fp 4821
   ```
   > Shows the parent's user, start time and full command so you know which service or script is responsible.
3. Ask the parent to reap finished children by sending `SIGCHLD` (harmless if the parent handles it):
   ```bash
   kill -s SIGCHLD 4821
   ```
   > Nudges the parent process to call `wait()` and collect the zombie's exit status; check step 1 again to see if the zombie cleared.
4. If zombies keep piling up and `SIGCHLD` does not clear them, gracefully restart or stop the *parent* process (never PID `1`):
   ```bash
   kill 4821
   ```
   > Stops the buggy parent so PID `1` (`systemd`/`launchd`) adopts and immediately reaps the orphaned zombies.
#### Variations
- Visualize the full parent chain leading to a zombie on Linux: `pstree -sp 19002`
#### Gotchas
- Windows has no Unix-style zombie (`Z`) process state; terminated Windows processes only linger briefly as kernel objects if another process still holds an open handle to them.
- **Warning:** Never try to kill PID `1` (`init`/`systemd`/`launchd`); if a zombie's `PPID` is `1`, PID `1` will normally reap it automatically unless the kernel itself is stuck.

## How it works
When a Unix process exits, the kernel frees its memory, CPU and open files immediately, but keeps a tiny entry in the process table holding its PID and exit code until its parent calls `wait()` or `waitpid()`. Until the parent collects that exit status, the dead entry appears in `Z` (`<defunct>`) state. A handful of zombies consume virtually zero RAM or CPU, though thousands can eventually exhaust available PIDs.

## Common mistakes
- **Linux and macOS:** Repeatedly running `kill -9 <zombie-PID>`; a zombie is already terminated and ignores all signals, including `SIGKILL`. You must address its *parent* (`PPID`).
- **Linux and macOS:** Stopping a critical parent daemon (like a database or web server) in panic over 1 or 2 harmless zombies without first checking whether the zombie count is actually growing.

## See also
- [ps](/command/ps)
- [pstree](/command/pstree)
- [kill](/command/kill)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
- [A frozen program ignores normal close requests—when and how should I force-kill it?](/how/how-force-kill-stuck-process)

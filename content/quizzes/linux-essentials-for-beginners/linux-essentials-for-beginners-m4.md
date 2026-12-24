---
title: Module 4 quiz — Processes, storage, and troubleshooting
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command prints system uptime together with 1-, 5-, and 15-minute load averages?
    options: ["free -h", "uptime", "lsblk", "jobs"]
    answer: 1
    explain: "`uptime` shows how long the system has been running and its load averages. `free -h` reports memory and swap usage instead."
    commandRef: uptime
  - id: q2
    type: mcq
    prompt: Which command displays parent-child process relationships as a tree?
    options: ["pstree", "ps -q", "jobs", "df -h"]
    answer: 0
    explain: "`pstree` formats active processes into a hierarchy showing which parent spawned each child. `jobs` lists only background jobs owned by your current shell."
    commandRef: pstree
  - id: q3
    type: mcq
    prompt: Which signal should you try first when stopping a stuck process cleanly so it can flush data and remove temp files?
    options: ["SIGKILL (-9)", "SIGTERM (-15)", "SIGSTOP (-19)", "SIGHUP (-1)"]
    answer: 1
    explain: "`SIGTERM` (default for `kill`) asks the process to shut down gracefully. `SIGKILL` (`-9`) forces immediate termination with no cleanup chance."
    commandRef: kill
  - id: q4
    type: multi
    prompt: Which two commands let you move a suspended or background command inside your current terminal session?
    options:
      - "`fg` to bring a job back to the foreground"
      - "`bg` to resume a stopped job in the background"
      - "`umount` to detach a foreground command"
      - "`lsblk` to list shell jobs"
    answer: [0, 1]
    explain: "`fg` and `bg` control job placement within the current shell session. `umount` and `lsblk` manage storage devices, not shell jobs."
    commandRef: fg
  - id: q5
    type: mcq
    prompt: In `free -h` output, which column best shows how much RAM is actually ready for new programs without swapping?
    options: ["free", "available", "shared", "swap"]
    answer: 1
    explain: "`available` includes reclaimable disk cache that Linux can drop immediately when apps need memory. `free` ignores reclaimable cache and looks artificially low."
    commandRef: free
  - id: q6
    type: mcq
    prompt: Which command lists disks, partitions, sizes, and mount points in a tree layout?
    options: ["lsblk", "top", "pkill", "jobs"]
    answer: 0
    explain: "`lsblk` enumerates block devices and partitions alongside their mount points. `top` displays live CPU and memory usage for processes."
    commandRef: lsblk
  - id: q7
    type: fix
    prompt: Which command is wrong when you want to check why a systemd service named `nginx` failed to start?
    options: ["systemctl status nginx", "journalctl -u nginx -n 30", "kill -9 nginx", "systemctl is-active nginx"]
    answer: 2
    explain: "`kill -9 nginx` expects a numeric PID rather than a service name and does not inspect failure logs. Use `systemctl status` and `journalctl -u` to diagnose failures."
    commandRef: journalctl
  - id: q8
    type: mcq
    prompt: Before running a repair check or unplugging an external drive mounted at `/mnt/usb`, which command should you run?
    options: ["umount /mnt/usb", "mount /mnt/usb", "rm -r /mnt/usb", "free /mnt/usb"]
    answer: 0
    explain: "`umount /mnt/usb` flushes pending writes and detaches the filesystem cleanly. Running `rm -r /mnt/usb` would delete files on the drive instead of unmounting it."
    commandRef: umount
  - id: q9
    type: mcq
    prompt: Why should you verify matching processes before running `pkill <pattern>`?
    options:
      - "`pkill` matches command names broadly and can stop unintended processes"
      - "`pkill` can only stop root-owned services"
      - "`pkill` deletes executables from disk"
      - "`pkill` requires rebooting the machine"
    answer: 0
    explain: "`pkill` signals every process matching the pattern, so a short substring can hit unrelated jobs. Previewing matches first prevents accidental kills."
    commandRef: pkill
  - id: q10
    type: mcq
    prompt: Which command shows live CPU and memory consumers interactively inside a standard terminal?
    options: ["top", "cat", "chmod", "mount"]
    answer: 0
    explain: "`top` refreshes process CPU and memory stats continuously in place. `cat` only prints file contents once."
    commandRef: top
status: draft
---

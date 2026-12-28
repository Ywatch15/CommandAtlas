---
title: Module 4 — Processes, Jobs, Storage & Service Logs Quiz
passMark: 70
status: draft
questions:
  - id: q1
    type: mcq
    prompt: Which command prints system uptime alongside 1-, 5-, and 15-minute load averages?
    options: ["free -h", "uptime", "lsblk", "jobs"]
    answer: 1
    explain: "`uptime` prints how long the host has been running plus 1/5/15-minute load averages. `free -h` is the tempting wrong pick because it reports RAM and swap rather than load."
    commandRef: uptime
  - id: q2
    type: mcq
    prompt: Which command displays active processes in a parent-child hierarchy?
    options: ["pstree", "jobs", "mount", "free"]
    answer: 0
    explain: "`pstree` visualizes parent-child spawning relationships across the system. `jobs` only lists background or stopped jobs inside your current shell session."
    commandRef: pstree
  - id: q3
    type: mcq
    prompt: Which command lets you interactively monitor CPU, memory, and process sorting in real time?
    options: ["ps aux", "top", "lsblk", "umount"]
    answer: 1
    explain: "`top` refreshes live resource usage continuously and lets you sort or kill processes. `ps aux` is tempting but only captures a one-time static snapshot."
    commandRef: top
  - id: q4
    type: mcq
    prompt: Which enhanced interactive process viewer adds color-coded CPU/RAM bars and easy tree toggles?
    options: ["htop", "uptime", "bg", "mount"]
    answer: 0
    explain: "`htop` provides an interactive, color-coded view with mouse/keyboard sorting and tree view. `uptime` only prints a single summary line."
    commandRef: htop
  - id: q5
    type: multi
    prompt: Which two commands control background and stopped jobs inside your current shell session?
    options:
      - "`fg` to bring a job back to the foreground"
      - "`bg` to resume a stopped job in the background"
      - "`umount` to suspend a running program"
      - "`systemctl` to list shell-local jobs"
    answer: [0, 1]
    explain: "`fg` and `bg` move jobs between foreground and background inside the active shell. `systemctl` manages system services, not shell-local jobs."
    commandRef: fg
  - id: q6
    type: mcq
    prompt: Which signal should you send first with `kill` so a process can flush buffers and shut down cleanly?
    options: ["SIGKILL (-9)", "SIGTERM (-15)", "SIGSTOP (-19)", "SIGCONT (-18)"]
    answer: 1
    explain: "`SIGTERM` (15, the default for `kill`) lets the process run cleanup handlers. `SIGKILL` (-9) is tempting when impatient but terminates immediately and risks data loss."
    commandRef: kill
  - id: q7
    type: predict
    prompt: What does `pkill -f my-worker.py` do?
    code: "pkill -f my-worker.py"
    options:
      - "Sends SIGTERM to processes whose full command line matches `my-worker.py`"
      - "Lists matching PIDs without sending any signal"
      - "Kills only the parent shell process"
      - "Restarts the `my-worker` systemd unit"
    answer: 0
    explain: "`pkill -f` matches against the full command line and sends SIGTERM by default. Use `pgrep -af` if you want to preview matches without signaling them."
    commandRef: pkill
  - id: q8
    type: mcq
    prompt: In `free -h` output, which column shows how much RAM is genuinely ready for new apps without swapping?
    options: ["free", "available", "shared", "buff/cache"]
    answer: 1
    explain: "`available` estimates memory ready to allocate including reclaimable cache. `free` is tempting but looks artificially low on healthy Linux systems that cache disk reads."
    commandRef: free
  - id: q9
    type: fix
    prompt: Which command is wrong when diagnosing why the `nginx` systemd service failed to start?
    options:
      - "systemctl status nginx"
      - "journalctl -u nginx -n 40"
      - "kill -9 nginx"
      - "systemctl is-active nginx"
    answer: 2
    explain: "`kill -9 nginx` fails because `kill` requires a numeric PID, not a unit name, and it does not show logs. `systemctl status` and `journalctl -u` diagnose service failures."
    commandRef: journalctl
  - id: q10
    type: mcq
    prompt: Before unplugging an external USB drive mounted at `/mnt/usb`, which command safely flushes caches and detaches it?
    options: ["lsblk /mnt/usb", "mount /mnt/usb", "sudo umount /mnt/usb", "ps aux | grep usb"]
    answer: 2
    explain: "`umount` flushes pending writes and detaches the filesystem cleanly. `lsblk` is tempting for inspection but does not unmount or flush the device."
    commandRef: umount
---

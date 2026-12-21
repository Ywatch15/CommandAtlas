---
id: sigstop-sigcont-job
title: Pause and Resume a Process (SIGSTOP / SIGCONT)
engine: process-tree
commands: [kill, ps, top]
level: beginner
summary: Freeze a CPU-heavy job into state T (Stopped) with SIGSTOP and resume it later with SIGCONT.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd).
    highlight: [pid-1]
  - op: spawn bash ppid=1 pgid=new state=S
    caption: Open an interactive bash shell (PID 100).
    highlight: [pid-100]
  - op: spawn tar-backup ppid=100 state=R
    caption: Start tar-backup (PID 101) in Running state (R).
    highlight: [pid-101]
  - op: kill -STOP 101
    caption: Send SIGSTOP to PID 101; it pauses immediately and enters Stopped state (T).
    highlight: [pid-101]
  - op: kill -CONT 101
    caption: Send SIGCONT to PID 101; it resumes execution in Running state (R).
    highlight: [pid-101]
status: published
---

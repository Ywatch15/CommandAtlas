---
id: setsid-daemon-detach
title: Detach a Daemon with setsid (New PGID)
engine: process-tree
commands: [nohup, ps, pstree]
level: intermediate
summary: See how setsid assigns a new PGID so closing or killing the parent shell's process group does not stop the daemon.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd).
    highlight: [pid-1]
  - op: spawn ssh-shell ppid=1 pgid=new state=S
    caption: Start ssh-shell (PID 100, PGID 100).
    highlight: [pid-100]
  - op: spawn temp-job ppid=100 state=R
    caption: Start temp-job (PID 101) inside the shell's PGID 100.
    highlight: [pid-101]
  - op: setsid api-daemon ppid=100
    caption: Launch api-daemon (PID 102) with setsid—it gets its own PGID 102.
    highlight: [pid-102, pgid-102]
  - op: kill -TERM -- -100
    caption: Killing PGID 100 stops ssh-shell and temp-job; api-daemon survives in PGID 102 and is adopted by PID 1.
    highlight: [pid-102, pid-1]
status: published
---

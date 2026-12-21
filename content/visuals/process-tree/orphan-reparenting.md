---
id: orphan-reparenting
title: Orphan Processes & PID 1 Reparenting
engine: process-tree
commands: [kill, ps, pstree]
level: intermediate
summary: See what happens when you kill -9 only a parent PID without its process group—children become orphans adopted by PID 1.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd).
    highlight: [pid-1]
  - op: spawn runner.sh ppid=1 pgid=new state=S
    caption: Launch runner.sh (PID 100, PGID 100).
    highlight: [pid-100]
  - op: spawn ffmpeg ppid=100 state=R
    caption: runner.sh spawns child worker ffmpeg (PID 101).
    highlight: [pid-101]
  - op: kill -9 100
    caption: Force-kill only PID 100; ffmpeg survives as an orphan and is reparented to PID 1.
    highlight: [pid-101, pid-1]
status: published
---

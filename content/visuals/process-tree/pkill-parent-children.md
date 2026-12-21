---
id: pkill-parent-children
title: Stop Only Direct Children (pkill -P)
engine: process-tree
commands: [pkill, ps]
level: beginner
summary: Use pkill -P <PPID> to terminate child workers while keeping the parent supervisor alive.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd).
    highlight: [pid-1]
  - op: spawn supervisor ppid=1 pgid=new state=S
    caption: Start supervisor (PID 100).
    highlight: [pid-100]
  - op: spawn queue-a ppid=100 state=R
    caption: Supervisor spawns queue-a (PID 101).
    highlight: [pid-101]
  - op: spawn queue-b ppid=100 state=R
    caption: Supervisor spawns queue-b (PID 102).
    highlight: [pid-102]
  - op: pkill -P 100
    caption: pkill -P 100 stops both direct children while leaving supervisor (PID 100) running.
    highlight: [pid-100, pid-101, pid-102]
status: published
---

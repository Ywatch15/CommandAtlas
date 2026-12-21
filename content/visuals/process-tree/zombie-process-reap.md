---
id: zombie-process-reap
title: Zombie Processes (<defunct>) and Reaping
engine: process-tree
commands: [ps, kill]
level: advanced
summary: Understand why a finished child becomes a Z (Zombie) process until its parent calls wait() or exits.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd), which automatically reaps adopted children.
    highlight: [pid-1]
  - op: spawn buggy-server ppid=1 pgid=new state=S
    caption: Start buggy-server (PID 100) that forgets to wait() on child exits.
    highlight: [pid-100]
  - op: spawn child-task ppid=100 state=R
    caption: buggy-server spawns child-task (PID 101).
    highlight: [pid-101]
  - op: zombie 101
    caption: child-task exits, but its PID table entry remains in state Z (Zombie) until reaped.
    highlight: [pid-101]
  - op: reap 100
    caption: Parent calls wait() (or exits so PID 1 adopts & reaps it), clearing the zombie entry.
    highlight: [pid-101, pid-100]
status: published
---

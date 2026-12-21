---
id: kill-process-group
title: Stop a Stuck Parent and Its Children (PGID)
engine: process-tree
commands: [kill, ps, pstree]
level: intermediate
summary: Signal an entire process group with kill -TERM -- -PGID so worker children stop together with their parent.
steps:
  - op: init systemd
    caption: Start with PID 1 (systemd) as the root of the process tree.
    highlight: [pid-1]
  - op: spawn build.sh ppid=1 pgid=new state=S
    caption: Start build.sh (PID 100), which creates a new process group PGID 100.
    highlight: [pid-100, pgid-100]
  - op: spawn worker-1 ppid=100 state=R
    caption: build.sh spawns worker-1 (PID 101) inheriting PGID 100.
    highlight: [pid-101]
  - op: spawn worker-2 ppid=100 state=R
    caption: build.sh spawns worker-2 (PID 102), also sharing PGID 100.
    highlight: [pid-102]
  - op: kill -TERM -- -100
    caption: Send SIGTERM to -100 (negative PGID) to terminate the parent and both workers together.
    highlight: [pid-100, pid-101, pid-102]
status: published
---

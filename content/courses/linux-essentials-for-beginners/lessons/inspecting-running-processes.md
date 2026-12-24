---
title: Inspecting Running Processes and System Load
minutes: 15
objectives:
  - Take a static snapshot of active processes and identify their PIDs.
  - Monitor live CPU and memory usage interactively to spot busy programs.
  - Map parent-child process relationships and read system load averages.
items:
  - type: command
    ref: uptime
  - type: task
    ref: how-check-system-uptime-and-load
  - type: command
    ref: ps
  - type: task
    ref: how-check-running-processes
  - type: command
    ref: top
  - type: command
    ref: htop
  - type: command
    ref: pstree
  - type: task
    ref: how-see-parent-and-child-process-tree
practice: [processes]
quiz: linux-essentials-for-beginners-m4
status: draft
---

## Why it matters
When an application freezes or your machine slows down, the process table tells you what is actually running and which parent spawned it. Reading snapshots and live monitors helps you gather facts before stopping anything.

## Lesson notes
Start with `uptime` and `how-check-system-uptime-and-load` for a quick baseline of how long the machine has run and how busy it is. Move to `ps` and `how-check-running-processes` to capture a repeatable snapshot of running programs and process IDs. Next, compare `top` and `htop` for live, interactive sorting of CPU and memory consumers. Finish with `pstree` and `how-see-parent-and-child-process-tree` so you can trace which parent process launched a worker. Common traps include misreading a brief CPU spike as a hung program, forgetting that `top` uses keyboard shortcuts rather than standard scrolling, and targeting a child PID without checking the parent that might immediately respawn it.

## Recap
- Read `uptime` load averages before diving into individual processes.
- Use `ps` for scriptable snapshots and `top` or `htop` for live observation.
- Inspect `pstree` whenever you need to see which parent spawned a worker process.
- Always gather the exact PID and parent relationship before sending any stop signal.

---
title: Controlling Jobs and Stopping Runaway Processes
minutes: 20
objectives:
  - Suspend a foreground command and resume it in the background or foreground.
  - Terminate stuck processes gracefully first before escalating to force kill.
  - Stop an entire parent-child process group when workers stay behind.
items:
  - type: command
    ref: jobs
  - type: command
    ref: bg
  - type: command
    ref: fg
  - type: command
    ref: kill
  - type: command
    ref: pkill
  - type: visual
    ref: kill-process-group
  - type: visual
    ref: pkill-parent-children
  - type: workflow
    ref: stop-a-runaway-process
practice: [processes]
quiz: linux-essentials-for-beginners-m4
status: draft
---

## Why it matters
Every beginner eventually starts a command that blocks their terminal or leaves a runaway worker running after a crash. Knowing how to move jobs between foreground and background and send clean stop signals keeps your session under control.

## Lesson notes
Start with `jobs`, `bg`, and `fg` to learn how your shell tracks commands started in the current terminal. Next, read `kill` and `pkill` to distinguish signaling a verified PID from matching processes by name. Step through the `kill-process-group` and `pkill-parent-children` visuals to see why stopping only a parent can leave child processes orphaned. Finish with the `stop-a-runaway-process` workflow to practice the full inspect-then-signal sequence. Common traps include jumping straight to force kill instead of giving the program a chance to clean up temp files, running `pkill` with a broad substring that matches unintended programs, and forgetting to check `jobs` before closing a terminal with suspended work.

## Recap
- Track terminal-owned background and paused commands with `jobs`, `bg`, and `fg`.
- Signal processes gracefully first with `kill` before considering a forced stop.
- Verify matches before running `pkill` by name so you do not stop the wrong program.
- Follow `stop-a-runaway-process` when a parent process spawns stubborn children.

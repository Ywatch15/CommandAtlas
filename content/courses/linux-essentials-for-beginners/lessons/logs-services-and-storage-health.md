---
title: Memory, Storage Mounts, and Service Logs
minutes: 20
objectives:
  - Check available memory and swap usage without misreading Linux disk cache.
  - Inspect block devices and understand how mounting and unmounting attach storage.
  - Query systemd service status and recent journal logs during basic outages.
items:
  - type: command
    ref: free
  - type: command
    ref: lsblk
  - type: command
    ref: mount
  - type: command
    ref: umount
  - type: command
    ref: systemctl
  - type: command
    ref: journalctl
  - type: workflow
    ref: investigate-service-failure
  - type: workflow
    ref: troubleshoot-slow-server
practice: [processes, file-systems]
quiz: linux-essentials-for-beginners-m4
status: draft
---

## Why it matters
Most real Linux problems come down to three basics: a service that failed to start, a drive that is not mounted or is full, or memory pressure slowing everything down. Knowing which inspection command answers each question turns guesswork into a repeatable checklist.

## Lesson notes
Open `free` first so you see how Linux separates reclaimable cache from actually available memory. Next, read `lsblk`, `mount`, and `umount` together to map physical devices to directory paths and detach storage cleanly. Move on to `systemctl` and `journalctl` so you can check whether a background service is active and read its recent startup errors. Close by walking through `investigate-service-failure` and `troubleshoot-slow-server` to connect everything you learned across all four modules. Common traps include panicking when `free` shows low "free" RAM while "available" RAM is healthy, pulling out or repairing a drive before unmounting it with `umount`, and restarting a failing service repeatedly without reading `journalctl` first.

## Recap
- Check the available memory column in `free` rather than worrying about cached RAM.
- Inspect device paths with `lsblk` before running `mount` or `umount`.
- Pair `systemctl` status checks with `journalctl` logs before restarting a service.
- Use `investigate-service-failure` and `troubleshoot-slow-server` as structured checklists.

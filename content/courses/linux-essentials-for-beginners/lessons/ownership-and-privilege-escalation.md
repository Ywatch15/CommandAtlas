---
title: Ownership and Safe Privilege Escalation
minutes: 20
objectives:
  - Inspect your user ID, primary group, and supplementary group memberships.
  - Update file owner and group ownership cleanly without breaking unrelated paths.
  - Use `sudo` for single administrative commands instead of staying logged in as root.
items:
  - type: task
    ref: how-check-who-am-i-and-groups
  - type: command
    ref: chown
  - type: command
    ref: chgrp
  - type: task
    ref: how-change-file-owner-and-group
  - type: command
    ref: su
  - type: command
    ref: sudo
  - type: workflow
    ref: grant-limited-admin-access
practice: [permissions, linux]
quiz: linux-essentials-for-beginners-m3
status: draft
---

## Why it matters
Mode bits alone do not explain access if another user owns the file. Knowing when to change ownership versus when to elevate a single command keeps shared machines predictable and reduces the blast radius of mistakes.

## Lesson notes
Begin with `how-check-who-am-i-and-groups` so you can compare your active account and groups against a file's owner. Read `chown`, `chgrp`, and `how-change-file-owner-and-group` next to practice changing either the owner, the group, or both together. Then compare `su` and `sudo` to see why invoking elevated access per command is safer than opening an unrestricted root shell. Finish by reviewing the `grant-limited-admin-access` workflow to understand how real teams restrict elevated tasks. Common traps include running normal file creation under `sudo` so personal project files end up owned by root, applying recursive ownership changes on the wrong parent directory, and forgetting that group membership updates require a fresh login session.

## Recap
- Check your current user and groups before changing ownership or permissions.
- Use `chown` for owner updates and `chgrp` when only the group should change.
- Prefer single `sudo` commands over lingering inside a root shell via `su`.
- Avoid running everyday build or edit commands with `sudo` inside your home directory.

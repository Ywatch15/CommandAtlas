---
title: Default Permission Masks and Avoiding 777
minutes: 15
objectives:
  - Predict the permissions assigned to newly created files and directories.
  - Tighten overly open permissions on private files and group-writable assets.
  - Replace `chmod 777` reflexes with targeted, least-privilege fixes.
items:
  - type: command
    ref: umask
  - type: visual
    ref: umask-022
  - type: task
    ref: how-check-and-change-umask
  - type: visual
    ref: chmod-600
  - type: visual
    ref: chmod-g-minus-w
  - type: task
    ref: how-stop-using-chmod-777-safely
practice: [permissions]
quiz: linux-essentials-for-beginners-m3
status: draft
---

## Why it matters
Permissions do not only matter after a file exists; your shell also applies a default mask every time you create a new file or folder. Understanding that mask prevents accidentally publishing private notes or credentials with open write access.

## Lesson notes
Start with `umask` and the `umask-022` visual to see which bits are subtracted from base creation modes for files and directories. Follow with `how-check-and-change-umask` to test checking your current session mask. Next, inspect `chmod-600` for private files and `chmod-g-minus-w` for removing unnecessary group write access. Finish with `how-stop-using-chmod-777-safely` so you have a clear checklist for diagnosing real permission failures instead of opening every bit to everyone. Common traps include thinking `umask` adds permissions rather than subtracting them, forgetting that plain files rarely start with execute bits enabled, and leaving sensitive keys or configs readable by every local user.

## Recap
- `umask` removes bits from default creation permissions; it never grants new bits.
- Inspect `umask-022` to see why new folders and files receive different starting modes.
- Restrict private secrets to owner-only access matching `chmod-600`.
- Diagnose owner, group, or directory traverse issues instead of running `chmod 777`.

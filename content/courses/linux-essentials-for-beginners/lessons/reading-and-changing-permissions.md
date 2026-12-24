---
title: Reading and Changing File Permissions
minutes: 20
objectives:
  - Read owner, group, and other permission bits for both files and directories.
  - Grant execute access to a script safely using symbolic or numeric notation.
  - Explain why directory execute bits differ from file execute bits.
items:
  - type: command
    ref: chmod
  - type: visual
    ref: chmod-644
  - type: visual
    ref: chmod-755
  - type: visual
    ref: chmod-u-plus-x
  - type: task
    ref: how-make-script-executable
  - type: task
    ref: how-use-symbolic-vs-numeric-permissions
  - type: task
    ref: how-set-permissions-on-files-vs-folders
practice: [permissions]
quiz: linux-essentials-for-beginners-m3
status: draft
---

## Why it matters
Linux enforces access rules on every file and directory before a command can read, write, or enter it. Fixing "Permission denied" errors cleanly without over-exposing files is one of the first core security habits to master.

## Lesson notes
Read `chmod` first to see the basic syntax, then step through the three visuals in order: `chmod-644`, `chmod-755`, and `chmod-u-plus-x`. Watching the mode grid update makes the link between letters and octal digits clear. Next, complete `how-make-script-executable` to run a shell script directly, and read `how-use-symbolic-vs-numeric-permissions` to decide when each form is clearer. Finish with `how-set-permissions-on-files-vs-folders` so you see how execute bits control entering directories. Common traps include making plain text files executable recursively, stripping execute permission from a folder and locking yourself out of listing it, and forgetting that `./script.sh` still needs the execute bit even if you own the file.

## Recap
- Read permissions in three triplets: owner, group, and others.
- Prefer `chmod-u-plus-x` style symbolic updates when changing only one bit.
- Remember that directories need execute permission so users can enter them.
- Keep regular data files non-executable using modes like `chmod-644`.

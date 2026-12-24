---
title: Creating, Copying, Moving, and Deleting Files
minutes: 15
objectives:
  - Create nested directories in a single command without failing on missing parents.
  - Copy and rename or relocate files and folders while keeping paths explicit.
  - Remove files and directories safely while understanding why deletion has no trash bin.
items:
  - type: command
    ref: mkdir
  - type: task
    ref: how-create-nested-folders
  - type: command
    ref: cp
  - type: task
    ref: how-copy-files-and-folders
  - type: command
    ref: mv
  - type: command
    ref: rmdir
  - type: command
    ref: rm
  - type: task
    ref: how-delete-files-and-folders-safely
practice: [linux]
quiz: linux-essentials-for-beginners-m1
status: draft
---

## Why it matters
Daily terminal work involves organizing projects, duplicating configs before editing them, and cleaning up temporary output. Unlike graphical file managers, shell removal permanently unlinks files immediately, so building careful habits now prevents losing work later.

## Lesson notes
Begin with `mkdir` and `how-create-nested-folders` to build a clean scratch directory for practicing safely. Work through `cp` and `how-copy-files-and-folders` next so you can duplicate both single files and entire directory trees before making changes. Follow with `mv`, noticing that moving inside the same folder renames the target. Finish with `rmdir`, `rm`, and `how-delete-files-and-folders-safely` so you see the difference between removing empty folders and deleting populated trees. Common traps include forgetting trailing or relative paths, accidentally overwriting an existing destination file with `mv` or `cp`, and using recursive force deletion before verifying the target path with `pwd` and `ls`. List a directory before deleting anything inside it.

## Recap
- Build nested folder trees safely with `mkdir` before copying files into them.
- Duplicate important configs with `cp` before editing them in place.
- Treat `mv` as both a rename tool and a move tool, and double-check the destination path.
- Verify your exact path with `ls` before running `rm`, because deleted files bypass a trash bin.

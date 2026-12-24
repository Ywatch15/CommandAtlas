---
title: Orientation and Getting Help
minutes: 12
objectives:
  - Identify your current working directory and active user account in any terminal session.
  - Move between folders and list their contents, including hidden configuration files.
  - Look up command manuals and binary locations without leaving the shell.
items:
  - type: command
    ref: whoami
  - type: command
    ref: pwd
  - type: command
    ref: ls
  - type: command
    ref: cd
  - type: task
    ref: how-check-current-directory-and-move
  - type: command
    ref: man
  - type: command
    ref: which
  - type: task
    ref: how-read-command-manual-help
practice: [linux]
quiz: linux-essentials-for-beginners-m1
status: draft
---

## Why it matters
Every command you run acts relative to your current directory and executes under your current user account. Confirming where you are and knowing how to read local documentation prevents editing the wrong files or guessing flags from memory.

## Lesson notes
Start with `whoami` and `pwd` so you know which account is active and where you sit in the directory tree. Next, read `ls` and `cd` together and follow `how-check-current-directory-and-move` to practice switching paths and inspecting hidden entries. Once movement feels natural, open `man`, `which`, and `how-read-command-manual-help` so you can verify what a command does and where its executable lives. Watch for three common traps: typing a relative path from the wrong folder, forgetting that names starting with a dot are hidden by default, and skipping the manual page when a flag behaves differently than expected. Always read the first synopsis block before copying an example into your terminal.

## Recap
- Check `whoami` and `pwd` before running commands that modify files.
- Use `ls` and `cd` to confirm your location before moving deeper into nested folders.
- Query `which` when you want to confirm which executable your shell invokes.
- Open `man` pages locally to verify flags and exit behavior.

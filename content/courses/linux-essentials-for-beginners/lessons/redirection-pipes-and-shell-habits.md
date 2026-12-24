---
title: Redirection, Pipes, and Shell Habits
minutes: 20
objectives:
  - Separate standard output and error streams when saving command results to a file.
  - Save command output to disk while still reading it live on screen.
  - Reuse prior commands from history and create short aliases for repeated commands.
items:
  - type: command
    ref: echo
  - type: task
    ref: how-redirect-output-and-errors-to-file
  - type: task
    ref: how-save-output-and-see-it-on-screen
  - type: command
    ref: history
  - type: task
    ref: how-search-and-reuse-command-history
  - type: command
    ref: alias
  - type: command
    ref: type
practice: [bash, linux]
quiz: linux-essentials-for-beginners-m2
status: draft
---

## Why it matters
Unix tools shine when you route output into files or chain small programs together. Learning stream redirection alongside history search and command classification saves keystrokes and prevents silent error messages from disappearing.

## Lesson notes
Start with `echo` as a harmless text generator so you can test redirection without touching real data files. Work through `how-redirect-output-and-errors-to-file` to observe the difference between overwriting, appending, and capturing error streams. Next, follow `how-save-output-and-see-it-on-screen` for situations where you want both a log file and live terminal feedback. Then read `history`, `how-search-and-reuse-command-history`, `alias`, and `type` to speed up repetition and verify whether a word is a builtin, alias, or external binary. Common traps include accidentally overwriting a file when you meant to append, ignoring error output redirected only to stdout, and creating temporary aliases without realizing they vanish when you close the shell.

## Recap
- Test redirection habits safely with `echo` before redirecting real outputs.
- Route both standard output and errors explicitly when logging failures.
- Use `history` search instead of retyping long pipelines from memory.
- Run `type` to see whether a command is an alias, shell builtin, or file on disk.

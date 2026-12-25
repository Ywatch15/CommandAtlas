---
title: Terminal from Zero
audience: student
level: Beginner
estimatedWeeks: 4
icon: terminal
summary: "Your very first week in a terminal: what a shell is, how to move, and
  how to stay safe."
status: draft
outcomes:
  - You can open a terminal, check who you are, and navigate folders confidently.
  - You can create, copy, move, and delete files without losing work.
  - You can read long files, search for text, and chain simple commands.
  - You can fix basic permission denied errors safely without using chmod 777.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: first-steps
    title: Know where you are
    milestone: foundations
    minutes: 20
    requires: []
    summary: Check your user and current folder.
    why: Knowing your location prevents editing the wrong files.
    items:
      - type: command
        ref: whoami
        title: whoami
      - type: command
        ref: pwd
        title: pwd
      - type: command
        ref: date
        title: date
      - type: task
        ref: how-check-current-directory-and-move
        title: check current directory and move
  - id: getting-help
    title: Read built-in help
    milestone: foundations
    minutes: 20
    requires: []
    summary: Look up manuals and command locations.
    why: You never need to memorize every flag.
    items:
      - type: command
        ref: man
        title: man
      - type: command
        ref: which
        title: which
      - type: command
        ref: type
        title: type
      - type: task
        ref: how-read-command-manual-help
        title: read command manual help
  - id: list-move
    title: List and move around
    milestone: foundations
    minutes: 25
    requires:
      - first-steps
    summary: Explore folders including hidden dotfiles.
    why: Navigating fast is the core terminal habit.
    items:
      - type: command
        ref: ls
        title: ls
      - type: command
        ref: cd
        title: cd
      - type: command
        ref: tree
        title: tree
      - type: task
        ref: how-list-files-including-hidden
        title: list files including hidden
  - id: make-files
    title: Create folders and files
    milestone: foundations
    minutes: 25
    requires:
      - list-move
    summary: Build nested directory trees cleanly.
    why: Every project starts with organized folders.
    items:
      - type: command
        ref: mkdir
        title: mkdir
      - type: command
        ref: echo
        title: echo
      - type: task
        ref: how-create-nested-folders
        title: create nested folders
      - type: task
        ref: how-create-empty-file
        title: create empty file
  - id: copy-move
    title: Copy and rename safely
    milestone: core
    minutes: 25
    requires:
      - make-files
    summary: Duplicate configs before editing them.
    why: Safe copies let you undo mistakes easily.
    items:
      - type: command
        ref: cp
        title: cp
      - type: command
        ref: mv
        title: mv
      - type: task
        ref: how-copy-files-and-folders
        title: copy files and folders
      - type: task
        ref: how-move-or-rename-files
        title: move or rename files
  - id: delete-safe
    title: Delete without regrets
    milestone: core
    minutes: 25
    requires:
      - copy-move
    summary: Understand why rm skips the trash bin.
    why: Checking paths before rm saves hours of rework.
    items:
      - type: command
        ref: rm
        title: rm
      - type: command
        ref: rmdir
        title: rmdir
      - type: task
        ref: how-delete-files-and-folders-safely
        title: delete files and folders safely
  - id: read-files
    title: Read short and long files
    milestone: core
    minutes: 25
    requires:
      - make-files
    summary: Use cat for short files and less for logs.
    why: Dumping giant files floods your terminal.
    items:
      - type: command
        ref: cat
        title: cat
      - type: command
        ref: less
        title: less
      - type: command
        ref: head
        title: head
      - type: command
        ref: tail
        title: tail
      - type: task
        ref: how-view-file-contents
        title: view file contents
  - id: find-files
    title: Find files by name
    milestone: core
    minutes: 30
    requires:
      - list-move
    summary: Locate missing files without clicking around.
    why: Search beats manual browsing once folders grow.
    items:
      - type: command
        ref: find
        title: find
      - type: command
        ref: locate
        title: locate
      - type: task
        ref: how-find-files-by-name
        title: find files by name
  - id: search-text
    title: Search inside files
    milestone: practitioner
    minutes: 30
    requires:
      - read-files
    summary: Filter matching lines quickly with grep.
    why: Most debugging is finding one line in a big file.
    items:
      - type: command
        ref: grep
        title: grep
      - type: command
        ref: wc
        title: wc
      - type: task
        ref: how-search-text-inside-files
        title: search text inside files
  - id: pipes-save
    title: Redirect and pipe output
    milestone: practitioner
    minutes: 30
    requires:
      - search-text
    summary: Save results to files and chain tools.
    why: Redirection lets you keep outputs and errors.
    items:
      - type: command
        ref: sort
        title: sort
      - type: command
        ref: uniq
        title: uniq
      - type: task
        ref: how-redirect-output-and-errors-to-file
        title: redirect output and errors to file
      - type: task
        ref: how-sort-and-deduplicate-lines
        title: sort and deduplicate lines
  - id: history-alias
    title: Reuse commands faster
    milestone: practitioner
    minutes: 20
    requires:
      - getting-help
    summary: Search history and add short aliases.
    why: Typing less makes terminal work feel effortless.
    items:
      - type: command
        ref: history
        title: history
      - type: command
        ref: alias
        title: alias
      - type: task
        ref: how-search-and-reuse-command-history
        title: search and reuse command history
  - id: first-perms
    title: Run scripts safely
    milestone: advanced
    minutes: 30
    requires:
      - make-files
    summary: Grant owner execute permission cleanly.
    why: Scripts fail with Permission denied without +x.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: visual
        ref: chmod-u-plus-x
        title: chmod u plus x
      - type: task
        ref: how-make-script-executable
        title: make script executable
      - type: error
        ref: err-permission-denied
        title: permission denied
  - id: disk-basics
    title: Check disk space
    milestone: advanced
    minutes: 25
    requires:
      - find-files
    summary: Measure drive free space and folder size.
    why: Full disks break installs and editors silently.
    items:
      - type: command
        ref: df
        title: df
      - type: command
        ref: du
        title: du
      - type: task
        ref: how-check-disk-space-left
        title: check disk space left
  - id: first-proc
    title: Spot stuck programs
    milestone: advanced
    minutes: 25
    requires:
      - first-steps
    summary: List running jobs and stop one safely.
    why: You can always recover a frozen terminal command.
    items:
      - type: command
        ref: ps
        title: ps
      - type: command
        ref: kill
        title: kill
      - type: command
        ref: jobs
        title: jobs
      - type: task
        ref: how-check-running-processes
        title: check running processes
---

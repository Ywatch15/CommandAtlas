---
title: Module 1 quiz — Navigating the filesystem and finding help
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command prints the full path of your current working directory?
    options: ["ls -a", "pwd", "cd .", "which ."]
    answer: 1
    explain: "`pwd` prints the absolute path of the directory you are in. `ls -a` lists directory entries instead of printing the path itself."
    commandRef: pwd
  - id: q2
    type: mcq
    prompt: Which command lists files, including hidden dotfiles, in long format with human-readable sizes?
    options: ["ls -l", "ls -lah", "ls -R", "ls -S"]
    answer: 1
    explain: "`-a` includes hidden files starting with `.`, `-l` prints details and sizes, and `-h` converts byte counts to units like KB/MB. `ls -l` omits hidden files and shows raw bytes."
    commandRef: ls
  - id: q3
    type: predict
    prompt: What does this print when run inside a brand-new empty directory?
    code: "mkdir -p app/src/utils && ls -d app/src/utils"
    options: ["app/src/utils", "utils", "mkdir: cannot create directory", "nothing"]
    answer: 0
    explain: "`-p` creates missing parent directories silently, and `ls -d` prints the matched path `app/src/utils`. Without `-p`, `mkdir` would fail because `app` and `app/src` do not exist."
    commandRef: mkdir
  - id: q4
    type: multi
    prompt: Which two statements about `rm` and `rmdir` are true?
    options:
      - "`rmdir` removes only empty directories"
      - "`rm` moves deleted files to a user trash bin"
      - "`rm -r` deletes a directory and everything inside it"
      - "`rmdir -r` deletes non-empty directories recursively"
    answer: [0, 2]
    explain: "`rmdir` succeeds only on empty directories, while `rm -r` recursively deletes populated trees. Unlike graphical file managers, `rm` unlinks files permanently instead of sending them to a trash bin."
    commandRef: rm
  - id: q5
    type: fix
    prompt: Which command is broken when you want to copy a directory named `docs` and all files inside it to `docs-backup`?
    options: ["cp -r docs docs-backup", "cp docs docs-backup", "cp -a docs docs-backup", "cp -R docs docs-backup"]
    answer: 1
    explain: "`cp docs docs-backup` fails with `omitting directory` because copying a directory requires a recursive flag such as `-r`, `-R`, or `-a`. `-a` preserves permissions and timestamps too."
    commandRef: cp
  - id: q6
    type: mcq
    prompt: Which command searches the filesystem live by filename instead of reading a prebuilt index database?
    options: ["locate", "find", "which", "man"]
    answer: 1
    explain: "`find` walks the directory tree right now, so it sees newly created files immediately. `locate` is faster but reads a database that may be stale for recent files."
    commandRef: find
  - id: q7
    type: mcq
    prompt: You just created `notes.txt` ten seconds ago and `locate notes.txt` prints nothing. Why?
    options:
      - "`locate` ignores `.txt` files"
      - "`locate` searches a prebuilt database that has not been updated yet"
      - "`locate` requires `sudo` for home directories"
      - "`locate` only matches directory names"
    answer: 1
    explain: "`locate` queries a cached index updated periodically (via `updatedb`). Using `find . -name notes.txt` searches live disk state immediately."
    commandRef: locate
  - id: q8
    type: predict
    prompt: What does `mv report.txt summary.txt` do if `summary.txt` does not exist?
    code: "mv report.txt summary.txt"
    options:
      - "Copies `report.txt` and keeps both files"
      - "Renames `report.txt` to `summary.txt` in the same directory"
      - "Creates a directory named `summary.txt`"
      - "Prints an error because no directory path was given"
    answer: 1
    explain: "`mv` moves or renames; when the destination is a new filename in the same folder, it renames the file. Unlike `cp`, it does not leave a copy behind."
    commandRef: mv
  - id: q9
    type: mcq
    prompt: Which command shows free and used space on mounted filesystems rather than totaling one folder?
    options: ["du -sh .", "df -h", "tree -L 1", "ls -lh"]
    answer: 1
    explain: "`df -h` reports mounted filesystem capacity and free space in readable units. `du -sh .` sums the disk usage inside the current directory only."
    commandRef: df
  - id: q10
    type: multi
    prompt: Which two commands help you understand an unfamiliar tool before running it?
    options:
      - "`man <command>` to read its local manual page"
      - "`which <command>` to see which executable path runs"
      - "`rm <command>` to reset its configuration"
      - "`df <command>` to view its flags"
    answer: [0, 1]
    explain: "`man` displays the command's documentation and `which` locates the binary on `PATH`. `df` measures filesystem space rather than command help."
    commandRef: man
status: draft
---

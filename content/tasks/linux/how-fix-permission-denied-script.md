---
slug: how-fix-permission-denied-script
question: Linux says "Permission denied" when I try to run my script—how do I make it executable?
alsoAsked:
  - make bash script executable linux
  - permission denied when running ./script.sh
  - chmod +x command explained
  - how to give execute permission to a shell script
  - why can't I run my .sh file in linux
  - chmod u+x vs chmod +x
  - allow only my user to execute script linux
category: permissions
difficulty: beginner
platforms: [ unix ]
commands: [ chmod, ls ]
relatedTasks: [ how-set-permissions-files-vs-folders, how-change-file-owner-and-group, how-fix-windows-crlf-line-endings, how-recover-from-accidental-chmod-on-dir ]
status: draft
---

## Short answer
Run `chmod u+x <script.sh>` (or `chmod +x <script.sh>` for all users) to add the execute permission bit, then execute it with `./<script.sh>`.

```bash
chmod u+x deploy.sh && ./deploy.sh
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect the file's current permission bits:
   ```bash
   ls -l deploy.sh
   ```
   > Prints permissions such as `-rw-r--r--`; notice there is no `x` in the owner (`rw-`) column.

2. Grant execute permission to your user (owner):
   ```bash
   chmod u+x deploy.sh
   ```
   > Adds the owner execute bit (`-rwxr--r--`) and prints no output on success.

3. Confirm the execute bit is set and run the script:
   ```bash
   ls -l deploy.sh && ./deploy.sh
   ```
   > Shows `-rwxr--r--` and runs the script using the interpreter specified on line 1 (such as `#!/usr/bin/env bash`).

#### Variations
- Grant execute permission to owner, group, and others (respecting your `umask` if no `a` is specified): `chmod +x deploy.sh`
- Set exact standard script permissions (`rwxr-xr-x`, readable/executable by all, writable only by owner): `chmod 755 deploy.sh`
- Run a shell script once without changing its permissions at all: `bash deploy.sh`
- Remove execute permission again later: `chmod -x deploy.sh`

## How it works
Linux does not determine executability from file extensions like `.sh` or `.py`. The kernel only allows directly executing a file when its execute (`x`) permission bit is enabled for the user running it (and when the script begins with a valid `#!` shebang line pointing to an interpreter).

## Common mistakes
- **Linux and macOS:** Running `chmod 777 deploy.sh` to fix permission errors—**warning:** `777` makes the script world-writable so any user or compromised process on the machine can inject malicious code into it. Always use `chmod u+x` (or `chmod 755` for shared scripts) instead.
- **Linux and macOS:** Running `deploy.sh` without `./` and getting `command not found`; Linux excludes the current directory from `PATH` for security, so always run local scripts as `./deploy.sh`.
- **Linux and macOS:** Still seeing `Permission denied` even after `chmod +x` when the script lives on a partition mounted with `noexec` (check with `mount | grep noexec`), or seeing `bad interpreter: No such file or directory` caused by Windows CRLF (`\r\n`) line endings.

## See also
- [chmod](/command/chmod)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
- [My shell script fails with \r: command not found after editing on Windows—how do I detect and strip CRLF line endings?](/how/how-fix-windows-crlf-line-endings)
- [Files created with sudo belong to root—how do I change ownership of a folder back to my user?](/how/how-change-file-owner-and-group)

---
slug: how-make-script-executable
question: My computer says "Permission denied" when I try to run my script—how do I make it executable?
alsoAsked:
- permission denied when running ./script.sh
- make shell script executable chmod +x
- how to give execute permission to a bash or python script
- chmod u+x vs chmod +x explained
- why won't my .sh file run in terminal
- add execute bit to a file on linux or macos
- run script without changing file permissions
category: permissions
difficulty: beginner
platforms: [unix]
commands: [chmod]
relatedTasks: [how-use-symbolic-vs-numeric-permissions, how-stop-using-chmod-777-safely, how-remove-execute-permission-from-files]
status: draft
---

## Short answer
Add the execute permission bit with `chmod u+x <script>` (or `chmod +x <script>` for all users), then run it with `./<script>`.
- **Linux and macOS:** `chmod u+x deploy.sh && ./deploy.sh`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check the script's current permissions:
   ```bash
   ls -l deploy.sh
   ```
   > Prints permissions such as `-rw-r--r--`; the missing `x` in the first triplet (`rw-`) is why direct execution fails.
2. Grant execute permission to your user (owner):
   ```bash
   chmod u+x deploy.sh
   ```
   > Adds the owner execute bit (`-rwxr--r--`) and prints no output on success.
3. Verify the change and execute the script:
   ```bash
   ls -l deploy.sh && ./deploy.sh
   ```
   > Shows `-rwxr--r--` and runs the script using the interpreter on line 1 (such as `#!/usr/bin/env bash`).
#### Variations
- Grant execute permission to owner, group and others (subject to your `umask`): `chmod +x deploy.sh`
- Set standard shared script permissions (`rwxr-xr-x`): `chmod 755 deploy.sh`
- Run a script once without changing its permission bits at all: `bash deploy.sh`
#### Gotchas
- Windows has no Unix execute permission bit (`chmod +x`); PowerShell controls script execution via execution policies (`Get-ExecutionPolicy` / `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`), and Command Prompt executes files by extension (`.bat`, `.cmd`, `.exe`).
- On Linux, if `chmod u+x` succeeds but `./deploy.sh` still prints `Permission denied`, check whether the partition is mounted with `noexec` (`findmnt -T .`).

## How it works
Unix-like operating systems do not decide whether a file is executable by its filename extension. The kernel requires the execute (`x`) permission bit for the caller before invoking the binary or reading its `#!` shebang interpreter line.

## Common mistakes
- **Linux and macOS:** Running `chmod 777 deploy.sh` to fix `Permission denied`—**warning:** `777` lets any local user or compromised process modify your script. Use `chmod u+x` (or `chmod 755` for shared scripts) instead.
- **Linux and macOS:** Typing `deploy.sh` instead of `./deploy.sh` and getting `command not found`; the current folder is not on `PATH` by default.
- **Linux and macOS:** Editing a script on Windows and getting `bad interpreter: No such file or directory` even after `chmod u+x`; strip Windows CRLF (`\r\n`) line endings before running.

## See also
- [chmod](/command/chmod)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
- [Someone told me to run chmod 777 to fix a permission error—what safer permissions should I use instead?](/how/how-stop-using-chmod-777-safely)
- [A bunch of plain text or media files got marked executable by mistake—how do I strip execute permissions safely?](/how/how-remove-execute-permission-from-files)

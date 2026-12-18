---
slug: err-permission-denied
title: "Permission denied"
tool: linux
category: permissions
platforms: [any]
difficulty: beginner
signatures:
  - "bash: <x>: Permission denied"
  - "<x>: Permission denied"
  - "<x>: cannot <x>: Permission denied"
  - "EACCES: permission denied, open <x>"
  - "Access is denied."
  - "cannot create regular file <x>: Permission denied"
alsoSeenAs:
  - "eacces permission denied when running script or opening file"
  - "access denied error in terminal"
  - "cannot execute binary or script without chmod +x"
  - "operation not permitted or permission denied on file"
commands: [ls, chmod, chown]
relatedErrors: [err-ssh-permission-denied-publickey, err-command-not-found]
status: draft
---

## What it means
Your current user account lacks the required read (`r`), write (`w`), or execute (`x`) permission—or directory traversal (`x`) permission—to perform the requested operation on the target file or folder.

## Likely causes
1. You are trying to run a script (`./deploy.sh`) that does not have the execute (`+x`) bit set.
2. The file or directory is owned by `root` (for example after an earlier `sudo` command) while you are running as a regular user.
3. You are writing to a protected system directory (`/etc/`, `/usr/local/`, or `C:\Program Files\`) without elevated privileges.
4. A parent directory along the path is missing execute (`x`) permission for your user or group.

## How to fix it
1. Inspect the file's current owner, group, and mode bits:
   ```bash
   ls -la ./deploy.sh
   ```
   > Shows permissions such as `-rw-r--r--` and the owning user/group.
2. If you are trying to execute your own script, add execute permission:
   ```bash
   chmod +x ./deploy.sh
   ```
   > Marks the script executable (`-rwxr-xr-x`) so `./deploy.sh` can run.
3. If the file was accidentally created as `root` inside your project, restore ownership to your user instead of using `chmod 777`:
   ```bash
   sudo chown "$USER":"$(id -gn)" ./build-output
   ```
   > Transfers ownership back to your user and primary group safely.

## Platform notes
- **Windows:** `Access is denied.` on system folders or `hosts` usually means you need an elevated Administrator terminal or another process has the file locked.

## Prevent it
- Avoid running `npm`, `git`, or build tools with `sudo` inside your project directory so generated files stay owned by your user.

## See also
- [chmod](/command/chmod)
- [chown](/command/chown)
- [ls](/command/ls)

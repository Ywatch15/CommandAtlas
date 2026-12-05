---
slug: how-understand-and-check-setuid-permission
question: What does the "s" in file permissions mean, and how do I inspect or safely remove setuid on a program?
alsoAsked:
- what does s mean in ls -l permissions
- setuid bit explained linux
- remove setuid permission with chmod u-s
- find setuid binaries on linux
- setuid vs setgid permission
category: processes
difficulty: advanced
platforms: [unix]
commands: [setuid, chmod]
relatedTasks: [how-fix-operation-not-permitted-even-as-root, how-grant-user-sudo-for-one-command, how-change-symlink-ownership-without-changing-target]
status: draft
---

## Short answer
In `ls -l` owner permissions (`rws`), a lowercase `s` means the `setuid` bit is set on an executable so it runs with the file owner's privileges; remove it with `chmod u-s <file>`.
- **Linux and macOS:** `ls -l /usr/bin/passwd` (inspect) and `sudo chmod u-s /path/to/binary` (remove)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect a binary's permissions to see if `s` appears in the owner execute slot:
   ```bash
   ls -l /usr/bin/passwd
   ```
   > Prints permissions such as `-rwsr-xr-x`, where `s` in the user execute position indicates `setuid` is enabled.
2. Remove the `setuid` bit from a target executable if it should no longer run as the file owner:
   ```bash
   sudo chmod u-s /path/to/binary
   ```
   > Clears the `setuid` bit while leaving standard read/write/execute bits intact.
3. Verify the `s` bit is removed:
   ```bash
   ls -l /path/to/binary
   ```
   > Shows `x` (or `-` if not executable) instead of `s` in the owner permission triplet.
#### Variations
- Search for setuid binaries across a filesystem path: `find /usr/bin -perm -4000 -ls` (note that an uppercase `S` in `ls -l` means `setuid` is set without the owner execute bit).
- Set `setuid` with `chmod u+s <file>` only when a compiled executable genuinely requires running as its owner.
#### Gotchas
- Windows has no Unix `setuid` permission bit; Windows uses service identities, integrity levels, or explicit privilege elevation rather than `setuid` bits on executables.

## How it works
When a user executes a program with the `setuid` bit set, the kernel sets the process's effective user ID (`EUID`) to the owner of the executable file rather than the caller's user ID, allowing privileged operations needed by specific system utilities.

## Common mistakes
- **Linux and macOS:** Removing `setuid` from essential system binaries (such as `sudo` or `passwd`) without understanding the impact, which breaks normal user authentication or privilege elevation workflows.
- **Linux and macOS:** Setting `setuid` on interpreted scripts or custom binaries carelessly, which can create privilege escalation vulnerabilities.

## See also
- [chmod](/command/chmod)
- [I cannot edit or delete a file even with administrator privileges—how do I check if an immutable attribute is blocking it and unlock it?](/how/how-fix-operation-not-permitted-even-as-root)
- [How do I allow a specific user to run only one administrative command without giving them full administrator access?](/how/how-grant-user-sudo-for-one-command)
- [How do I change the ownership of a symbolic link itself without modifying the real file or folder it points to?](/how/how-change-symlink-ownership-without-changing-target)

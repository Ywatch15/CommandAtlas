---
slug: how-make-a-script-executable
question: "How do I make a shell script executable?"
alsoAsked:
  - "fix permission denied running bash script"
  - "chmod permission denied running script"
  - "add execute permission to sh file"
  - "fix permission denied when running script"
  - "how to run a bash script file"
  - "allow script execution linux"
  - "set executable bit on file"
category: permissions
difficulty: beginner
platforms: [ unix ]
commands: [ chmod, ls ]
relatedTasks: [ how-copy-files-between-servers ]
status: draft
---

## Short answer
Run `chmod +x script.sh` to add the execute permission bit, then run it with `./script.sh`.

```bash
chmod +x deploy.sh && ./deploy.sh
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify the script starts with a valid shebang line on line 1 (for example `#!/usr/bin/env bash` or `#!/bin/sh`).
2. Grant execute permission with `chmod +x deploy.sh` (or `chmod u+x deploy.sh` to restrict execution to the file owner only).
3. Run the script using its relative or full path (`./deploy.sh`) and inspect permissions anytime with `ls -l deploy.sh`.

#### Variations
Grant execute permission only to the owner (numeric `750` or symbolic `u+x`):

```bash
chmod 750 deploy.sh
```

Verify permission bits before and after updating:

```bash
ls -l deploy.sh
```

## How it works
Unix-like kernels check the execute bit (`x`) in a file's mode bits alongside the shebang header (`#!`) before invoking an interpreter. Without `+x`, running `./script.sh` fails immediately with `Permission denied` even if read permission is granted.

## Common mistakes
- **Linux and macOS:** Running `chmod 777 script.sh` — world-writable (`777`) allows any local user to alter an executable script. Use `+x`, `750`, or `755`.
- **Linux and macOS:** Typing `deploy.sh` without `./` when the current directory is not in `$PATH`, resulting in `command not found`.
- **Linux and macOS:** Omitting a shebang (`#!/usr/bin/env bash`) or leaving Windows CRLF line endings (`\r\n`), which breaks execution with `bad interpreter: No such file or directory`.

## See also
- Transfer scripts safely between machines with `how-copy-files-between-servers`.

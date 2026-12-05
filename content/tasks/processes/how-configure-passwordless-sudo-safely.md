---
slug: how-configure-passwordless-sudo-safely
question: How do I safely allow a specific command to run via sudo without a password prompt for automation?
alsoAsked:
- nopasswd sudo for single command
- allow automation script to run sudo without password
- configure NOPASSWD in visudo safely
- passwordless sudo for one command linux
- visudo NOPASSWD rule
category: processes
difficulty: advanced
platforms: [unix]
commands: [visudo]
relatedTasks: [how-edit-sudo-permissions-safely, how-grant-user-sudo-for-one-command]
status: draft
---

## Short answer
Use `sudo visudo` to add a `NOPASSWD:` rule scoped to a single full-path command for the specific automation user, then validate with `sudo visudo -c`.
- **Linux and macOS:** `sudo visudo -f /etc/sudoers.d/automation`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Open a dedicated drop-in file using `visudo`:
   ```bash
   sudo visudo -f /etc/sudoers.d/automation
   ```
   > Opens `/etc/sudoers.d/automation` and validates syntax before saving.
2. Add a `NOPASSWD:` rule restricted to one specific command path:
   ```text
   svc-backup ALL=(root) NOPASSWD: /usr/local/bin/run-backup.sh
   ```
   > Allows `svc-backup` to run `/usr/local/bin/run-backup.sh` via `sudo` without prompting for a password.
3. Verify that all sudoers files parse cleanly:
   ```bash
   sudo visudo -c
   ```
   > Prints `parsed OK` when syntax and file checks pass.
#### Variations
- Keep `NOPASSWD:` entries isolated in `/etc/sudoers.d/` files with restrictive permissions (`0440`) so automation rules stay easy to audit.
- Combine `NOPASSWD:` with explicit command arguments only when arguments are fixed and safe.
#### Gotchas
- Windows has no `sudoers` `NOPASSWD` equivalent; Windows automation typically uses service accounts, Credential Manager, or scheduled tasks with stored credentials.

## How it works
Adding `NOPASSWD:` before a command specification in a matching sudoers rule tells `sudo` to skip password authentication for that specific user and command match while still logging execution.

## Common mistakes
- **Linux and macOS:** Writing `ALL=(ALL) NOPASSWD: ALL` for an automation account, which removes password prompts for every administrative command and creates high security risk.
- **Linux and macOS:** Allowing `NOPASSWD:` on a script or binary that is writable by non-root users, letting a local user modify the script and execute arbitrary code as `root`.

## See also
- [visudo](/command/visudo)
- [How do I safely edit sudo privileges so a syntax typo cannot lock me out of administrator access?](/how/how-edit-sudo-permissions-safely)
- [How do I allow a specific user to run only one administrative command without giving them full administrator access?](/how/how-grant-user-sudo-for-one-command)

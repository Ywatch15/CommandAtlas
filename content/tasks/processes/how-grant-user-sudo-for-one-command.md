---
slug: how-grant-user-sudo-for-one-command
question: How do I allow a specific user to run only one administrative command without giving them full administrator access?
alsoAsked:
- allow user to run one command with sudo
- grant single command sudo access visudo
- restrict user in sudoers to specific command
- sudoers rule for one command only
- least privilege sudo command linux
category: processes
difficulty: advanced
platforms: [unix]
commands: [visudo]
relatedTasks: [how-edit-sudo-permissions-safely, how-configure-passwordless-sudo-safely, how-understand-and-check-setuid-permission]
status: draft
---

## Short answer
Use `sudo visudo` to add a rule with the full path to that single command (such as `<username> ALL=(root) /usr/bin/systemctl restart nginx`) and validate with `sudo visudo -c`.
- **Linux and macOS:** `sudo visudo`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Open a dedicated drop-in file in `visudo` for least-privilege rules:
   ```bash
   sudo visudo -f /etc/sudoers.d/single-cmd
   ```
   > Opens `/etc/sudoers.d/single-cmd` and checks syntax when you save.
2. Add a rule specifying the exact full executable path for the single allowed command:
   ```text
   deployuser ALL=(root) /usr/bin/systemctl restart myapp.service
   ```
   > Grants `deployuser` permission to run only `/usr/bin/systemctl restart myapp.service` via `sudo` rather than arbitrary commands.
3. Verify sudoers syntax across all files:
   ```bash
   sudo visudo -c
   ```
   > Prints `parsed OK` if all sudoers entries are syntactically valid.
#### Variations
- Check the exact path of the target binary first (`which <command>`) before putting it into a sudoers rule.
- Scope the rule to a specific run-as user other than `root` if needed, such as `(appuser)`.
#### Gotchas
- Windows has no `sudoers` or `visudo` equivalent; Windows delegates specific tasks via role/service permissions, scheduled tasks, or privilege assignments rather than sudoers rules.

## How it works
`sudo` evaluates rules in `/etc/sudoers` and `/etc/sudoers.d/*` against the invoking user, target host, run-as user, and command path/arguments. Listing an explicit command path restricts execution to that entry rather than `ALL`.

## Common mistakes
- **Linux and macOS:** Granting broad commands or shell/interpreter binaries (such as `/bin/sh` or `/usr/bin/env`) or wildcarded arguments that allow unintended privilege escalation.
- **Linux and macOS:** Using a relative command name instead of the full executable path in `sudoers`.

## See also
- [visudo](/command/visudo)
- [How do I safely edit sudo privileges so a syntax typo cannot lock me out of administrator access?](/how/how-edit-sudo-permissions-safely)
- [How do I safely allow a specific command to run via sudo without a password prompt for automation?](/how/how-configure-passwordless-sudo-safely)

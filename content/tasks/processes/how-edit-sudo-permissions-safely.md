---
slug: how-edit-sudo-permissions-safely
question: How do I safely edit sudo privileges so a syntax typo cannot lock me out of administrator access?
alsoAsked:
- edit /etc/sudoers safely with visudo
- avoid syntax error locking out sudo
- validate sudoers file syntax
- visudo -c check sudoers
- edit sudoers without breaking sudo
category: processes
difficulty: intermediate
platforms: [unix]
commands: [visudo]
relatedTasks: [how-grant-user-sudo-for-one-command, how-configure-passwordless-sudo-safely]
status: draft
---

## Short answer
Edit sudo configuration with `sudo visudo` (or a file under `/etc/sudoers.d/` using `sudo visudo -f ...`) so syntax is checked before saving, and validate with `sudo visudo -c`.
- **Linux and macOS:** `sudo visudo`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Open the sudoers configuration safely with `visudo`:
   ```bash
   sudo visudo
   ```
   > Opens `/etc/sudoers` in your configured editor and validates syntax upon saving, refusing broken edits.
2. Or edit a dedicated drop-in file inside `/etc/sudoers.d/`:
   ```bash
   sudo visudo -f /etc/sudoers.d/custom-admin
   ```
   > Edits or creates `/etc/sudoers.d/custom-admin` with syntax validation on save.
3. Check syntax across `/etc/sudoers` and included drop-in files:
   ```bash
   sudo visudo -c
   ```
   > Prints `parsed OK` for valid sudoers files or reports the exact line number of any syntax error.
#### Variations
- Keep an active root or privileged shell open while testing sudo changes so you have a recovery path if needed.
- Use `sudo visudo -c -f /etc/sudoers.d/custom-admin` to check a specific sudoers file.
#### Gotchas
- Windows has no `/etc/sudoers` or `visudo` equivalent; Windows administrative group membership and User Account Control (UAC) policies manage elevated privileges instead.

## How it works
`visudo` edits a temporary copy of the sudoers file, acquires a lock to prevent concurrent edits, and runs `sudoers` parser checks before installing the updated file. If a syntax error is detected, it warns you and lets you fix or abort rather than saving a broken configuration.

## Common mistakes
- **Linux and macOS:** Editing `/etc/sudoers` directly with a plain text editor (`nano` or `vim`) without syntax validation, which can introduce a typo that breaks `sudo` across the system.
- **Linux and macOS:** Creating files in `/etc/sudoers.d/` with improper permissions or stray backup/tilde filenames (`~` or `.bak`) that `sudo` skips or warns about.

## See also
- [visudo](/command/visudo)
- [How do I allow a specific user to run only one administrative command without giving them full administrator access?](/how/how-grant-user-sudo-for-one-command)
- [How do I safely allow a specific command to run via sudo without a password prompt for automation?](/how/how-configure-passwordless-sudo-safely)

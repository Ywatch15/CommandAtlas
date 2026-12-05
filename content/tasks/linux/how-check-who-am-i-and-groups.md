---
slug: how-check-who-am-i-and-groups
question: How do I check my current username, user ID, and which permission groups I belong to?
alsoAsked:
  - check current user and groups in linux
  - find my UID and GID linux terminal
  - id command vs whoami explained
  - see if my user is in sudo or docker group
  - check groups of another user linux
  - verify effective user inside sudo script
  - list all permission groups I belong to
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ whoami ]
relatedTasks: [ how-add-user-to-sudo-or-docker-group, how-change-file-owner-and-group, how-fix-permission-denied-script ]
status: draft
---

## Short answer
Run `id` to print your numeric user ID (`uid`), primary group ID (`gid`), and every permission group your account belongs to, or `whoami` for your username alone.

```bash
id
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display your username, UID, primary GID, and all supplementary groups:
   ```bash
   id
   ```
   > Prints a line such as `uid=1000(alex) gid=1000(alex) groups=1000(alex),27(sudo),999(docker)`.

2. Print only your effective username (useful in prompts and scripts):
   ```bash
   whoami
   ```
   > Outputs a single word such as `alex` (or `root` if executed under `sudo`).

3. Print only the space-separated list of group names for your session:
   ```bash
   id -Gn
   ```
   > Lists all active group names such as `alex sudo docker`.

#### Variations
- Inspect the UID and groups of a different user account: `id www-data`
- Print only your numeric user ID (for example, when configuring Docker `PUID` or bind-mount ownership): `id -u`
- Print only your primary numeric group ID (`PGID`): `id -g`
- Check your original login username even while running inside `sudo` or `su`: `logname`

## How it works
Linux tracks process identity numerically via user IDs (`UID`) and group IDs (`GID`), mapping them to human-readable names via `/etc/passwd` and `/etc/group`. `id` queries the current process credentials and resolves both numeric IDs and names, while `whoami` prints only the effective username (equivalent to `id -un`).

## Common mistakes
- **Linux and macOS:** Adding yourself to a new group (like `docker` or `sudo`) with `usermod -aG` and seeing it missing from `id`; your active login shell only loads group memberships at login time, so log out and back in (or run `newgrp docker` for the current shell) before checking `id`.
- **Linux and macOS:** Checking `id "$USER"` instead of plain `id` after running `usermod -aG`; `id "$USER"` reads `/etc/group` (showing your *future* groups), whereas plain `id` shows the groups actually active in your *current* running shell session.
- **Linux and macOS:** Confusing `whoami` with `$USER`; under `su` or misconfigured environments `$USER` can remain stale, whereas `whoami` (and `id -un`) always reads the real effective UID from the kernel.

## See also
- [whoami](/command/whoami)
- [How do I add an existing user to the sudo or docker group without wiping out their other groups?](/how/how-add-user-to-sudo-or-docker-group)
- [Files created with sudo belong to root—how do I change ownership of a folder back to my user?](/how/how-change-file-owner-and-group)

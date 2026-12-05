---
slug: how-add-user-to-sudo-or-docker-group
question: How do I add an existing user to the sudo or docker group without wiping out their other groups?
alsoAsked:
  - add user to docker group linux without sudo
  - add existing user to sudo or wheel group
  - usermod -aG explained why -a is required
  - docker permission denied got permission denied trying to connect to daemon socket
  - apply new linux group membership without rebooting
  - check if user was added to group linux
  - accidentally wiped user groups with usermod -G
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ sudo, whoami ]
relatedTasks: [ how-check-who-am-i-and-groups, how-change-file-owner-and-group, how-fix-permission-denied-script ]
status: draft
---

## Short answer
Always combine `-a` (append) with `-G` by running `sudo usermod -aG <group> <username>`, then log out and back in so your session loads the new group.

```bash
sudo usermod -aG docker "$USER"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Record the user's current groups first so you have a clear before/after check:
   ```bash
   id alex
   ```
   > Prints all existing UIDs and supplementary groups (for example, `groups=1000(alex),27(sudo),4(adm)`).

2. Append the user to the target group (`sudo` on Debian/Ubuntu, `wheel` on RHEL/Fedora/Arch, or `docker`) without removing existing groups:
   ```bash
   sudo usermod -aG docker alex
   ```
   > Adds `alex` to the `docker` entry in `/etc/group` while preserving every existing supplementary group; prints no output on success.

3. Confirm the group database was updated:
   ```bash
   groups alex
   ```
   > Prints all existing groups plus `docker` at the end.

4. Activate the new group in your current terminal immediately (or log out and back in for all terminals and desktop apps):
   ```bash
   newgrp docker && id
   ```
   > Starts a subshell with `docker` active in your live credentials and prints `id` confirming `docker` is now loaded.

#### Variations
- Add a user to multiple groups in one command (comma-separated, no spaces): `sudo usermod -aG sudo,docker,www-data alex`
- Remove a user from a specific supplementary group cleanly without touching other groups (Debian/Ubuntu `gpasswd` works across most distros): `sudo gpasswd -d alex docker`
- Verify the exact admin group name on your distribution (`sudo` on Debian/Ubuntu vs `wheel` on RHEL/Rocky/Fedora/Arch): `getent group sudo wheel`

## How it works
Linux stores supplementary group memberships in `/etc/group`. `usermod -G <group> <user>` replaces the user's entire supplementary group list unless `-a` (`--append`) is also passed. Because a user's active process credentials are only initialized at login time, running shells do not pick up edits to `/etc/group` until a new login session starts or `newgrp` runs.

## Common mistakes
- **Linux and macOS:** Omitting `-a` and running `sudo usermod -G docker alex`—**warning:** without `-a`, `usermod` removes `alex` from *every other supplementary group* (including `sudo`/`wheel`), which can immediately lock you out of `sudo`! Always check current groups with `id <user>` first and always type `-aG` together.
- **Linux and macOS:** Running `docker ps` immediately after `sudo usermod -aG docker "$USER"` in the same SSH session and still seeing `permission denied`; log out and reconnect over SSH (or run `newgrp docker` for the current shell) so the new group takes effect.
- **Linux and macOS:** Adding untrusted users to the `docker` group assuming it is sandboxed—**warning:** `docker` group membership grants full root-equivalent access to the host (anyone in `docker` can mount `/` into a privileged container); only grant `docker` access to trusted admins, or use Rootless Docker.

## See also
- [How do I check my current username, user ID, and which permission groups I belong to?](/how/how-check-who-am-i-and-groups)
- [Files created with sudo belong to root—how do I change ownership of a folder back to my user?](/how/how-change-file-owner-and-group)

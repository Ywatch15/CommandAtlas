---
slug: err-perm-chown-invalid-user
title: "chown: invalid user: '<x>'"
tool: chown
category: permissions
platforms: [unix]
difficulty: beginner
signatures:
- "chown: invalid user: '<x>'"
- "chown: <x>: illegal user name"
- "chown: invalid group: '<x>'"
alsoSeenAs:
- chown invalid user error linux
- chown invalid user www-data or nginx
- docker chown invalid user
- chown user group syntax error
commands: [chown, chgrp, chmod]
relatedTasks: [how-allow-group-collaborate-in-shared-folder, how-change-only-group-ownership, how-copy-permissions-from-another-file]
relatedErrors: [err-perm-operation-not-permitted, err-perm-chmod-cannot-access]
status: draft
---

## What it means
`chown` could not find the username (or group name) you specified in the system's user/group database (`/etc/passwd` and `/etc/group`).

## Likely causes
1. There is a typo in the username or group name, or wrong capitalization (Unix usernames are case-sensitive).
2. You are referencing a service account (such as `www-data`, `nginx`, `postgres`, or `node`) that does not exist in this OS or container image (for example, Ubuntu uses `www-data` while RHEL/Alpine Nginx often uses `nginx`).
3. You swapped the `user:group` separator (using a dot `.` instead of a colon `:`) or omitted the username when changing only the group.
4. A script variable inside `chown "$USER_NAME:$GROUP_NAME"` expanded to an empty string or wrong value.

## How to fix it

### 1. Check whether the user and group actually exist
```bash
id username
getent group groupname
```
> `id` prints the user's UID, GID, and groups—or `no such user` if missing. `getent group` confirms whether the group name exists.

### 2. List matching service accounts if unsure of the exact name
```bash
getent passwd | grep -iE 'www|nginx|http|node|postgres'
```
> Shows the actual system username installed by your distribution (for example, `www-data` on Debian/Ubuntu, `nginx` on RHEL/Fedora, `http` on Arch).

### 3. Use colon syntax for user:group (or chgrp for group-only changes)
```bash
sudo chown www-data:www-data /var/www/html
```
> Use `user:group` with a colon `:`. To change *only* the group, use `sudo chown :www-data /var/www/html` or `sudo chgrp www-data /var/www/html`.

### 4. Use numeric UID:GID inside minimal Docker containers if needed
```bash
chown -R 1000:1000 /app
```
> Numeric IDs work even when a username is not defined in `/etc/passwd` (such as inside `scratch` or `distroless` stages).

## Platform notes
- **macOS:** BSD `chown` prints `chown: <x>: illegal user name` instead of `invalid user`. Check users with `dscl . -list /Users` or `id <username>`.
- **Linux:** Use `getent passwd <user>` and `getent group <group>` so LDAP/SSSD network accounts are checked in addition to `/etc/passwd`.

## Prevent it
- Verify service usernames with `id <user>` in setup scripts or Dockerfiles instead of assuming `www-data` exists across every Linux distro.

## See also
- [chown](/command/chown)
- [chgrp](/command/chgrp)
- [chmod](/command/chmod)

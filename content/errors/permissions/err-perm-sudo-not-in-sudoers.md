---
slug: err-perm-sudo-not-in-sudoers
title: "<x> is not in the sudoers file. This incident will be reported."
tool: visudo
category: permissions
platforms: [unix]
difficulty: intermediate
signatures:
- "<x> is not in the sudoers file. This incident will be reported."
- "<x> is not in the sudoers file."
alsoSeenAs:
- user is not in the sudoers file this incident will be reported
- debian or ubuntu user cannot use sudo
- how to add user to sudoers safely with visudo
- sudo permission denied not in sudoers file
commands: [visudo, chmod, chown]
relatedTasks: [how-copy-permissions-from-another-file, how-allow-group-collaborate-in-shared-folder, how-change-file-owner-and-group]
relatedErrors: [err-perm-operation-not-permitted, err-permission-denied]
status: draft
---

## What it means
Your user account tried to run a command with `sudo`, but neither your username nor any of your groups is granted privilege in `/etc/sudoers` or `/etc/sudoers.d/`. (On standard setups, "This incident will be reported" simply logs an entry to the system auth log or sends local mail to root—it does not notify anyone externally.)

## Likely causes
1. A newly created Linux user was not added to the admin group (`sudo` on Debian/Ubuntu, `wheel` on RHEL/Fedora/Arch).
2. You were added to `sudo` or `wheel`, but have not logged out and back in to refresh your session's group list.
3. A custom drop-in file under `/etc/sudoers.d/` has wrong permissions (sudoers files must be `0440` owned by `root:root`) or a syntax error.

## How to fix it

### 1. Check your current group membership
```bash
id
```
> Look for `sudo` (Debian/Ubuntu) or `wheel` (RHEL/Fedora/Rocky/Arch) in your `groups=` output. If it is already listed, log out and back in so your current shell picks it up.

### 2. Switch to root to add your user to the admin group
```bash
su -
usermod -aG sudo youruser
```
> Switches to the `root` account (you need the root password—if this is a work or shared server without root access, ask your system administrator to add you). On RHEL/Fedora/Arch, replace `sudo` with `wheel`.

### 3. Or add a dedicated drop-in rule safely with visudo
```bash
visudo -f /etc/sudoers.d/youruser
```
> Add a single scoped line (for example, `youruser ALL=(ALL:ALL) ALL`). `visudo` validates syntax before saving so a typo cannot lock out `sudo` across the entire machine. Ensure permissions are `0440`: `chmod 0440 /etc/sudoers.d/youruser`.

### 4. Log out, log back in, and verify sudo works
```bash
id && sudo -v
```
> Confirms `sudo` (or `wheel`) appears in `id` and `sudo -v` accepts your password cleanly without the `not in the sudoers file` error.

## Platform notes
- **Debian (minimal install):** If you set a `root` password during installation, Debian does not add your normal user to `sudo` by default. Log in via `su -`, install `sudo` if missing (`apt install sudo`), and run `usermod -aG sudo youruser`.
- **macOS:** Only Administrator accounts belong to the `admin` group and can run `sudo`. Update the user in System Settings > Users & Groups.

## Prevent it
- Always edit sudoers configuration using `visudo` (never plain `nano`/`vim` on `/etc/sudoers` directly) so syntax errors are caught before saving.
- Use drop-in files under `/etc/sudoers.d/` with `0440` permissions instead of modifying the main `/etc/sudoers` file.

## See also
- [visudo](/command/visudo)
- [chmod](/command/chmod)
- [chown](/command/chown)

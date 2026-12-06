---
slug: grant-limited-admin-access
title: Grant Limited Admin Access With sudo
category: permissions
difficulty: intermediate
tags: [sudo, visudo, security, permissions, least-privilege]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: visudo
    note: Create a syntax-validated drop-in file under /etc/sudoers.d/ granting one exact command.
  - command: sudo
    note: Inspect the user's effective sudo privileges before testing live.
  - command: su
    note: Switch into the target user's login shell to test the rule realistically.
  - command: whoami
    note: Confirm your active identity and verify both the allowed command and that unauthorized commands remain blocked.
relatedWorkflows: [lock-down-sensitive-files, secure-ssh-server, share-a-folder-with-a-team]
status: draft
---

## Overview
Giving a developer or deployment account full `sudo` access grants unrestricted root control when they only need to restart one service. This workflow creates a narrow, syntax-checked sudoers rule for a single command and verifies that the user can run only that command. Targets Linux and macOS shells; requires existing `sudo` (root) privileges and an existing target user (such as `deploy`).

## Workflow Execution

### Step 1: Create a validated drop-in rule with `visudo`
```bash
sudo visudo -f /etc/sudoers.d/deploy-nginx
```
**Warning:** Never edit `/etc/sudoers` directly with a plain editor like `nano` or `vim`—a single syntax error breaks `sudo` for everyone and can lock you out of root access. Always use `visudo`, which checks syntax before saving, and keep a separate root shell open while making changes.

Add one narrow rule specifying the full binary path and exact arguments (confirm the binary path first with `command -v systemctl`):
```sudoers
deploy ALL=(root) /usr/bin/systemctl reload nginx
```
Save and exit; `visudo` refuses to write the file if there is a syntax error, and using `/etc/sudoers.d/` avoids merge conflicts during OS upgrades.

### Step 2: Inspect the user's granted rules with `sudo`
```bash
sudo -l -U deploy
```
Prints the exact commands `deploy` is permitted to run via `sudo` (showing `(root) /usr/bin/systemctl reload nginx`). Confirm no broader `ALL` or wildcard rules are inadvertently active for that user.

Checking `sudo -l -U` immediately verifies that `/etc/sudoers.d/deploy-nginx` has the required `0440` permissions and was parsed by `sudo` without being silently skipped.

### Step 3: Switch to the target user's shell with `su`
```bash
sudo su - deploy
```
Opens a clean login shell (`-`) as `deploy` with `deploy`'s own environment and `PATH`.

Testing from inside `deploy`'s actual session catches subtle environment or permission issues that running as `root` would mask.

### Step 4: Confirm your identity with `whoami` and test the rule
```bash
whoami && sudo /usr/bin/systemctl reload nginx
```
Prints `deploy` to confirm you are no longer running as `root`, then tests the exact permitted command. Afterward, verify that an unauthorized command (such as `sudo /usr/bin/systemctl stop nginx` or `sudo ls /root`) is rejected with `Sorry, user deploy is not allowed to execute...`, and type `exit` to return to your admin shell.

Testing both the allowed command and a disallowed command proves least-privilege enforcement works before handing the account over.

## References
- [visudo command reference](/command/visudo)
- [sudo command reference](/command/sudo)
- [su command reference](/command/su)
- [whoami command reference](/command/whoami)

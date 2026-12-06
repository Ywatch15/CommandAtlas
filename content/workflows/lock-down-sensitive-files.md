---
slug: lock-down-sensitive-files
title: Lock Down Sensitive Files
category: permissions
difficulty: intermediate
tags: [security, permissions, chmod, umask, immutable]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: chmod
    note: Restrict sensitive directories and credential files strictly to owner-only access.
  - command: chown
    note: Confirm the exact user and group owning the secrets so no other account can read them.
  - command: umask
    note: Set a restrictive umask in your shell or script before creating new secret files.
  - command: chattr
    note: Optionally mark static production configs immutable so even root cannot overwrite them accidentally.
  - command: lsattr
    note: Verify which files carry the immutable attribute so future maintenance is not blocked unexpectedly.
relatedWorkflows: [share-a-folder-with-a-team, grant-limited-admin-access, secure-ssh-server]
status: draft
---

## Overview
Configuration files containing API tokens, database passwords, or private keys are often created with default `644` permissions that let any local user or compromised service read them. This workflow tightens file modes and ownership, prevents future secrets from being created too open, and optionally locks critical static configs against accidental modification. Targets Linux shells (Steps 1–3 also work on macOS; `chattr`/`lsattr` are Linux-specific on `ext4`, `xfs`, and `btrfs`); requires `sudo` for `chown` and `chattr`.

## Workflow Execution

### Step 1: Restrict directory and file modes with `chmod`
```bash
chmod 700 /etc/myapp/secrets && chmod 600 /etc/myapp/secrets/.env
```
Locks the `secrets` directory to owner read/write/traverse (`drwx------`) and `.env` to owner read/write only (`-rw-------`). Neither group members nor other local users can list the folder or read the file.

Tightening permissions first immediately closes any active exposure window. Keep `700` on the directory (not `600`) so the owning service or user can still traverse inside it.

### Step 2: Verify and enforce exact ownership with `chown`
```bash
sudo chown -RP myapp:myapp /etc/myapp/secrets
```
Assigns both the directory and every secret file inside it strictly to the dedicated `myapp` service account without following symbolic links (`-P`).

Mode `600` only protects a file if the right user owns it. Confirming ownership right after `chmod` guarantees that only the intended service (and `root`) can read `.env`, and prevents files created under `sudo` from staying owned by `root` when the app runs as `myapp`.

### Step 3: Prevent overly open new secrets with `umask`
```bash
(umask 077 && touch /etc/myapp/secrets/api.key && ls -l /etc/myapp/secrets/api.key)
```
Sets `umask 077` inside a subshell before creating `api.key`, stripping all group and other bits from the instant the file is created (`-rw-------`). Running inside parentheses keeps the stricter `umask` scoped to that command without altering your interactive shell.

Creating a file first and running `chmod 600` afterward leaves a brief race window where other local users can open the file before permissions tighten. Setting `umask 077` eliminates that window completely.

### Step 4: Lock static production configs with `chattr`
```bash
sudo chattr +i /etc/myapp/production.conf
```
**Warning:** Setting the immutable attribute (`+i`) blocks *all* edits, renames, and deletions—even by `root`, package managers, or deployment scripts—until you explicitly remove it with `sudo chattr -i /etc/myapp/production.conf`. Only apply `+i` to static files that should never change without a deliberate unlock.

Use `chattr +i` as an extra safeguard against accidental overwrites or `rm` typos on critical configuration files that rarely change.

### Step 5: Verify extended attributes with `lsattr`
```bash
lsattr /etc/myapp/production.conf
```
Prints the file's attribute flags (for example, `----i---------e------- /etc/myapp/production.conf`), confirming the `i` (immutable) flag is active.

Checking with `lsattr` confirms the lock took effect and reminds you how to diagnose `Operation not permitted` errors later when you legitimately need to edit the file (unlock first with `sudo chattr -i`).

## References
- [chmod command reference](/command/chmod)
- [chown command reference](/command/chown)
- [umask command reference](/command/umask)
- [chattr command reference](/command/chattr)
- [lsattr command reference](/command/lsattr)

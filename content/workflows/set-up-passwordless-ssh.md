---
slug: set-up-passwordless-ssh
title: Set Up Passwordless SSH Login
category: ssh
difficulty: beginner
tags: [ssh, keys, ssh-agent, authentication, productivity]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: ssh-keygen
    note: Generate an Ed25519 key pair with a passphrase without overwriting existing keys.
  - command: ssh-copy-id
    note: Copy your public key to the remote host's authorized_keys file with safe permissions.
  - command: ssh-agent
    note: Start the local SSH authentication agent in your current shell session.
  - command: ssh-add
    note: Unlock your passphrase-protected private key once inside ssh-agent.
  - command: ssh
    note: Log in to the remote host without typing your account password or key passphrase again.
relatedWorkflows: [secure-ssh-server, transfer-files-between-machines, keep-an-ssh-tunnel-alive]
status: draft
---

## Overview
Typing your remote account password on every SSH login or `scp` transfer slows down daily work and encourages weak passwords. This workflow sets up an encrypted Ed25519 key pair, installs the public key on the remote host, and caches your unlocked key in `ssh-agent` so logins are both passwordless and protected on disk. Targets Linux and macOS shells (on Windows PowerShell, pipe `.pub` into `ssh` instead of `ssh-copy-id` and start the native `ssh-agent` service); requires existing password SSH access to the remote machine once.

## Workflow Execution

### Step 1: Create a new Ed25519 key pair with `ssh-keygen`
```bash
ls -la ~/.ssh
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_work -C "alex@laptop"
```
Lists existing keys first so you do not overwrite an active key, then generates a new Ed25519 key pair (`id_ed25519_work` and `id_ed25519_work.pub`). Enter a strong passphrase when prompted so your private key remains encrypted if your laptop is lost.

Checking `~/.ssh` and passing `-f` prevents accidental overwrites while still giving you a modern, fast key pair.

### Step 2: Install your public key on the remote machine with `ssh-copy-id`
```bash
ssh-copy-id -i ~/.ssh/id_ed25519_work.pub alex@203.0.113.10
```
Prompts once for your remote account password, creates `~/.ssh` (`700`) if missing, appends your `.pub` line to `~/.ssh/authorized_keys` (`600`), and prints `Number of key(s) added: 1`.

Using `ssh-copy-id` handles remote directory permissions automatically—wrong permissions on `~/.ssh` or `authorized_keys` are the top reason SSH silently rejects a manually copied key.

### Step 3: Start the authentication agent with `ssh-agent`
```bash
eval "$(ssh-agent -s)"
```
Launches the background `ssh-agent` process and exports `SSH_AUTH_SOCK` and `SSH_AGENT_PID` into your current shell (`Agent pid ...`).

Running `eval "$(ssh-agent -s)"` rather than plain `ssh-agent` ensures your shell actually inherits the agent socket variable so subsequent `ssh-add` and `ssh` commands can talk to it.

### Step 4: Load your unlocked private key once with `ssh-add`
```bash
ssh-add ~/.ssh/id_ed25519_work && ssh-add -l
```
Prompts for your key passphrase once, caches the decrypted key in memory, and prints the loaded key fingerprint via `ssh-add -l` (on macOS, add `--apple-use-keychain` to persist across reboots).

Using `ssh-agent` plus `ssh-add` lets you keep a passphrase on disk while avoiding repeated passphrase prompts for the rest of your session.

### Step 5: Verify passwordless login with `ssh`
```bash
ssh -i ~/.ssh/id_ed25519_work -o PasswordAuthentication=no alex@203.0.113.10
```
Connects directly to `203.0.113.10` without asking for either your remote account password or your local key passphrase. Save a short `Host` entry in `~/.ssh/config` afterward so you do not have to pass `-i` on future logins.

Testing with `-o PasswordAuthentication=no` confirms the key and agent are truly doing the authentication rather than silently falling back to a password.

## References
- [ssh-keygen command reference](/command/ssh-keygen)
- [ssh-copy-id command reference](/command/ssh-copy-id)
- [ssh-agent command reference](/command/ssh-agent)
- [ssh-add command reference](/command/ssh-add)
- [ssh command reference](/command/ssh)

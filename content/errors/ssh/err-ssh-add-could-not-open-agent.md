---
slug: err-ssh-add-could-not-open-agent
title: "Could not open a connection to your authentication agent"
tool: ssh-add
category: ssh
platforms: [unix]
difficulty: beginner
signatures:
- "Could not open a connection to your authentication agent."
alsoSeenAs:
- ssh-add fails no agent running
- cannot connect to ssh agent
- ssh_auth_sock not set
- authentication agent error ssh-add
- add key to ssh agent failed
commands: [ssh-add, ssh-agent]
relatedTasks: [how-stop-typing-ssh-key-passphrase-every-time]
relatedErrors: [err-ssh-add-error-connecting-to-agent-windows, err-ssh-permission-denied-publickey, err-ssh-too-many-authentication-failures]
status: draft
---

## What it means
`ssh-add` could not reach a running `ssh-agent` socket, usually because `SSH_AUTH_SOCK` is unset or points to a stale socket.

## Likely causes
1. No `ssh-agent` process is running in the current session.
2. `SSH_AUTH_SOCK` is empty or references a dead socket after a restart or tmux/screen attach.
3. The shell was launched without inheriting the desktop/session keyring socket.

## How to fix it

### 1. Check SSH_AUTH_SOCK
```bash
printf '%s\n' "${SSH_AUTH_SOCK:-unset}"
```
> Expect a socket path such as `/run/user/.../keyring/ssh` or `/tmp/ssh-.../agent.<pid>`; `unset` means no agent socket is wired up.

### 2. Start ssh-agent in the current shell and add the key
```bash
eval "$(ssh-agent -s)" && ssh-add ~/.ssh/id_ed25519
```
> Prints the agent PID, exports `SSH_AUTH_SOCK`, and loads the key so `ssh-add -l` lists it.

## Platform notes
- **GNU/Linux vs BSD/macOS:** On macOS, Apple's `ssh-agent` is normally launched by `launchd`; on Linux desktop sessions, check whether `gnome-keyring` or `systemd --user` manages `SSH_AUTH_SOCK`.
- **Windows:** Windows does not use Unix `eval "$(ssh-agent -s)"`; see the Windows agent connection error entry for PowerShell/OpenSSH.

## Prevent it
- Start or reuse a persistent user agent (such as a `systemd --user` ssh-agent socket) rather than spawning ad-hoc agents per shell.

## See also
- [ssh-add](/command/ssh-add)
- [ssh-agent](/command/ssh-agent)
- [err-ssh-add-error-connecting-to-agent-windows](/error/err-ssh-add-error-connecting-to-agent-windows)

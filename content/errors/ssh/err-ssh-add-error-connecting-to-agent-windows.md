---
slug: err-ssh-add-error-connecting-to-agent-windows
title: "Error connecting to agent: No such file or directory"
tool: ssh-add
category: ssh
platforms: [powershell]
difficulty: beginner
signatures:
- "Error connecting to agent: No such file or directory"
alsoSeenAs:
- ssh-add error connecting to agent on windows
- windows openssh authentication agent stopped
- ssh-agent service not running windows
- ssh-add fails in powershell
- cannot connect to ssh-agent named pipe
commands: [ssh-add, ssh-agent]
relatedTasks: [how-stop-typing-ssh-key-passphrase-every-time]
relatedErrors: [err-ssh-add-could-not-open-agent, err-ssh-permission-denied-publickey]
status: draft
---

## What it means
Windows OpenSSH `ssh-add` could not connect to the `ssh-agent` service/named pipe, so keys cannot be loaded into the agent.

## Likely causes
1. The Windows `ssh-agent` service is stopped or set to `Disabled`.
2. A third-party SSH agent (such as Pageant or 1Password) is not exposing the expected agent socket.
3. The session is running a mismatched `ssh-add` binary from another toolset (such as Git for Windows) against the Windows service.

## How to fix it

### 1. Check the Windows ssh-agent service status
```powershell
Get-Service -Name ssh-agent
```
> Expect `Status` to be `Running`; `Stopped` indicates the service needs to be started.

### 2. Start the service and add your key (Administrator)
```powershell
Start-Service -Name ssh-agent
ssh-add "$env:USERPROFILE\.ssh\id_ed25519"
```
> `Get-Service -Name ssh-agent` should report `Running`, and `ssh-add -l` should show your key fingerprint.

## Platform notes
- **PowerShell and cmd:** `Get-Service` and `Start-Service` apply to Windows PowerShell and `pwsh` on Windows (requires Administrator to change startup type or start a disabled service).

## Prevent it
- Set `ssh-agent` startup type to `Automatic` in an Administrator PowerShell session with `Set-Service -Name ssh-agent -StartupType Automatic`.

## See also
- [ssh-add](/command/ssh-add)
- [ssh-agent](/command/ssh-agent)
- [err-ssh-add-could-not-open-agent](/error/err-ssh-add-could-not-open-agent)

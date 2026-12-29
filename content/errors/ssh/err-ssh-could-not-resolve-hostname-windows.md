---
slug: err-ssh-could-not-resolve-hostname-windows
title: "ssh: Could not resolve hostname <x>: No such host is known."
tool: ssh
category: ssh
platforms: [powershell]
difficulty: beginner
signatures:
- "ssh: Could not resolve hostname <x>: No such host is known."
alsoSeenAs:
- windows powershell ssh no such host is known
- ssh could not resolve hostname windows 11
- ssh alias in windows .ssh config not found
- ssh fails to find hostname in cmd or powershell
commands: [ssh]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-could-not-resolve-hostname, err-ssh-connection-timed-out, err-ssh-no-route-to-host]
status: draft
---

## What it means
Windows OpenSSH asked the Windows DNS client to look up the hostname you typed, and Winsock returned `No such host is known.` No connection to the remote server was attempted.

## Likely causes
1. There is a typo in the hostname or `~/.ssh/config` alias.
2. Your `%USERPROFILE%\.ssh\config` file was accidentally saved by Notepad as `config.txt`, so `ssh` ignores it.
3. Your Windows DNS resolver cannot resolve the domain, or you are disconnected from the corporate VPN needed for internal names.
4. Your local Windows DNS cache holds a stale negative result.

## How to fix it

### 1. Check whether ssh reads your config alias
```powershell
ssh -G myserver | Select-String '^(hostname|user|port) '
```
> Prints the resolved `hostname`. If it prints your alias verbatim instead of an IP or full domain, `ssh` did not find a matching `Host` block.

### 2. Check for an accidental config.txt extension
```powershell
Get-ChildItem "$env:USERPROFILE\.ssh"
```
> Confirm the file is named exactly `config` with no `.txt` suffix. If you see `config.txt`, rename it with `Rename-Item "$env:USERPROFILE\.ssh\config.txt" config`.

### 3. Test DNS lookup and flush the Windows DNS cache
```powershell
Resolve-DnsName server.example.com
ipconfig /flushdns
```
> `Resolve-DnsName` prints the resolved IP address or a DNS error. If a brand-new DNS record fails to resolve, `ipconfig /flushdns` clears stale cached entries.

## Platform notes
- **PowerShell vs cmd:** Both use the same built-in `C:\Windows\System32\OpenSSH\ssh.exe` binary and print `No such host is known.`. In `cmd`, check files with `dir %USERPROFILE%\.ssh` and test DNS with `nslookup server.example.com`.
- **Git Bash / WSL:** Git Bash and WSL run Unix OpenSSH and print `Name or service not known` instead; WSL also reads `~/.ssh/config` inside Linux, not `%USERPROFILE%\.ssh\config`.

## Prevent it
- Enable file name extensions in Windows File Explorer so Notepad never hides a `.txt` extension on `.ssh\config`.
- Verify new `~/.ssh/config` entries immediately with `ssh -G <alias>`.

## See also
- [ssh](/command/ssh)

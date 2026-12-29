---
slug: err-ssh-connection-refused
title: "ssh: connect to host <x> port <x>: Connection refused"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "ssh: connect to host <x> port <x>: Connection refused"
alsoSeenAs:
- ssh connection refused on port 22
- cannot connect to server connection refused
- ssh immediately fails with connection refused
- server rejected ssh connection before login
- raspberry pi or vm ssh connection refused
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-connection-timed-out, err-ssh-no-route-to-host, err-ssh-connection-closed-by-remote-host]
status: draft
---

## What it means
Your packets reached the target machine, but nothing is accepting TCP connections on that port (or a firewall actively rejected the packet with a TCP reset). Unlike a timeout, this error returns almost immediately.

## Likely causes
1. The SSH server (`sshd`) is stopped, crashed, or not installed on the remote host.
2. `sshd` is listening on a custom port (such as `2222`) instead of default port `22`.
3. A host firewall or router is rejecting traffic on port `22` with `REJECT`.
4. You connected to the wrong IP address or a freshly booted VM whose SSH daemon has not started yet.

## How to fix it

### 1. Test whether sshd uses a non-default port
```bash
ssh -p 2222 user@host
```
> Connects if the server runs SSH on port `2222` (replace `2222` with your server's configured port).

### 2. Check whether sshd is running on the target host
```bash
sudo systemctl status ssh --no-pager
```
> Shows `Active: active (running)` if running (on RHEL, Fedora, and Rocky Linux, use `sshd` instead of `ssh`). If stopped, start it with `sudo systemctl enable --now ssh`.

### 3. Verify which address and port sshd listens on
```bash
sudo ss -tulpn | grep sshd
```
> Prints a `LISTEN` line such as `0.0.0.0:22` or `0.0.0.0:2222`. If nothing prints, inspect `/etc/ssh/sshd_config` and test syntax with `sudo sshd -t`.

### 4. Check the host firewall on the server
```bash
sudo ufw status verbose
```
> Confirm an `ALLOW IN` rule exists for `22/tcp` (or your custom SSH port). If missing, run `sudo ufw allow OpenSSH`.

## Platform notes
- **Linux:** Debian and Ubuntu name the service `ssh`; RHEL, Fedora, Rocky, and Arch name it `sshd`.
- **macOS:** Enable Remote Login in System Settings under General > Sharing, or check `sudo launchctl list | grep ssh`.
- **PowerShell and cmd:** On Windows SSH servers, check the OpenSSH Server service with `Get-Service sshd` and start it with `Start-Service sshd` in an elevated PowerShell window.

## Prevent it
- Enable `sshd` at boot (`sudo systemctl enable ssh`) and validate edits with `sudo sshd -t` before reloading.
- Save non-default ports in `~/.ssh/config` using `Port <number>` so you never forget `-p`.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)

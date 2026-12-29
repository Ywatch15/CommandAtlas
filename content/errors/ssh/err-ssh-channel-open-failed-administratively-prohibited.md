---
slug: err-ssh-channel-open-failed-administratively-prohibited
title: "channel open failed: administratively prohibited: open failed"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "channel <x>: open failed: administratively prohibited: open failed"
alsoSeenAs:
- ssh port forwarding administratively prohibited
- ssh -L or -R rejected by server
- cannot open tcpip-forward channel
- ssh tunnel denied by sshd
- administratively prohibited open failed
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-bind-address-already-in-use, err-ssh-connection-refused]
status: draft
---

## What it means
The SSH connection succeeded, but the remote `sshd` (or client) refused to open the requested forwarding channel (local `-L`, remote `-R`, or dynamic `-D`).

## Likely causes
1. `AllowTcpForwarding no` (or `DisableForwarding yes`) is set in the server's `sshd_config` or for your user/match block.
2. `PermitOpen` restricts forwarding to specific destination hosts or ports that your request does not match.
3. For `-R` tunnels, `GatewayPorts` or server policy blocks the requested remote bind address.

## How to fix it

### 1. Reproduce with verbose SSH output
```bash
ssh -vvv -N -L 8080:localhost:80 user@host
```
> Confirms authentication passed and shows the exact `open failed: administratively prohibited` channel rejection.

### 2. Inspect effective forwarding directives on the server
```bash
sudo sshd -T | grep -iE 'allowtcpforwarding|permitopen|gatewayports|disableforwarding'
```
> Prints the active `sshd` policy values so you can see which directive blocks the channel.

## Platform notes
- **PowerShell and cmd:** OpenSSH client forwarding flags (`-L`, `-R`, `-D`) match Unix; server-side `sshd -T` requires administrative access on the SSH host.

## Prevent it
- Keep `AllowTcpForwarding` scoped with `Match User` or `Match Group` blocks rather than disabling it globally if authorized users need tunnels.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)
- [err-ssh-remote-port-forwarding-failed](/error/err-ssh-remote-port-forwarding-failed)
- [err-ssh-bind-address-already-in-use](/error/err-ssh-bind-address-already-in-use)

---
slug: how-connect-through-jump-host-bastion-ssh
question: How do I SSH into a private machine that is only reachable through a jump host (bastion) in one command?
alsoAsked:
- ssh through bastion or jump host ProxyJump -J
- connect to private VPC server via jump box in one command
- save ProxyJump in ~/.ssh/config
- chain multiple ssh jump hosts comma separated
- scp through jump host with -J
- why ProxyJump is safer than ssh agent forwarding
- ssh -J in windows powershell and command prompt
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh]
relatedTasks: [how-save-ssh-shortcuts-in-config-file, how-connect-to-remote-computer-over-ssh, how-forward-remote-port-to-localhost-over-ssh, how-copy-files-over-ssh-with-scp]
status: draft
---

## Short answer
Use `ssh -J <user>@<bastion> <user>@<private-host>` (or save `ProxyJump` in `~/.ssh/config`) so OpenSSH tunnels end-to-end through the bastion without copying your private key onto the bastion.
- **Any shell:** `ssh -J alex@bastion.example.com alex@10.0.1.25`

## Platforms

### Any shell
#### Steps
1. Connect straight through a bastion host to a private internal machine in one command (`-J` = `ProxyJump`):
   ```bash
   ssh -J alex@bastion.example.com alex@10.0.1.25
   ```
   > Authenticates to `bastion.example.com` first, then establishes a second end-to-end encrypted SSH session directly from your local computer to `10.0.1.25`.
2. Save the jump-host setup permanently in `~/.ssh/config` (`%USERPROFILE%\.ssh\config` on Windows) so you can just type `ssh internal-app`:
   ```sshconfig
   Host bastion
     HostName bastion.example.com
     User alex
     IdentityFile ~/.ssh/id_ed25519_bastion

   Host internal-app
     HostName 10.0.1.25
     User alex
     IdentityFile ~/.ssh/id_ed25519_internal
     ProxyJump bastion
   ```
   > Lets you connect with `ssh internal-app` and copy files directly with `scp ./app.env internal-app:/srv/app/`.
3. Test the saved alias:
   ```bash
   ssh internal-app
   ```
   > Drops you straight into `10.0.1.25`'s shell while keeping both private keys strictly on your local computer.
#### Variations
- Chain two jump hosts in sequence (comma-separated, no spaces): `ssh -J alex@jump1.example.com,alex@jump2.internal alex@10.0.2.50`
- Copy files through a jump host on the command line without editing `~/.ssh/config`: `scp -J alex@bastion.example.com ./release.tar.gz alex@10.0.1.25:/tmp/`
- Specify a custom port on the jump host: `ssh -J alex@bastion.example.com:2222 alex@10.0.1.25`
#### Shell differences
- **Windows PowerShell and Command Prompt:** OpenSSH built into Windows 10/11 supports `-J` and `ProxyJump` natively with the exact same syntax.
#### Gotchas
- `ProxyJump` requires TCP forwarding (`AllowTcpForwarding yes`) to be enabled on the bastion's `sshd_config` (which is the default on most Linux servers).

## How it works
Unlike logging into the bastion and running `ssh` from there (which requires copying private keys onto the bastion or risky agent forwarding), `ProxyJump` (`-J`) asks the bastion only to forward raw encrypted TCP bytes to the target host. Your local computer performs the entire authentication and encryption handshake directly with the private machine, so the bastion never sees your plaintext traffic or private keys.

## Common mistakes
- **Any platform:** Copying your private key (`id_ed25519`) onto the bastion host so you can SSH onward from it—**warning:** storing private keys on a shared jump host exposes every internal server if the bastion is ever compromised. Always keep private keys on your local machine and use `ProxyJump` (`-J`).
- **Any platform:** Adding spaces after the comma when chaining multiple jump hosts (`-J jump1, jump2`), which causes `ssh` to treat `jump2` as the final target instead of a jump host.

## See also
- [ssh](/command/ssh)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)
- [How do I securely access a private database or dashboard on a remote machine through a local SSH tunnel?](/how/how-forward-remote-port-to-localhost-over-ssh)
- [How do I securely upload or download files and folders between my computer and a remote machine?](/how/how-copy-files-over-ssh-with-scp)

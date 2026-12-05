---
slug: how-save-ssh-shortcuts-in-config-file
question: I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?
alsoAsked:
- ssh config file shortcut alias example
- ~/.ssh/config host hostname user identityfile
- save ssh port and key path permanently
- ssh config file location on windows powershell and cmd
- use ssh config alias with scp and sftp
- ssh config IdentitiesOnly yes explained
- fix bad owner or permissions on ~/.ssh/config
category: ssh
difficulty: beginner
platforms: [any]
commands: [ssh]
relatedTasks: [how-connect-to-remote-computer-over-ssh, how-copy-files-over-ssh-with-scp, how-connect-through-jump-host-bastion-ssh, how-keep-ssh-connection-from-freezing-or-timing-out]
status: draft
---

## Short answer
Add a `Host <alias>` block to your `~/.ssh/config` file (`%USERPROFILE%\.ssh\config` on Windows) so `ssh <alias>`, `scp`, and `sftp` automatically fill in the IP, user, port and key path.
- **Any shell:** Define `Host prod` in `~/.ssh/config`, then run `ssh prod`

## Platforms

### Any shell
#### Steps
1. Open or create `~/.ssh/config` (Linux/macOS: `nano ~/.ssh/config`; Windows PowerShell: `notepad "$env:USERPROFILE\.ssh\config"`) and add a `Host` block:
   ```sshconfig
   Host prod-web
     HostName 203.0.113.10
     User alex
     Port 2222
     IdentityFile ~/.ssh/id_ed25519_work
     IdentitiesOnly yes
   ```
   > Maps the short name `prod-web` to the server's IP, username, custom port and specific private key (`IdentitiesOnly yes` stops SSH from trying unrelated keys and hitting "Too many authentication failures").
2. On Linux and macOS, set strict owner-only permissions on `~/.ssh/config` so OpenSSH does not reject it:
   ```bash
   chmod 700 ~/.ssh && chmod 600 ~/.ssh/config
   ```
   > Prevents `Bad owner or permissions on ~/.ssh/config` errors.
3. Verify how OpenSSH resolves your alias without even connecting (`-G` prints the effective config):
   ```bash
   ssh -G prod-web | grep -E '^(hostname|user|port|identityfile) '
   ```
   > Prints the exact resolved `hostname`, `user`, `port` and `identityfile` values (in PowerShell, pipe to `Select-String '^(hostname|user|port|identityfile) '`; in cmd, `findstr /b "hostname user port identityfile"`).
4. Connect using just the short alias:
   ```bash
   ssh prod-web
   ```
   > Connects to `alex@203.0.113.10` on port `2222` using `id_ed25519_work`—the same alias works automatically in `scp` and `sftp` too.
#### Variations
- Apply shared defaults (such as keepalives) to all hosts by placing a `Host *` block at the *bottom* of `~/.ssh/config`.
#### Shell differences
- **Windows:** Save the file at `C:\Users\<YourName>\.ssh\config` (no `.txt` extension!); OpenSSH on Windows understands `~` inside `IdentityFile ~/.ssh/id_ed25519_work`.
#### Gotchas
- OpenSSH applies the **first** matching value it reads from top to bottom, so always place specific `Host prod-web` blocks *above* wildcard `Host *` blocks.

## How it works
Before opening a network connection, `ssh`, `scp`, `sftp` and Git-over-SSH all parse `~/.ssh/config` (and system `/etc/ssh/ssh_config`) to expand your alias into connection options, authentication keys and proxy settings.

## Common mistakes
- **Windows:** Saving the file in Notepad as `config.txt` (hidden file extension) instead of `config`; verify the exact filename with `dir "%USERPROFILE%\.ssh"` in cmd or `Get-ChildItem ~\.ssh` in PowerShell.
- **Linux and macOS:** Leaving `~/.ssh/config` group-writable (`664`), which makes `ssh` refuse to run with `Bad owner or permissions on ~/.ssh/config`; fix with `chmod 600 ~/.ssh/config`.
- **Any platform:** Putting `Host *` at the *top* of the file and wondering why overrides below it are ignored; put `Host *` last.

## See also
- [ssh](/command/ssh)
- [How do I log in to a remote computer over SSH (including on a custom port)?](/how/how-connect-to-remote-computer-over-ssh)
- [How do I SSH into a private machine that is only reachable through a jump host (bastion) in one command?](/how/how-connect-through-jump-host-bastion-ssh)
- [My SSH session freezes or drops after a few minutes of inactivity—how do I enable keepalives?](/how/how-keep-ssh-connection-from-freezing-or-timing-out)

---
slug: how-connect-to-remote-computer-over-ssh
question: How do I log in to a remote computer over SSH (including on a custom port)?
alsoAsked:
- connect to remote server with ssh
- ssh login with username and IP address
- ssh custom port -p 2222
- ssh with private key file -i
- first time ssh authenticity of host warning
- how to exit an ssh session cleanly
- ssh from windows powershell macos and linux
category: ssh
difficulty: beginner
platforms: [any]
commands: [ssh]
relatedTasks: [how-save-ssh-shortcuts-in-config-file, how-set-up-passwordless-ssh-login, how-debug-ssh-permission-denied-publickey, how-fix-ssh-host-key-changed-warning]
status: draft
---

## Short answer
Run `ssh <user>@<host>` from any modern terminal (Linux, macOS, Windows PowerShell or Command Prompt), adding `-p <port>` for a non-standard port and `-i <key-path>` for a specific private key.
- **Any shell:** `ssh -p 2222 user@203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Connect to the remote computer on the default SSH port (`22`):
   ```bash
   ssh alex@203.0.113.10
   ```
   > On first connection, prints the remote host's fingerprint and prompts `Are you sure you want to continue connecting (yes/no/[fingerprint])?`; type `yes` after verifying the host, then enter your password or key passphrase.
2. Connect using a custom SSH port (`-p`) and a specific private key file (`-i`):
   ```bash
   ssh -p 2222 -i ~/.ssh/id_ed25519_work alex@203.0.113.10
   ```
   > Authenticates against port `2222` using the specified private key and opens a remote shell prompt.
3. Disconnect cleanly when finished:
   ```bash
   exit
   ```
   > Closes the remote shell and returns you to your local terminal prompt (`Connection to 203.0.113.10 closed.`).
#### Variations
- Omit `<user>@` when your local username matches the remote username: `ssh 203.0.113.10`
- Force IPv4 when a hostname's IPv6 address hangs: `ssh -4 alex@example.com`
#### Shell differences
- **Windows Command Prompt:** `~` does not expand in cmd; pass `"%USERPROFILE%\.ssh\id_ed25519_work"` instead of `~/.ssh/id_ed25519_work`.
- **Windows PowerShell:** `~` expands to your profile directory, or use `"$env:USERPROFILE\.ssh\id_ed25519_work"`.
- **Private key permissions:** OpenSSH requires owner-only permissions on private keys (`chmod 600 ~/.ssh/id_ed25519_work` on Linux/macOS, or `icacls` with `/inheritance:r /grant:r "%USERNAME%":(R)` on Windows).
#### Gotchas
- If a session freezes after a network drop and `Ctrl+C` does nothing, press `Enter`, then type `~.` (tilde followed by a period) to terminate the hung SSH client immediately.

## How it works
OpenSSH establishes an encrypted TCP connection to the remote `sshd` daemon (port 22 by default), verifies the server's host key against your local `known_hosts` file to prevent man-in-the-middle attacks, authenticates your user via key or password, and allocates a remote interactive pseudo-terminal.

## Common mistakes
- **Any platform:** Passing uppercase `-P 2222` to `ssh`; `ssh` uses lowercase `-p` for port (uppercase `-P` is for `scp`).
- **Any platform:** Typing `y` instead of the full word `yes` at the first-time host fingerprint prompt, which causes SSH to repeat the prompt or abort.
- **Windows:** Using an old Windows installation without the built-in OpenSSH Client; modern Windows 10 and 11 include `ssh.exe` by default in `C:\Windows\System32\OpenSSH\`.

## See also
- [ssh](/command/ssh)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)
- [How do I install my public SSH key on a remote machine so I can log in without a password?](/how/how-set-up-passwordless-ssh-login)
- [SSH rejects my key with "Permission denied (publickey)"—how do I trace the handshake and see why?](/how/how-debug-ssh-permission-denied-publickey)

---
slug: how-set-up-passwordless-ssh-login
question: How do I install my public SSH key on a remote machine so I can log in without a password?
alsoAsked:
- set up passwordless ssh login
- ssh-copy-id install public key on remote server
- copy ssh public key to authorized_keys from powershell
- ssh-copy-id not recognized in windows powershell fix
- ssh still asking for password after copying key
- install ssh key on custom port ssh-copy-id -p
- test ssh key login without password fallback
category: ssh
difficulty: beginner
platforms: [unix, powershell]
commands: [ssh-copy-id, ssh]
relatedTasks: [how-generate-ssh-key-pair, how-debug-ssh-permission-denied-publickey, how-stop-typing-ssh-key-passphrase-every-time, how-save-ssh-shortcuts-in-config-file]
status: draft
---

## Short answer
Append your `.pub` public key to `~/.ssh/authorized_keys` on the remote machine with strict permissions (`700` on `~/.ssh`, `600` on `authorized_keys`), then test key-only login.
- **Linux and macOS:** `ssh-copy-id -i ~/.ssh/id_ed25519.pub user@203.0.113.10`
- **PowerShell:** `Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub" | ssh user@203.0.113.10 "umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Install your public key onto the remote machine with `ssh-copy-id` (creates `~/.ssh`, appends your key, and fixes remote permissions automatically):
   ```bash
   ssh-copy-id -i ~/.ssh/id_ed25519.pub alex@203.0.113.10
   ```
   > Prompts once for your remote account password and prints `Number of key(s) added: 1`.
2. Test key-based login explicitly with password fallback disabled:
   ```bash
   ssh -i ~/.ssh/id_ed25519 -o PasswordAuthentication=no alex@203.0.113.10
   ```
   > Logs you in without asking for the remote account password (prompting only for your local key passphrase if you set one).
#### Variations
- Copy a key to a server on a custom SSH port (`-p`): `ssh-copy-id -p 2222 -i ~/.ssh/id_ed25519.pub alex@203.0.113.10`
- Copy manually if `ssh-copy-id` is not installed: `cat ~/.ssh/id_ed25519.pub | ssh alex@203.0.113.10 'umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'`
#### Gotchas
- Never pass the *private* key (`id_ed25519`) to `ssh-copy-id`—always pass the `.pub` file.

### Windows PowerShell
#### Steps
1. Pipe your local `.pub` key into a remote Linux/macOS host's `~/.ssh/authorized_keys` with safe `umask 077` permissions (Windows does not ship `ssh-copy-id`):
   ```powershell
   Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub" | ssh alex@203.0.113.10 "umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
   ```
   > Prompts once for your remote password, creates `~/.ssh` with mode `700` if missing, and appends your public key to `authorized_keys` with mode `600`.
2. Test key-only authentication without falling back to a password:
   ```powershell
   ssh -i "$env:USERPROFILE\.ssh\id_ed25519" -o PasswordAuthentication=no alex@203.0.113.10
   ```
   > Confirms SSH accepts your key directly.
#### Variations
- Copy your key to a custom SSH port (`-p 2222`): `Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub" | ssh -p 2222 alex@203.0.113.10 "umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`
#### Gotchas
- If the *remote* machine is Windows OpenSSH Server and the remote account is in the `Administrators` group, Windows `sshd` reads `C:\ProgramData\ssh\administrators_authorized_keys` instead of `~/.ssh/authorized_keys` by default.
- Command Prompt (`cmd`) has no `ssh-copy-id`; use the PowerShell pipeline above (or `type "%USERPROFILE%\.ssh\id_ed25519.pub" | ssh ...` in cmd).

## How it works
During login, `sshd` reads the remote user's `~/.ssh/authorized_keys` file and verifies that your client holds the private key matching one of those public keys. Because a writable `authorized_keys` file would let another local user inject their own key, `sshd` refuses to trust it unless `~/.ssh` (`700`), `authorized_keys` (`600`) and your home directory are not writable by group or others.

## Common mistakes
- **Any platform:** Copying the key manually without `umask 077` and leaving `~/.ssh` or `authorized_keys` group-writable, causing SSH to silently ignore the key and fall back to a password prompt; fix on the remote machine with `chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys`.
- **Any platform:** Disabling `PasswordAuthentication` in `/etc/ssh/sshd_config` *before* verifying key-only login in a separate terminal—**warning:** always test `ssh -o PasswordAuthentication=no` first and keep your current SSH session open while editing `sshd_config`.

## See also
- [ssh-copy-id](/command/ssh-copy-id)
- [ssh](/command/ssh)
- [How do I generate a modern SSH key pair without accidentally overwriting my existing keys?](/how/how-generate-ssh-key-pair)
- [SSH rejects my key with "Permission denied (publickey)"—how do I trace the handshake and see why?](/how/how-debug-ssh-permission-denied-publickey)
- [How do I load my passphrase-protected SSH key into ssh-agent so I only unlock it once per session?](/how/how-stop-typing-ssh-key-passphrase-every-time)

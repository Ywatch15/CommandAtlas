---
slug: how-generate-ssh-key-pair
question: How do I generate a modern SSH key pair without accidentally overwriting my existing keys?
alsoAsked:
- generate ed25519 ssh key pair
- ssh-keygen create new key with custom filename
- create ssh key without overwriting id_ed25519
- generate ssh key on windows powershell and cmd
- rsa vs ed25519 ssh-keygen which to use
- view public ssh key fingerprint and contents
- add passphrase to ssh key
category: ssh
difficulty: beginner
platforms: [any]
commands: [ssh-keygen]
relatedTasks: [how-set-up-passwordless-ssh-login, how-stop-typing-ssh-key-passphrase-every-time, how-save-ssh-shortcuts-in-config-file, how-connect-to-remote-computer-over-ssh]
status: draft
---

## Short answer
Check your `.ssh` folder first so you do not overwrite an active key, then generate an Ed25519 key pair with a distinct filename (`-f`) and a strong passphrase.
- **Any shell:** `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_work -C "alex@laptop"`

## Platforms

### Any shell
#### Steps
1. List your existing `.ssh` directory before generating a key so you never overwrite an existing private key:
   ```bash
   ls -la ~/.ssh
   ```
   > Shows any existing `id_ed25519` or `id_rsa` keys (on Windows Command Prompt, run `dir "%USERPROFILE%\.ssh"`; in PowerShell, `Get-ChildItem ~\.ssh`).
2. Generate a new Ed25519 key pair using a descriptive filename (`-f`) and comment label (`-C`):
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_work -C "alex@laptop"
   ```
   > Prompts for a passphrase (recommended to protect the private key if your disk is stolen), then creates two files: `id_ed25519_work` (private key—keep secret) and `id_ed25519_work.pub` (public key—safe to share).
3. Inspect the new public key and its SHA-256 fingerprint:
   ```bash
   ssh-keygen -lf ~/.ssh/id_ed25519_work.pub && cat ~/.ssh/id_ed25519_work.pub
   ```
   > Prints the key length (`256`), `SHA256:...` fingerprint, comment and the single `ssh-ed25519 AAAA...` line you paste into servers or Git hosts.
#### Variations
- Generate a 4096-bit RSA key only when connecting to legacy servers or network gear that reject Ed25519: `ssh-keygen -t rsa -b 4096 -f ~/.ssh/id_rsa_legacy -C "alex@laptop"`
- Change or add a passphrase on an existing private key without regenerating the key: `ssh-keygen -p -f ~/.ssh/id_ed25519_work`
#### Shell differences
- **Windows Command Prompt:** `~` does not expand in cmd; use `"%USERPROFILE%\.ssh\id_ed25519_work"` instead of `~/.ssh/id_ed25519_work` and `type` instead of `cat`.
- **Windows PowerShell:** `~` works in paths (`~\.ssh\id_ed25519_work`), or use `"$env:USERPROFILE\.ssh\id_ed25519_work"`.
#### Gotchas
- **Warning:** Letting `ssh-keygen` answer `y` to `Overwrite (y/n)?` permanently destroys your old private key and locks you out of every server or Git host that only trusts that key. Always check existing files first and pass `-f` with a unique name.

## How it works
`ssh-keygen` uses asymmetric cryptography (Ed25519 elliptic curve by default on modern OpenSSH) to generate a mathematically linked private key and public key. Servers store only your `.pub` key; during login, your client proves possession of the matching private key without ever sending the private key over the network.

## Common mistakes
- **Any platform:** Sharing or pasting the *private* key (`id_ed25519_work`) instead of the `.pub` file—**warning:** anyone holding your private key can authenticate as you. If a private key leaks, remove its `.pub` line from every remote `authorized_keys` and Git host immediately and generate a new pair.
- **Any platform:** Generating a custom-named key like `id_ed25519_work` and wondering why plain `ssh user@host` ignores it; OpenSSH only tries default filenames (`id_ed25519`, `id_rsa`) automatically unless you pass `-i` or configure `IdentityFile` in `~/.ssh/config`.

## See also
- [ssh-keygen](/command/ssh-keygen)
- [How do I install my public SSH key on a remote machine so I can log in without a password?](/how/how-set-up-passwordless-ssh-login)
- [How do I load my passphrase-protected SSH key into ssh-agent so I only unlock it once per session?](/how/how-stop-typing-ssh-key-passphrase-every-time)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)

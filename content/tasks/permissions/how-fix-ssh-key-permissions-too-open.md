---
slug: how-fix-ssh-key-permissions-too-open
question: My SSH client complains that my private key permissions are "too open"—how do I lock it down to owner-only?
alsoAsked:
- fix ssh UNPROTECTED PRIVATE KEY FILE permissions are too open
- chmod 600 ssh private key linux macos
- fix ssh key permissions on windows powershell
- icacls fix ssh private key permissions command prompt cmd
- bad permissions on ~/.ssh/id_ed25519 or .pem file
- AWS ec2 pem key permissions too open fix
- what permissions should .ssh folder and keys have
category: permissions
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [chmod]
relatedTasks: [how-use-symbolic-vs-numeric-permissions, how-change-file-owner-to-myself, how-check-who-has-access-to-file]
status: draft
---

## Short answer
Strip all group and other-user access from the private key so only your account can read it.
- **Linux and macOS:** `chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519`
- **PowerShell:** `icacls "$env:USERPROFILE\.ssh\id_ed25519" /inheritance:r /grant:r "$($env:USERNAME):(R)"`
- **Command Prompt:** `icacls "%USERPROFILE%\.ssh\id_ed25519" /inheritance:r /grant:r "%USERNAME%":(R)`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Lock down the `~/.ssh` directory (owner read/write/execute only) and the private key (owner read/write only):
   ```bash
   chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519
   ```
   > Removes all group and world permissions from `~/.ssh` and your private key file (replace `id_ed25519` with your `.pem` or `id_rsa` path).
2. Verify the exact permissions:
   ```bash
   ls -ld ~/.ssh && ls -l ~/.ssh/id_ed25519
   ```
   > Confirms `drwx------` on `~/.ssh` and `-rw-------` on the private key.
#### Variations
- Lock down an AWS/cloud `.pem` key even more strictly (owner read-only): `chmod 400 ~/keys/server.pem`
- Ensure your `.pub` public key stays readable (`644`): `chmod 644 ~/.ssh/id_ed25519.pub`
#### Gotchas
- On WSL (Windows Subsystem for Linux), running `chmod 600` on a key stored under `/mnt/c/...` often does nothing unless DrvFs metadata is enabled; copy the key into your Linux home folder (`~/.ssh/`) and run `chmod 600` there.

### Windows PowerShell
#### Steps
1. Inspect who currently has NTFS access to your private key:
   ```powershell
   icacls "$env:USERPROFILE\.ssh\id_ed25519"
   ```
   > Lists all inherited accounts (such as `BUILTIN\Users` or `Authenticated Users`) that trigger OpenSSH's "too open" refusal.
2. Disable inherited permissions and grant read-only access strictly to your own user account:
   ```powershell
   icacls "$env:USERPROFILE\.ssh\id_ed25519" /inheritance:r /grant:r "$($env:USERNAME):(R)"
   ```
   > Removes inherited entries and replaces the ACL so only your user can read the key.
3. Verify only your account is listed:
   ```powershell
   icacls "$env:USERPROFILE\.ssh\id_ed25519"
   ```
   > Shows a single entry for your username with `(R)`.
#### Gotchas
- If the key is owned by another user or `BUILTIN\Administrators`, OpenSSH on Windows may still reject it until you take ownership (`takeown /F "$env:USERPROFILE\.ssh\id_ed25519"`).

### Windows Command Prompt (cmd)
#### Steps
1. Disable inheritance and grant read-only access exclusively to your user:
   ```bat
   icacls "%USERPROFILE%\.ssh\id_ed25519" /inheritance:r /grant:r "%USERNAME%":(R)
   ```
   > Strips inherited group permissions (`Users`, `Everyone`) and leaves only your user with `(R)` permission.
2. Confirm the updated ACL:
   ```bat
   icacls "%USERPROFILE%\.ssh\id_ed25519"
   ```
   > Prints only your account next to the key file path.
#### Gotchas
- Quote paths containing spaces (such as `"C:\Users\Alex Smith\.ssh\server.pem"`).

## How it works
OpenSSH refuses to load any private key that is readable by other users or groups on the machine, because anyone who can read a private key file can impersonate you on remote servers. Setting `600`/`400` on Unix or stripping inherited NTFS permissions on Windows satisfies that check.

## Common mistakes
- **Linux and macOS:** Running `chmod 600 ~/.ssh` on the *folder* instead of `chmod 700 ~/.ssh`; removing execute (`x`) from `~/.ssh` locks your SSH client out of reading keys inside it.
- **Windows:** Leaving `/inheritance:r` out when running `icacls /grant:r`, which keeps inherited `Users` or `Administrators` entries and causes SSH to keep rejecting the key.

## See also
- [chmod](/command/chmod)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
- [How do I inspect the exact permissions and access control list (ACL) on a file or folder?](/how/how-check-who-has-access-to-file)

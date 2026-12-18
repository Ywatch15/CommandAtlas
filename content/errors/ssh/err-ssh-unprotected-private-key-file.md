---
slug: err-ssh-unprotected-private-key-file
title: "Permissions <x> for '<x>' are too open."
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "Permissions <x> for '<x>' are too open."
- "WARNING: UNPROTECTED PRIVATE KEY FILE!"
- "It is required that your private key files are NOT accessible by others."
- "This private key will be ignored."
alsoSeenAs:
- ssh unprotected private key file warning
- permissions 0644 or 0777 for pem key are too open
- ec2 pem file ignored by ssh
- private key will be ignored windows powershell
- ssh refuses to use my key after copying from usb or windows
commands: [ssh, ssh-add]
relatedTasks: [how-set-up-passwordless-ssh-login]
relatedErrors: [err-ssh-permission-denied-publickey, err-ssh-bad-owner-or-permissions-config, err-ssh-load-key-invalid-format]
status: draft
---

## What it means
OpenSSH detected that other local users or groups can read your private key file, so it refused to load the key and ignored it completely.

## Likely causes
1. You downloaded a `.pem` or private key file (such as an AWS EC2 key) with default `0644` or `0664` permissions.
2. You copied the key from a Windows drive, USB stick (FAT32/exFAT), or shared folder that assigns `0777` permissions.
3. On Windows, the key file inherits read permissions for `Users`, `Authenticated Users`, or `Everyone`.

## How to fix it

### 1. Check the current permissions and owner of the key
```bash
ls -ld ~/.ssh ~/.ssh/id_ed25519
```
> Shows mode bits such as `-rw-r--r--` (`0644`) or `-rwxrwxrwx` (`0777`) instead of `-rw-------` (`0600`).

### 2. Restrict the key strictly to your user account
```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519
```
> Prints no output on success. Re-run `ls -l ~/.ssh/id_ed25519` to confirm `-rw-------` (`600`) or `-r--------` (`400`).

### 3. Retry loading or using the key
```bash
ssh-add ~/.ssh/id_ed25519
ssh -i ~/.ssh/id_ed25519 user@host
```
> `ssh-add` prints `Identity added:` (or `ssh` authenticates without the unprotected-key warning).

## Platform notes
- **PowerShell and cmd:** `chmod` does not exist natively on Windows. Remove inherited ACLs and grant read access strictly to your user with `icacls`:
  `icacls "$env:USERPROFILE\.ssh\mykey.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"` (in `cmd`, replace `$env:USERPROFILE` with `%USERPROFILE%` and `$($env:USERNAME)` with `%USERNAME%`).
- **WSL:** Files stored under `/mnt/c/...` often report `0777` to Linux `chmod`. Copy the key into your Linux home directory (`~/.ssh/`) and run `chmod 600` there.

## Prevent it
- Keep private keys inside `~/.ssh` (Linux/macOS) or `%USERPROFILE%\.ssh` (Windows) instead of shared folders or mounted Windows paths.
- Use `umask 077` in scripts before creating or writing private key files.

## See also
- [ssh](/command/ssh)
- [ssh-add](/command/ssh-add)
- [How do I set up passwordless SSH login?](/how/how-set-up-passwordless-ssh-login)

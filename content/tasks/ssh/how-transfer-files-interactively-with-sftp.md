---
slug: how-transfer-files-interactively-with-sftp
question: How do I browse remote directories and upload or download files interactively over SFTP?
alsoAsked:
- use sftp command line to upload and download files
- sftp get put ls lls cd lcd explained
- transfer folders recursively with sftp get -r put -r
- connect to sftp on custom port -P
- resume interrupted file download in sftp reget reput
- use sftp from windows powershell and command prompt
- sftp vs scp when to use sftp
category: ssh
difficulty: intermediate
platforms: [any]
commands: [sftp]
relatedTasks: [how-copy-files-over-ssh-with-scp, how-connect-to-remote-computer-over-ssh, how-save-ssh-shortcuts-in-config-file]
status: draft
---

## Short answer
Open an interactive SFTP session with `sftp <user>@<host>` (or `-P <port>` for a custom port), navigate with `cd`/`ls` (remote) and `lcd`/`lls` (local), and transfer files with `get` and `put`.
- **Any shell:** `sftp alex@203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Connect to the remote machine over SFTP (honors your `~/.ssh/config` aliases and SSH keys automatically):
   ```bash
   sftp -P 2222 alex@203.0.113.10
   ```
   > Opens an interactive `sftp>` prompt authenticated over SSH (omit `-P 2222` for default port 22).
2. Inspect and navigate remote directories (`pwd`, `ls`, `cd`) and local directories (`lpwd`, `lls`, `lcd`) at the `sftp>` prompt:
   ```text
   sftp> pwd
   sftp> ls -la /var/log/app
   sftp> lcd ./downloads
   ```
   > Shows the remote folder contents and switches your local working folder to `./downloads`.
3. Download a remote file (`get`) or upload a local file (`put`), adding `-r` for folders:
   ```text
   sftp> get /var/log/app/error.log
   sftp> put ./release.tar.gz /tmp/
   sftp> get -r /var/www/assets ./assets
   ```
   > Transfers files over the encrypted SSH channel with progress percentages (`bye` or `exit` closes the session cleanly).
#### Variations
- Resume an interrupted large download or upload at the `sftp>` prompt: `reget large-backup.tar.gz` or `reput large-backup.tar.gz`
- Run an automated batch of SFTP commands from a text file without interactive prompts: `sftp -b transfers.sftp alex@203.0.113.10`
- Specify a custom private key on connect: `sftp -i ~/.ssh/id_ed25519_work alex@203.0.113.10`
#### Shell differences
- **Windows Command Prompt and PowerShell:** Modern Windows 10 and 11 include `sftp.exe` natively; inside `sftp>`, quote local Windows paths with spaces (`lcd "C:\Users\Alex\My Downloads"`), and in cmd use `"%USERPROFILE%\.ssh\id_ed25519_work"` for `-i`.
#### Gotchas
- `get` and `put` overwrite existing files with the same name without prompting; check `lls` (local) or `ls` (remote) before transferring if you do not want to clobber an existing file.

## How it works
`sftp` connects to the remote SSH server's built-in `sftp` subsystem over port 22 (encrypted like `ssh`), providing a stateful file-transfer session where you can list, rename, create directories (`mkdir`), and resume transfers without re-authenticating for every file.

## Common mistakes
- **Any platform:** Passing lowercase `-p 2222` to `sftp` instead of uppercase `-P 2222`; just like `scp`, `sftp` uses uppercase `-P` for the port number.
- **Any platform:** Typing `ls` or `cd` when you meant to check or change your *local* directory; prefix local commands with `l` (`lls`, `lcd`, `lpwd`, `lmkdir`).
- **Any platform:** Running `get -r remote_dir` into a local folder where `remote_dir` does not exist yet on some OpenSSH versions; create the local target folder first (`lmkdir remote_dir`) or specify the destination cleanly.

## See also
- [sftp](/command/sftp)
- [How do I securely upload or download files and folders between my computer and a remote machine?](/how/how-copy-files-over-ssh-with-scp)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)

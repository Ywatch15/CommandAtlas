---
slug: how-copy-files-over-ssh-with-scp
question: How do I securely upload or download files and folders between my computer and a remote machine?
alsoAsked:
- copy file to remote server with scp
- download folder from remote machine over ssh
- scp custom port uppercase -P and key -i
- scp recursive copy directory -r
- copy files over ssh from windows powershell or cmd
- scp remote path with spaces quoting
- difference between scp -p and -P
category: ssh
difficulty: beginner
platforms: [any]
commands: [scp]
relatedTasks: [how-transfer-files-interactively-with-sftp, how-connect-to-remote-computer-over-ssh, how-save-ssh-shortcuts-in-config-file]
status: draft
---

## Short answer
Run `scp <source> <destination>` using `user@host:/remote/path` for whichever side is remote, adding `-r` for folders and uppercase `-P <port>` for custom SSH ports.
- **Any shell:** `scp -r ./dist alex@203.0.113.10:/var/www/app/`

## Platforms

### Any shell
#### Steps
1. Upload a single local file to a remote machine:
   ```bash
   scp ./release.tar.gz alex@203.0.113.10:/tmp/
   ```
   > Encrypts and transfers `release.tar.gz` into `/tmp/release.tar.gz` on the remote host while printing a progress meter.
2. Upload an entire local directory recursively (`-r`) while preserving modification timestamps (`-p`):
   ```bash
   scp -rp ./dist alex@203.0.113.10:/var/www/app/
   ```
   > Copies `./dist` and all nested files into `/var/www/app/dist`.
3. Download a file or folder from the remote machine into your current local folder (`.`):
   ```bash
   scp alex@203.0.113.10:/var/log/app/error.log .
   ```
   > Saves `error.log` directly into your current working directory.
#### Variations
- Use a custom SSH port (uppercase `-P`) and a specific private key (`-i`): `scp -P 2222 -i ~/.ssh/id_ed25519_work ./app.env alex@203.0.113.10:/srv/app/`
- Limit bandwidth in Kbit/s so a large upload does not saturate your link (for example, `40000` Kbit/s = ~5 MB/s): `scp -l 40000 ./backup.sql.gz alex@203.0.113.10:/backups/`
- Reuse a short host alias from `~/.ssh/config`: `scp ./release.tar.gz prod-web:/tmp/`
#### Shell differences
- **Windows Command Prompt:** Use `"%USERPROFILE%\.ssh\id_ed25519_work"` instead of `~/.ssh/...`, and wrap paths with spaces in double quotes.
- **Windows PowerShell:** Standard `scp.exe` is built into Windows 10/11 and works identically; quote remote paths containing spaces as `'alex@203.0.113.10:"/srv/My Files/report.pdf"'`.
#### Gotchas
- `scp` silently overwrites an existing destination file with the same name without prompting—verify the remote target path first (`ssh alex@203.0.113.10 "ls -la /tmp/"`) if you do not want to clobber an existing file.

## How it works
Modern OpenSSH `scp` (OpenSSH 9.0+) tunnels file transfers over the SFTP subsystem inside an encrypted SSH connection (falling back to the legacy SCP protocol only if `-O` is explicitly passed for old appliances), honoring your SSH keys and `~/.ssh/config` automatically.

## Common mistakes
- **Any platform:** Passing lowercase `-p 2222` to `scp` instead of uppercase `-P 2222`; lowercase `-p` means "preserve timestamps" in `scp`, causing `2222` to be treated as a missing local filename.
- **Any platform:** Forgetting the colon (`:`) after the hostname (`scp file.txt alex@203.0.113.10/tmp/`), which silently copies `file.txt` to a local file named `alex@203.0.113.10/tmp/` instead of transferring over SSH.
- **Any platform:** Using `scp` for multi-gigabyte directories that change frequently or drop mid-transfer; for interactive browsing use `sftp`, and on Unix use `rsync` for resumable incremental folder syncs.

## See also
- [scp](/command/scp)
- [How do I browse remote directories and upload or download files interactively over SFTP?](/how/how-transfer-files-interactively-with-sftp)
- [How do I log in to a remote computer over SSH (including on a custom port)?](/how/how-connect-to-remote-computer-over-ssh)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)

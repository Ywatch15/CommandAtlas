---
slug: how-copy-files-over-ssh
question: How do I securely copy files or folders between my machine and a remote Linux server?
alsoAsked:
  - copy file to remote server over ssh scp
  - download folder from linux server to local machine
  - scp custom ssh port and pem key file
  - scp vs rsync for transferring files over ssh
  - transfer large file to EC2 or VPS over ssh
  - resume interrupted file transfer over ssh
  - copy directory recursively with scp -r
category: ssh
difficulty: intermediate
platforms: [ unix ]
commands: [ scp ]
relatedTasks: [ how-sync-folders-incrementally, how-generate-and-copy-ssh-key, how-copy-files-and-folders, how-create-ssh-port-forwarding-tunnel ]
status: draft
---

## Short answer
Use `scp <local-file> user@host:<remote-path>` for quick one-off copies (add `-r` for folders), or `rsync -avz --progress` for large or resumable transfers over SSH.

```bash
scp -r ./dist user@203.0.113.10:/var/www/app/
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Upload a single local file to a remote server:
   ```bash
   scp ./release.tar.gz user@203.0.113.10:/tmp/
   ```
   > Encrypts and copies `release.tar.gz` into `/tmp/release.tar.gz` on the remote host, displaying transfer progress and speed.

2. Upload an entire local folder recursively (preserving timestamps and permissions with `-p`):
   ```bash
   scp -rp ./dist user@203.0.113.10:/var/www/app/
   ```
   > Transfers `./dist` and all nested files into `/var/www/app/dist`.

3. Download a file from the remote server back to your current local directory (`.`):
   ```bash
   scp user@203.0.113.10:/var/log/app/error.log .
   ```
   > Copies `error.log` from the remote server into your current local folder.

4. For large transfers that might disconnect partway through, use `rsync` over SSH with resume support:
   ```bash
   rsync -avz --partial --progress ./backup.sql.gz user@203.0.113.10:/backups/
   ```
   > Compresses data in transit, displays progress, and keeps partially transferred files so re-running resumes instead of restarting from zero.

#### Variations
- Specify a custom SSH port and private key file with `scp` (note uppercase `-P` for port in `scp`, unlike lowercase `-p` in `ssh`): `scp -P 2222 -i ~/.ssh/deploy_key ./app.env user@203.0.113.10:/srv/app/`
- Specify a custom SSH port and key with `rsync`: `rsync -avz --progress -e "ssh -p 2222 -i ~/.ssh/deploy_key" ./dist/ user@203.0.113.10:/var/www/app/`
- Limit transfer bandwidth to 5 MB/s so uploads do not saturate a production server's link: `rsync -avz --bwlimit=5000 ./dump.sql user@203.0.113.10:/backups/`
- Quote remote paths containing spaces (double-quote outer, single-quote inner or escape): `scp 'user@203.0.113.10:"/srv/My Files/report.pdf"' .`

## How it works
Both `scp` (using the SFTP subsystem in OpenSSH 9+ or the legacy SCP protocol on older servers) and `rsync` tunnel all file data and authentication through SSH (port 22 by default), honoring your SSH keys and `~/.ssh/config` host aliases automatically.

## Common mistakes
- **Linux and macOS:** Passing lowercase `-p 2222` to `scp` instead of uppercase `-P 2222`; in `scp`, `-p` means "preserve timestamps" and causes `2222` to be treated as a missing local filename.
- **Linux and macOS:** Forgetting the colon (`:`) after the hostname (`scp file.txt user@server/tmp/`), which silently copies `file.txt` to a local file named `user@server/tmp/` instead of connecting over SSH; always include `host:/path`.
- **Linux and macOS:** Overwriting an existing remote file silently because `scp` does not prompt before replacing matching filenames—check the remote directory first (`ssh user@host "ls -la /target/path"`) or preview with `rsync -avzn` (dry run) before syncing folders.

## See also
- [scp](/command/scp)
- [How do I mirror a folder locally or over SSH while transferring only changed files and previewing deletions?](/how/how-sync-folders-incrementally)
- [How do I generate an SSH key pair and install it on a remote server for passwordless login?](/how/how-generate-and-copy-ssh-key)

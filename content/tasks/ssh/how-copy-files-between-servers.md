---
slug: how-copy-files-between-servers
question: "How do I copy files between two servers over SSH?"
alsoAsked:
  - "transfer folder to another vps"
  - "upload file to remote server"
  - "transfer directory from local machine to linux server"
  - "download file from ssh server"
  - "send folder over ssh"
  - "move files to another vps"
  - "secure copy remote file"
category: ssh
difficulty: beginner
platforms: [ unix ]
commands: [ scp, sftp, ssh ]
relatedTasks: [ how-make-a-script-executable ]
status: draft
---

## Short answer
Use `scp` with `-r` for directories over an encrypted SSH connection to copy files to or from a remote host.

```bash
scp -r ./build user@203.0.113.10:/var/www/app/
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify SSH login works first (`ssh user@host`) and note the destination path and permissions.
2. Upload a local file (`scp local.tar.gz user@host:/tmp/`) or add `-r` for directories (`scp -r ./dir user@host:/path/`).
3. Download from remote to local by putting the remote `host:path` argument first: `scp user@host:/var/log/app.log ./`.

#### Variations
Specify a custom SSH port (`-P`, uppercase) and private key (`-i`):

```bash
scp -i ~/.ssh/deploy_key -P 2222 backup.sql deploy@host:/backups/
```

Open an interactive remote file-transfer session when browsing first:

```bash
sftp deploy@host
```

## How it works
`scp` authenticates over SSH (keys or password, default TCP port 22) and streams file data through SFTP/SSH channels, preserving security without opening extra ports.

## Common mistakes
- **Linux and macOS:** Using lowercase `-p` (preserve timestamps) instead of uppercase `-P` (port number) — `ssh` uses `-p`, whereas `scp` uses `-P`.
- **Linux and macOS:** Forgetting the colon (`:`) after `user@host`, which silently copies to a local file literally named `user@host`.
- **Linux and macOS:** Omitting `-r` when copying a directory, causing `not a regular file` failures.

## See also
- Pre-create the parent remote directory via `ssh user@host "mkdir -p /target/dir"` before transferring nested trees.

---
slug: transfer-files-between-machines
title: Transfer Files Between Machines
category: ssh
difficulty: beginner
tags: [ssh, scp, sftp, tar, file-transfer]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: scp
    note: Copy individual files or small folders directly over SSH in a single command.
  - command: sftp
    note: Browse remote directories interactively and upload, download, or resume transfers.
  - command: ssh
    note: Verify remote disk space and destination paths before streaming large directories.
  - command: tar
    note: Stream a compressed directory archive directly over SSH without creating local temp archives.
relatedWorkflows: [set-up-passwordless-ssh, keep-an-ssh-tunnel-alive, archive-and-rotate-logs]
status: draft
---

## Overview
Moving files between a laptop and a remote server comes down to picking the right SSH transfer method for the job: quick one-off copies, interactive browsing, or streaming thousands of small files efficiently. This workflow covers all three patterns safely over encrypted SSH. Targets Linux and macOS shells (Steps 1–3 also work in Windows PowerShell and Command Prompt); requires SSH access to the remote host.

## Workflow Execution

### Step 1: Copy a single file or small folder with `scp`
```bash
scp -rp ./config alex@203.0.113.10:/tmp/config
```
Transfers `./config` recursively (`-r`) while preserving timestamps (`-p`) into `/tmp/config` on the remote host (use uppercase `-P 2222` if the server uses a custom SSH port). To download instead, swap source and destination (`scp alex@203.0.113.10:/var/log/app.log .`).

`scp` is the fastest option when you already know the exact source and destination paths. Note that `scp` overwrites existing files with the same name without asking, so verify destination paths first when replacing configs.

### Step 2: Browse and resume transfers interactively with `sftp`
```bash
sftp alex@203.0.113.10
```
Opens an encrypted interactive `sftp>` prompt where you can inspect remote folders (`ls`, `cd`), switch local folders (`lls`, `lcd`), download (`get`), upload (`put`), or resume an interrupted large transfer (`reget large.iso` / `reput large.iso`), then exit with `bye`.

Use `sftp` whenever you need to explore unfamiliar remote directories before downloading or want built-in resume support without extra tools.

### Step 3: Check remote free space and target path with `ssh`
```bash
ssh alex@203.0.113.10 'mkdir -p /srv/deploy/release && df -h /srv/deploy/release'
```
Creates the target directory on the remote host and checks available disk space before sending a large directory tree.

Checking space and creating the destination directory first avoids failing halfway through a multi-gigabyte transfer due to a full remote partition or missing parent folder.

### Step 4: Stream a compressed directory tree over SSH with `tar`
```bash
tar -czf - -C ./build . | ssh alex@203.0.113.10 'tar -xzf - -C /srv/deploy/release'
```
Packs and compresses `./build` directly to stdout (`-f -`), pipes the compressed byte stream through `ssh`, and extracts it straight into `/srv/deploy/release` on the remote machine without writing any temporary `.tar.gz` file on either disk.

When transferring thousands of small files (such as source trees or static site assets), `scp -r` pays per-file protocol overhead and runs slowly. Streaming `tar -czf -` over `ssh` compresses on the fly, preserves symlinks and permissions, and finishes dramatically faster.

## References
- [scp command reference](/command/scp)
- [sftp command reference](/command/sftp)
- [ssh command reference](/command/ssh)
- [tar command reference](/command/tar)

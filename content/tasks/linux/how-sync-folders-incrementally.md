---
slug: how-sync-folders-incrementally
question: How do I mirror a folder locally or over SSH while transferring only changed files and previewing deletions?
alsoAsked:
  - sync two directories incrementally in linux
  - rsync mirror folder and delete extra files safely
  - rsync dry run preview changes before syncing
  - transfer only modified files over ssh rsync
  - rsync trailing slash difference explained
  - exclude node_modules and .git in rsync
  - backup folder incrementally with rsync
category: ssh
difficulty: intermediate
platforms: [ unix ]
commands: [ scp ]
relatedTasks: [ how-copy-files-over-ssh, how-copy-files-and-folders, how-compress-and-extract-tar-gz ]
status: draft
---

## Short answer
Always run a dry run first with `rsync -avzn --delete <src>/ <dest>/` to preview every copy and deletion, then remove `-n` to execute the incremental sync.

```bash
rsync -avzn --delete ./src/ ./dest/
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview every file that would be copied, updated, or deleted without modifying the destination:
   ```bash
   rsync -avzn --delete --itemize-changes ./site/ ./backup/
   ```
   > Prints each planned action (for example, `>f+++++++++` for new files and `*deleting` for files that would be removed) without writing or deleting anything.

2. Run the actual local incremental mirror once the dry-run output looks right:
   ```bash
   rsync -av --delete --progress ./site/ ./backup/
   ```
   > Transfers only new or modified files in archive mode (`-a` preserves permissions, symlinks, and timestamps), removes files in `./backup/` that no longer exist in `./site/`, and prints per-file progress.

3. Sync incrementally over SSH to a remote server (adding `-z` for transit compression):
   ```bash
   rsync -avz --progress --exclude='.git' --exclude='node_modules' ./site/ user@203.0.113.10:/var/www/site/
   ```
   > Sends only delta changes over SSH while skipping `.git` and `node_modules`.

#### Variations
- Sync over a non-standard SSH port and specific private key: `rsync -avz --progress -e "ssh -p 2222 -i ~/.ssh/deploy_key" ./site/ user@203.0.113.10:/var/www/site/`
- Compare files by full checksum instead of size and timestamp (slower, useful when timestamps are unreliable): `rsync -avc ./site/ ./backup/`
- Copy files while keeping the `site` folder itself as a subfolder inside `./backup/site` (omit the trailing slash on source): `rsync -av ./site ./backup/`
- Show a single overall transfer progress line on GNU/Linux `rsync` 3.1+ (not supported by older stock macOS `rsync` 2.6.9—use `--progress` on macOS or install `rsync` via Homebrew): `rsync -av --info=progress2 ./site/ ./backup/`

## How it works
`rsync` compares file sizes and modification timestamps between source and destination and skips identical files automatically. Over SSH, its delta-transfer algorithm breaks changed files into blocks and transmits only the modified blocks rather than re-uploading entire files.

## Common mistakes
- **Linux and macOS:** Running `rsync --delete` without previewing first—**warning:** a typo in the source path, swapped source/destination arguments, or a missing trailing slash can permanently delete everything in the destination directory. Always run `rsync -avzn --delete` first and inspect every `*deleting` line before dropping `-n`.
- **Linux and macOS:** Mixing up trailing slashes on the source directory: `rsync -av ./src/ ./dest/` copies the *contents* of `src` directly into `dest`, whereas `rsync -av ./src ./dest/` creates `./dest/src`.
- **Linux and macOS:** Enabling `-z` (compression) for local disk-to-disk copies or already-compressed media (`.mp4`, `.zip`, `.jpg`), which wastes CPU without speeding up transfers; reserve `-z` for network transfers of text, code, or SQL dumps.

## See also
- [How do I securely copy files or folders between my machine and a remote Linux server?](/how/how-copy-files-over-ssh)
- [How do I copy a file or an entire folder with everything inside it?](/how/how-copy-files-and-folders)

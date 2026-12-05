---
slug: how-zip-and-unzip-files
question: How do I extract a .zip file into a specific folder or zip up a directory?
alsoAsked:
  - unzip file to specific directory linux
  - zip a folder recursively in linux terminal
  - preview contents of zip file without extracting
  - exclude node_modules when zipping folder
  - unzip command not found linux
  - extract zip without overwriting existing files
  - create zip archive from command line linux
category: unix
difficulty: beginner
platforms: [ unix ]
commands: [ tar, gzip ]
relatedTasks: [ how-compress-and-extract-tar-gz, how-copy-files-and-folders, how-download-file-from-url ]
status: draft
---

## Short answer
Preview a zip archive with `unzip -l <file.zip>`, extract it into a folder with `unzip <file.zip> -d <dest>`, and compress a directory recursively with `zip -r <archive.zip> <folder>`.

```bash
unzip release.zip -d ./release-files
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview the files inside a `.zip` archive before extracting:
   ```bash
   unzip -l release.zip
   ```
   > Lists every archived file's size, timestamp, and relative path without writing anything to disk.

2. Extract the archive into a dedicated destination directory (created automatically if missing):
   ```bash
   unzip release.zip -d ./release-files
   ```
   > Unpacks all files into `./release-files/` and prints each inflated path.

3. Compress a directory and all of its subdirectories into a new `.zip` file:
   ```bash
   zip -r project-backup.zip ./my-project
   ```
   > Recursively compresses `./my-project` into `project-backup.zip` and prints compression percentages per file.

#### Variations
- Extract only one specific file from a large `.zip` archive: `unzip release.zip "config/default.json" -d ./out`
- Extract without overwriting any existing files at the destination: `unzip -n release.zip -d ./release-files`
- Zip a directory while excluding `node_modules` and `.git` (patterns must be quoted): `zip -r project.zip my-project -x "my-project/node_modules/*" "my-project/.git/*"`
- Verify archive integrity without extracting anything: `unzip -t release.zip`

## How it works
Unlike `tar` (which bundles files first and compresses the whole stream), the ZIP format compresses each file independently and stores a central directory index at the end of the archive. This lets `unzip -l` list contents instantly and extract individual files without decompressing the entire archive.

## Common mistakes
- **Linux and macOS:** Running `unzip archive.zip` directly in a crowded folder without checking `unzip -l` first—if the zip lacks a top-level folder, it dumps loose files everywhere and may prompt to overwrite existing files; always pass `-d ./target-folder`.
- **Linux and macOS:** Running `zip archive.zip my-folder` without `-r`, which zips only an empty directory entry and skips every file inside it; always include `-r` when zipping directories.
- **Linux and macOS:** Forgetting to quote `-x` exclusion patterns (`zip -r out.zip dir -x "dir/*.log"`), letting the shell expand `*` before `zip` sees the pattern.
- **Linux and macOS:** Seeing `unzip: command not found` on minimal Linux servers or Docker containers; install `zip` and `unzip` via your package manager (`apt install zip unzip`), or extract `.zip` files with `python3 -m zipfile -e release.zip ./release-files` when Python is available.

## See also
- [How do I create a .tar.gz archive of a folder and extract one later?](/how/how-compress-and-extract-tar-gz)
- [How do I download a file or test an HTTP endpoint right from the terminal?](/how/how-download-file-from-url)

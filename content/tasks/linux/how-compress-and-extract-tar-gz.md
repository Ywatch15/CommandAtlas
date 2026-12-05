---
slug: how-compress-and-extract-tar-gz
question: How do I create a .tar.gz archive of a folder and extract one later?
alsoAsked:
  - compress folder to tar.gz in linux
  - extract tar.gz file to specific directory
  - tar -czvf vs tar -xzvf explained
  - preview contents of tar.gz before extracting
  - untar .tgz or .tar.xz file linux
  - exclude node_modules when creating tar archive
  - how to unzip a tar.gz file linux terminal
category: unix
difficulty: beginner
platforms: [ unix ]
commands: [ tar, mkdir ]
relatedTasks: [ how-zip-and-unzip-files, how-copy-files-and-folders, how-split-large-file-into-chunks ]
status: draft
---

## Short answer
Create a gzip-compressed tarball with `tar -czvf archive.tar.gz <folder>`, preview any archive's contents with `tar -tzvf`, and extract it cleanly into a target folder with `tar -xzvf archive.tar.gz -C <dest>`.

```bash
tar -czvf backup.tar.gz my-project/
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Compress a folder into a `.tar.gz` archive:
   ```bash
   tar -czvf backup.tar.gz my-project/
   ```
   > Bundles `my-project/` into `backup.tar.gz` using gzip compression (`-c` create, `-z` gzip, `-v` verbose, `-f` output filename) and prints each archived file path.

2. Preview the contents of a `.tar.gz` archive before extracting it (checks whether it contains a single top-level folder or loose files):
   ```bash
   tar -tzvf backup.tar.gz | head -n 30
   ```
   > Lists the file paths, permissions, and sizes inside `backup.tar.gz` without writing anything to disk.

3. Extract the archive into a dedicated destination directory:
   ```bash
   mkdir -p ./extracted && tar -xzvf backup.tar.gz -C ./extracted
   ```
   > Creates `./extracted` if missing and unpacks all archived files inside it cleanly.

#### Variations
- Extract `.tar.xz`, `.tar.bz2`, or `.tar.gz` automatically without memorizing the compression flag: `tar -xvf archive.tar.xz -C ./extracted`
- Exclude heavy folders like `node_modules` and `.git` while creating the archive: `tar --exclude='node_modules' --exclude='.git' -czvf backup.tar.gz my-project/`
- Strip the leading top-level folder when extracting directly into an existing directory: `tar -xzvf backup.tar.gz --strip-components=1 -C ./target-dir`
- Prevent macOS `tar` from embedding extra `._*` AppleDouble metadata files when creating archives for Linux servers: `COPYFILE_DISABLE=1 tar -czvf backup.tar.gz my-project/`

## How it works
`tar` (tape archive) combines multiple files, directories, symlinks, and Unix permissions into a single uncompressed stream, then pipes that stream through a compressor such as `gzip` (`-z`), `bzip2` (`-j`), or `xz` (`-J`). Modern `tar` auto-detects the compression algorithm during extraction (`tar -xvf`), so you only need to specify the compression flag when creating archives.

## Common mistakes
- **Linux and macOS:** Extracting an unknown archive directly into your current directory without inspecting it first—**warning:** a "tarbomb" with loose files at the archive root can scatter hundreds of files or overwrite existing files in your working directory. Always preview with `tar -tzvf archive.tar.gz` first and extract into a fresh folder using `-C ./extracted`.
- **Linux and macOS:** Putting `-f` in the wrong position (such as `tar -cfvz archive.tar.gz dir/`), which creates a file literally named `vz`; `-f` must always come immediately before the archive filename (`-czvf archive.tar.gz`).
- **Linux and macOS:** Creating the output archive inside the exact folder you are archiving (`tar -czvf folder/backup.tar.gz folder/`), which causes `file changed as we read it` warnings or recursive bloat; write the archive outside the source folder (`../backup.tar.gz`).

## See also
- [tar](/command/tar)
- [How do I extract a .zip file into a specific folder or zip up a directory?](/how/how-zip-and-unzip-files)
- [A log or SQL dump is too big to open or upload—how do I split it into smaller chunks and recombine it later?](/how/how-split-large-file-into-chunks)

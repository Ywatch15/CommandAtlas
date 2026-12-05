---
slug: how-find-duplicate-files-by-hash
question: How do I detect exact duplicate files across folders using SHA-256 checksums?
alsoAsked:
  - find duplicate files by sha256 checksum linux
  - detect identical files with different names in folder
  - find sort uniq duplicate hashes terminal
  - find duplicate files on macos shasum -a 256
  - check hard links vs duplicate copies of file
  - find duplicate files larger than 10MB fast
  - list duplicate file groups before deleting linux
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, find, sort, uniq ]
relatedTasks: [ how-verify-file-checksums, how-create-hard-link-vs-symlink, how-find-large-folders-and-files ]
status: draft
---

## Short answer
Compute SHA-256 hashes for non-empty regular files with `find <dir> -type f -size +0c -exec find {} +`, sort by hash, and group identical hashes using `uniq -w 64 --all-repeated=separate` on GNU/Linux.

```bash
find ./photos -type f -size +0c -exec find {} + | sort | uniq -w 64 --all-repeated=separate
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Group exact byte-for-byte duplicate files on GNU/Linux without deleting anything:
   ```bash
   find ./photos -type f -size +0c -exec find {} + | sort | uniq -w 64 --all-repeated=separate
   ```
   > Skips 0-byte files (`-size +0c`), calculates each file's 64-character SHA-256 hash, sorts by hash, and prints each set of identical files separated by a blank line.

2. Run the equivalent SHA-256 duplicate grouping on macOS/BSD (where `shasum -a 256` is standard and BSD `uniq` lacks `-w` and `--all-repeated`):
   ```bash
   find ./photos -type f -size +0c -exec shasum -a 256 {} + | awk '{h=$1; line=$0; if (h in first) { if (first[h] != "") { print first[h]; first[h]="" } print line } else { first[h]=line }}'
   ```
   > Prints every file sharing an identical SHA-256 digest on macOS or Linux.

3. Check whether matching files are hard links pointing to the same inode rather than separate copies:
   ```bash
   ls -li ./photos/img1.jpg ./photos/img1_copy.jpg
   ```
   > Shows the inode number in column 1; identical inodes share one underlying file on disk.

#### Variations
- Scan only files larger than 10 MiB to save time on large directories: `find ./backups -type f -size +10M -exec find {} + | sort | uniq -w 64 --all-repeated=separate`
- Compare files across two directories at once: `find ./dir-a ./dir-b -type f -size +0c -exec find {} + | sort | uniq -w 64 --all-repeated=separate`
- Write the duplicate report to a text file for review: `find ./photos -type f -size +0c -exec find {} + | sort | uniq -w 64 --all-repeated=separate > dupes.txt`

## How it works
SHA-256 produces a 64-hex-character digest determined strictly by a file's byte contents, so renamed or moved copies produce the exact same hash. Sorting places identical hashes adjacent, and `uniq -w 64 --all-repeated=separate` compares only the 64-character prefix and outputs groups that occur two or more times.

## Common mistakes
- **Linux and macOS:** Piping duplicate hash output straight into `rm` automatically—**warning:** automated removal can delete your primary working copy while keeping a copy in a temp or cache directory, or misparse filenames with backslashes/newlines. Review `dupes.txt` manually or use a dedicated interactive tool first.
- **Linux and macOS:** Hashing massive folders without `-size +0c` or a minimum size filter when only large files matter.
- **Linux and macOS:** Deleting a "duplicate" that is actually a hard link on the same filesystem expecting disk space to drop; a hard link only frees blocks when the *last* link to that inode is removed.

## See also
- [find](/command/find)
- [find](/command/find)
- [sort](/command/sort)
- [uniq](/command/uniq)
- [How do I generate and verify SHA-256 checksums for downloaded ISOs, archives, or releases?](/how/how-verify-file-checksums)
- [How do I create a hard link or symbolic link and tell when two paths share the same underlying file?](/how/how-create-hard-link-vs-symlink)

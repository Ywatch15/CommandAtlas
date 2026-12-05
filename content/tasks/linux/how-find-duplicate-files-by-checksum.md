---
slug: how-find-duplicate-files-by-checksum
question: How do I find exact duplicate files across folders by comparing file checksums instead of filenames?
alsoAsked:
  - find duplicate files by sha256 hash linux
  - locate identical files with different names in directory
  - sha256sum find sort uniq duplicate files
  - compare file checksums across folders terminal
  - find duplicate photos or backups in linux
  - shasum -a 256 find duplicates on macos
  - check for duplicate files before deleting safely
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ find, sort, uniq ]
relatedTasks: [ how-compare-two-files, how-find-biggest-folders-eating-disk, how-delete-files-and-folders-safely, how-run-command-on-many-found-files ]
status: draft
---

## Short answer
Hash every regular file with `find <dir> -type f -exec sha256sum {} +`, sort by hash, and group identical hashes using `uniq -w 64 --all-repeated=separate` on Linux to inspect every duplicate set before removing anything.

```bash
find ./media -type f -exec sha256sum {} + | sort | uniq -w 64 --all-repeated=separate
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find and group all exact byte-for-byte duplicate files in a directory tree on GNU/Linux without deleting anything:
   ```bash
   find ./media -type f -size +0c -exec sha256sum {} + | sort | uniq -w 64 --all-repeated=separate
   ```
   > Skips 0-byte empty files (`-size +0c`), computes each file's 64-character SHA-256 hash, sorts identical hashes adjacent to one another, and prints each duplicate group separated by a blank line.

2. If you are on macOS/BSD (where `sha256sum` may be absent and BSD `uniq` lacks `-w` and `--all-repeated`), use `shasum -a 256` with `awk`:
   ```bash
   find ./media -type f -size +0c -exec shasum -a 256 {} + | awk '{h=$1; line=$0; if (h in first) { if (first[h] != "") { print first[h]; first[h]="" } print line } else { first[h]=line }}'
   ```
   > Prints every file sharing an identical SHA-256 digest cleanly on both macOS and Linux.

3. Check whether two "duplicate" paths are actually hard links sharing the same inode (deleting one hard link does not free disk space):
   ```bash
   ls -li "./media/file1.jpg" "./media/copy.jpg"
   ```
   > Prints the inode number in column 1; identical inode numbers mean both paths already point to a single physical copy on disk.

#### Variations
- Restrict duplicate scanning to large files only (for example, over 10 MB) so hashing finishes quickly on huge folders: `find ./backups -type f -size +10M -exec sha256sum {} + | sort | uniq -w 64 --all-repeated=separate`
- Compare files across two specific folders (for example, `./incoming` vs `./archive`): `find ./incoming ./archive -type f -size +0c -exec sha256sum {} + | sort | uniq -w 64 --all-repeated=separate`
- Save the duplicate report to a text file for careful review before removing anything: `find ./media -type f -size +0c -exec sha256sum {} + | sort | uniq -w 64 --all-repeated=separate > duplicates.txt`

## How it works
SHA-256 maps a file's exact byte contents to a fixed 64-character hexadecimal digest regardless of filename, folder path, or timestamp. Sorting puts matching digests next to each other, and `uniq -w 64 --all-repeated=separate` compares only the first 64 characters (the hash) and prints every file belonging to a duplicate group.

## Common mistakes
- **Linux and macOS:** Hashing every file in a massive multi-terabyte directory without pre-filtering by `-size +0c` or `-size +1M`, which wastes hours hashing empty files and tiny metadata files.
- **Linux and macOS:** Piping duplicate-finder output straight into `rm` automatically—**warning:** automatic deletion can erase the copy inside your canonical project folder while keeping a copy inside `/tmp` or a cache folder, or break filenames containing newlines. Always inspect `duplicates.txt` manually (or use a dedicated deduplicator with interactive preview like `fdupes` or `rdfind --dryrun true`) before deleting any file.
- **Linux and macOS:** Forgetting that `sha256sum` prefixes filenames containing newlines or backslashes with a leading `\` (making the hash start at column 2); avoid piping raw `sha256sum` output into blind automated deletion scripts.

## See also
- [find](/command/find)
- [sort](/command/sort)
- [uniq](/command/uniq)
- [How do I see the exact line-by-line differences between two config or text files?](/how/how-compare-two-files)
- [My disk is full and I do not know why—how do I find which folders and files are taking up the most space?](/how/how-find-biggest-folders-eating-disk)

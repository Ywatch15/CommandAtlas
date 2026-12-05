---
slug: how-split-large-file-into-chunks
question: A log or SQL dump is too big to open or upload—how do I split it into smaller chunks and recombine it later?
alsoAsked:
  - split huge file into 100MB parts linux
  - break large sql dump or csv into smaller files
  - rejoin split files back together with cat
  - split big log file by line count linux
  - split command numeric suffixes vs letters
  - verify recombined file checksum after split
  - chop huge tar archive into uploadable chunks
category: text-processing
difficulty: intermediate
platforms: [ unix ]
commands: [ split, cat ]
relatedTasks: [ how-compress-and-extract-tar-gz, how-view-first-or-last-lines, how-count-lines-words-files, how-find-duplicate-files-by-checksum ]
status: draft
---

## Short answer
Split a binary or archive into fixed-size pieces with `split -b 100M <file> chunk_` (or by line count with `split -l 100000` for text/logs), and recombine all pieces in exact order with `cat chunk_* > restored-file`.

```bash
split -b 100M -a 3 backup.sql.gz backup.part_
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Record the original file's checksum first so you can verify integrity after recombining:
   ```bash
   sha256sum backup.sql.gz > backup.sha256
   ```
   > Saves the SHA-256 hash of `backup.sql.gz` (on macOS, run `shasum -a 256 backup.sql.gz > backup.sha256`).

2. Split the file into 100 MiB binary chunks with 3-character suffixes (portable on GNU/Linux and modern macOS; on older BSD/macOS use lowercase `-b 100m`):
   ```bash
   split -b 100m -a 3 backup.sql.gz backup.part_
   ```
   > Creates sequentially ordered files (`backup.part_aaa`, `backup.part_aab`, `backup.part_aac`, ...) without modifying or deleting the original file.

3. For plain-text logs or CSV files where you do not want lines cut in half, split by line count instead of raw bytes:
   ```bash
   split -l 100000 -a 3 app.log app.log.part_
   ```
   > Cuts `app.log` cleanly on newline boundaries every 100,000 lines.

4. Recombine all chunks back into a single file and verify the checksum matches:
   ```bash
   cat backup.part_* > restored.sql.gz && sha256sum restored.sql.gz && cat backup.sha256
   ```
   > Concatenates every chunk in alphabetical order into `restored.sql.gz` and prints both hashes side by side to confirm a byte-for-byte match.

#### Variations
- Use numeric suffixes and a file extension on GNU/Linux (`backup_000.sql`, `backup_001.sql`): `split -b 100M -d -a 3 --additional-suffix=.sql dump.sql backup_` (note `--additional-suffix` is GNU `split` only)
- Split into a specific number of equal parts (for example, 5 chunks) on GNU/Linux: `split -n 5 -a 3 huge.bin part_`
- Split text files by approximate byte size *without* breaking lines mid-sentence (GNU/Linux `split` only): `split -C 50M -a 3 app.log app.part_`
- Preserve a CSV header row inside every split chunk using `awk`: `head -n 1 data.csv > header.tmp && tail -n +2 data.csv | split -l 50000 -a 3 - chunk_ && for f in chunk_*; do cat header.tmp "$f" > "${f}.csv"; done`

## How it works
`split` reads the source file sequentially and writes fixed-byte (`-b`) or fixed-line (`-l`) slices into newly generated files named `<prefix><suffix>`. Because the suffixes are fixed-width lexicographical strings (`aaa`, `aab`, ... or `000`, `001`, ...), shell globbing (`backup.part_*`) expands them in exact original order for `cat` to stitch back together.

## Common mistakes
- **Linux and macOS:** Splitting a CSV or SQL file with `-b` instead of `-l` (or GNU `-C`) and then trying to open or import individual chunks; `-b` slices blindly at exact byte offsets right through the middle of lines. Use `-l` for independently readable text chunks, and `-b` only for files you will recombine with `cat` before reading.
- **Linux and macOS:** Leaving the default 2-character suffix (`-a 2`) on a huge file that needs more than 676 chunks (`aa`–`zz`) or 100 numeric chunks (`00`–`99`), which causes `split` to fail with `output file suffixes exhausted` or breaks sorting order; always pass `-a 3` or `-a 4`.
- **Linux and macOS:** Writing the recombined file with a name that matches your glob (`cat part_* > part_all.bin`), which can cause `cat` to read its own output file in an infinite loop until the disk fills up; always write the output to a different filename or directory.

## See also
- [split](/command/split)
- [cat](/command/cat)
- [How do I create a .tar.gz archive of a folder and extract one later?](/how/how-compress-and-extract-tar-gz)
- [How do I print just the first 20 or last 50 lines of a huge file?](/how/how-view-first-or-last-lines)
- [How do I find exact duplicate files across folders by comparing file checksums instead of filenames?](/how/how-find-duplicate-files-by-checksum)

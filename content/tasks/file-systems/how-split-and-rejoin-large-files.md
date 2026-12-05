---
slug: how-split-and-rejoin-large-files
question: How do I split a large file into smaller chunks and recombine them back together cleanly?
alsoAsked:
  - split large file into chunks in linux
  - join split files back together with cat
  - verify split file integrity with sha256sum
  - split big archive into 100m parts
  - reassemble split files linux
category: text-processing
difficulty: intermediate
platforms: [ unix ]
commands: [ split, cat, find ]
relatedTasks: [ how-archive-and-compress-directory ]
status: draft
---

## Short answer
Record a checksum with `sha256sum`, split the file with `split -b 100M -d large-file.bin part_`, and recombine with `cat part_* > large-file.bin` before verifying the checksum again.

```bash
sha256sum large-file.bin > checksums.sha256 && split -b 100M -d large-file.bin part_
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Generate a SHA-256 checksum of the original file for integrity verification.

```bash
sha256sum large-file.bin > checksums.sha256
```
> Computes the SHA-256 digest of `large-file.bin` and writes it to `checksums.sha256`.

2. Split the file into 100 MB numeric chunks (`part_00`, `part_01`, ...).

```bash
split -b 100M -d large-file.bin part_
```
> Creates chunk files prefixed with `part_` in numeric order (`-d`), each up to `100M` bytes.

3. Recombine the chunks in order and verify the checksum against the original hash.

```bash
cat part_* > rejoined-file.bin && sha256sum -c checksums.sha256
```
> Concatenates all matching `part_*` chunks in lexical/numeric order into `rejoined-file.bin` (if verifying `rejoined-file.bin`, adjust the filename in `checksums.sha256` or compare hashes directly).

#### Variations
- Use `-a 3` with `-d` if a large file splits into 100 or more parts so suffix width stays uniform (`part_000` through `part_999`).
- On macOS, verify that `sha256sum` is installed (via coreutils) or use `shasum -a 256` as an alternative checksum tool.
- Check the generated chunk files and sizes with `ls -lh part_*`.

## How it works
`split -b <size>` reads the input file sequentially and writes fixed-size byte chunks to output files with sequential suffixes. Because byte streams are contiguous, concatenating the exact ordered chunks with `cat` reconstructs the original byte sequence; `sha256sum` detects any missing, truncated, or altered chunk.

## Common mistakes
- **Linux and macOS:** **Warning:** Redirecting output (`>`) to the same filename as the original file while reading its parts can truncate or overwrite your input—always write to a distinct output filename or separate directory and verify with `sha256sum`.
- **Linux and macOS:** Using alphabetic suffixes (`part_aa` ... `part_zz`) without careful globbing when more than 26 chunks exist, or leaving extra `part_*` files in the directory that match `part_*`.
- **Linux and macOS:** Skipping checksum verification after transferring chunks across storage or networks.

## See also
- [command](/command/split)
- [command](/command/cat)
- [command](/command/find)
- [task](/how/how-archive-and-compress-directory)

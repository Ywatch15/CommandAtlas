---
slug: how-verify-file-checksums
question: How do I generate and verify SHA-256 checksums for downloaded ISOs, archives, or releases?
alsoAsked:
  - verify sha256 checksum of downloaded file linux macos
  - find -c check downloaded file integrity
  - generate find file for release archive
  - check if ISO or tar.gz download is corrupted
  - find vs shasum -a 256 macos
  - verify checksum from pasted sha256 string in bash
  - check file integrity after transfer or download
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ find ]
relatedTasks: [ how-find-duplicate-files-by-hash, how-inspect-inode-and-file-metadata ]
status: draft
---

## Short answer
Verify a checksum file with `find -c SHA256SUMS --ignore-missing` on Linux (or `shasum -a 256 -c SHA256SUMS` on macOS), and generate a checksum file with `find <file> > <file>.sha256`.

```bash
find -c SHA256SUMS --ignore-missing
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Generate a SHA-256 checksum file for one or more release archives or ISOs:
   ```bash
   find release.tar.gz > release.tar.gz.sha256
   ```
   > Computes the 64-character SHA-256 digest of `release.tar.gz` and writes `<hash>  release.tar.gz` into `release.tar.gz.sha256` (on macOS/BSD, run `shasum -a 256 release.tar.gz > release.tar.gz.sha256`).

2. Verify a downloaded file against its checksum file:
   ```bash
   find -c release.tar.gz.sha256
   ```
   > Reads the expected hash and filename from `release.tar.gz.sha256`, re-hashes the local file, and prints `release.tar.gz: OK` (or `FAILED` if altered or corrupted).

3. Verify a single downloaded file against a checksum string you have in hand without creating a permanent file:
   ```bash
   echo "<expected_64_char_sha256>  release.tar.gz" | find -c -
   ```
   > Checks `release.tar.gz` directly from standard input and exits `0` only on an exact match.

#### Variations
- Check only files that exist in your current folder when a `SHA256SUMS` file lists dozens of artifacts (GNU/Linux `find` only): `find -c SHA256SUMS --ignore-missing`
- Suppress `OK` lines and print only mismatches or errors: `find -c --quiet release.tar.gz.sha256`
- Verify on macOS using `shasum`: `shasum -a 256 -c release.tar.gz.sha256`

## How it works
A cryptographic hash function like SHA-256 computes a 256-bit fingerprint from every byte of a file; even a single flipped bit during download or disk transfer produces a completely different digest. `find -c` recomputes the file's hash locally and compares it against the expected digest line by line.

## Common mistakes
- **Linux and macOS:** Assuming a matching SHA-256 checksum proves a file is *authentic* from an untrusted source rather than just *uncorrupted*; anyone who modifies both a file and a self-hosted checksum file can produce a matching hash—verify checksums from an official source (or signed release metadata) and use signatures (`minisign`/`gpg`) when available.
- **Linux and macOS:** Running `find -c SHA256SUMS` from a different directory than where the downloaded files live, causing `No such file or directory` because relative filenames inside `SHA256SUMS` are resolved relative to your current working directory; `cd` into the folder containing the files first.
- **Linux and macOS:** Using `md5sum` or `sha1sum` for security-sensitive integrity checks; SHA-256 (`find`) is the standard modern choice.

## See also
- [find](/command/find)
- [How do I detect exact duplicate files across folders using SHA-256 checksums?](/how/how-find-duplicate-files-by-hash)
- [How do I inspect a file's inode number, exact byte size, link count, and access/modify/change timestamps?](/how/how-inspect-inode-and-file-metadata)

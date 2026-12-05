---
slug: how-check-what-file-type-or-metadata
question: A file has no extension or looks corrupted—how do I check its real file type, size, and exact timestamps?
alsoAsked:
  - check real file type without extension linux
  - inspect file magic bytes and MIME type terminal
  - stat command check exact byte size and timestamps
  - check if file is binary or UTF-8 text linux
  - why does stat -c fail on macos
  - see inode permissions and birth time of file linux
  - verify if downloaded archive is corrupted html page
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ ls ]
relatedTasks: [ how-fix-windows-crlf-line-endings, how-view-file-contents, how-find-files-modified-recently, how-list-files-including-hidden ]
status: draft
---

## Short answer
Run `file <path>` to detect the file's real format from its contents (ignoring its filename extension), and `stat <path>` to inspect exact byte size, octal permissions, inode, and timestamps.

```bash
file download.bin && stat download.bin
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Detect the real file format, text encoding, and line-ending style from file contents:
   ```bash
   file unknown-file
   ```
   > Prints a human-readable identification such as `gzip compressed data`, `PDF document, version 1.7`, `ELF 64-bit LSB executable`, or `HTML document, Unicode text, UTF-8 text`.

2. Print the standardized MIME type and character encoding (note `-i` on Linux vs `-I` on macOS):
   ```bash
   file -i unknown-file
   ```
   > Outputs `unknown-file: text/plain; charset=utf-8` on GNU/Linux (on macOS/BSD, run `file -I unknown-file` instead).

3. Inspect full filesystem metadata including exact bytes, permissions, owner, inode, and Access/Modify/Change timestamps:
   ```bash
   stat unknown-file
   ```
   > Displays exact size in bytes, block allocation, octal mode (`0644`), UID/GID, and nanosecond-precision timestamps on Linux (on macOS, run `stat -x unknown-file` for readable multi-line output).

#### Variations
- Follow symbolic links to inspect the target file's type rather than printing `symbolic link to ...`: `file -L /usr/bin/python3`
- Print only octal permissions, exact byte size, and filename cleanly for scripts on GNU/Linux: `stat -c '%a %s %n' app.tar.gz`
- Print the exact same fields on macOS/BSD (BSD `stat` uses `-f` instead of GNU `-c`): `stat -f '%Lp %z %N' app.tar.gz`
- Peek inside compressed archives to identify the file type wrapped inside them: `file -z archive.tar.gz`

## How it works
`file` ignores filename extensions and runs three tests: filesystem checks (symlink, socket, empty), magic-byte signature matching against a database of binary headers, and character-encoding inspection for text files. `stat` invokes the kernel's `stat(2)`/`statx(2)` syscall directly to display every metadata field stored in the file's inode.

## Common mistakes
- **Linux and macOS:** Running `file -i` on macOS expecting MIME types and getting invalid output, or running `stat -c` on macOS and getting `illegal option`; GNU/Linux uses `file -i` and `stat -c`, whereas macOS/BSD uses `file -I` and `stat -f` (or `stat -x`).
- **Linux and macOS:** Assuming a `.tar.gz` or `.zip` file that failed to extract is corrupted at the disk level without running `file`; often `curl` saved an HTML login or 404 page under a `.tar.gz` name, which `file` exposes immediately as `HTML document`.
- **Linux and macOS:** Running `file` on a symlink without `-L` and seeing only `symbolic link to ...`; add `-L` whenever you want to inspect the underlying file itself.

## See also
- [My shell script fails with \r: command not found after editing on Windows—how do I detect and strip CRLF line endings?](/how/how-fix-windows-crlf-line-endings)
- [How do I read a short text file or scroll through a large file without flooding my terminal?](/how/how-view-file-contents)

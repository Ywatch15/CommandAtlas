---
slug: how-run-command-on-many-found-files
question: How do I safely pass filenames (even ones with spaces) from find into another command like grep or chmod?
alsoAsked:
  - pipe find results into xargs safely with spaces
  - find -print0 and xargs -0 explained
  - xargs filename with spaces broken fix
  - find -exec {} + vs xargs linux
  - run command in parallel on found files xargs -P
  - insert filename in middle of xargs command with -I
  - preview xargs command before executing on files
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, xargs, grep, chmod ]
relatedTasks: [ how-find-files-by-name, how-set-permissions-files-vs-folders, how-find-and-replace-text-in-files, how-find-and-delete-old-logs-safely ]
status: draft
---

## Short answer
Pair `find ... -print0` with `xargs -0` so filenames are separated by NUL bytes instead of spaces or newlines—or use `find ... -exec <cmd> {} +` directly.

```bash
find ./src -type f -name "*.js" -print0 | xargs -0 grep -Hn "TODO"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview the exact commands `xargs` would build before running any modifying action:
   ```bash
   find ./scripts -type f -name "*.sh" -print0 | xargs -0 echo chmod u+x
   ```
   > Prints the exact `chmod u+x ...` command line with all matched paths without changing any file permissions yet.

2. Run a read-only command (`grep`) across all matched files safely, including paths containing spaces or quotes:
   ```bash
   find ./src -type f -name "*.js" -print0 | xargs -0 -r grep -Hn "TODO"
   ```
   > Batches matched filenames into `grep -Hn`, preserves spaces intact, and skips running `grep` altogether if `find` returns zero files (`-r`).

3. Or skip `xargs` completely using POSIX `find -exec ... {} +` (ideal when you do not need parallel execution):
   ```bash
   find ./scripts -type f -name "*.sh" -exec chmod u+x {} +
   ```
   > Automatically passes matched paths in safe batches to `chmod u+x` with no piping or quoting hazards.

#### Variations
- Place each filename in the middle of a command (for example, copying found files into a backup folder) using `-I {}`: `find ./docs -type f -name "*.pdf" -print0 | xargs -0 -I {} cp -iv {} ./backup/`
- Run CPU-bound work across 4 files in parallel (`-n 1` passes one file per worker, `-P 4` runs 4 processes at once): `find ./logs -type f -name "*.log" -print0 | xargs -0 -n 1 -P 4 gzip`
- Ask for interactive confirmation before executing each command batch: `find ./tmp -type f -name "*.bak" -print0 | xargs -0 -p rm`
- Note GNU vs BSD/macOS empty-input behavior: `-r` (`--no-run-if-empty`) prevents running the target command when `find` finds zero matches on GNU/Linux and modern macOS; on very old BSD systems without `-r`, `find ... -exec <cmd> {} +` naturally avoids running on zero matches.

## How it works
By default, `xargs` splits input on spaces, tabs, newlines, quotes, and backslashes—so a file named `my report.txt` gets split into two bogus arguments (`my` and `report.txt`). Because NUL (`\0`) is the only byte guaranteed never to appear in a Unix filename, `-print0` paired with `xargs -0` passes every path verbatim in large kernel-safe batches without hitting `Argument list too long`.

## Common mistakes
- **Linux and macOS:** Piping plain `find . -name "*.tmp" | xargs rm` without `-print0` and `-0`—**warning:** a filename like `important file.tmp` splits into `important` and `file.tmp`, which can silently delete an unrelated file named `important`! Always use `-print0 | xargs -0` (or `find ... -exec ... {} +`) and preview with `echo` first.
- **Linux and macOS:** Running `find ... -print0 | xargs -0 grep "pattern"` on GNU/Linux without `-r` when zero files match; `grep` runs with no file arguments and appears to hang forever waiting on standard input. Always add `-r` (or pass `/dev/null` alongside `grep -H`).
- **Linux and macOS:** Using `-exec cmd {} \;` instead of `-exec cmd {} +` on thousands of files, which spawns a brand-new process for every single file and runs much slower than batched `{}+` or `xargs -0`.

## See also
- [find](/command/find)
- [xargs](/command/xargs)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)
- [How do I search and replace a string across one or many files safely after previewing the changes?](/how/how-find-and-replace-text-in-files)

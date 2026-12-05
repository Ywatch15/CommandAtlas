---
slug: how-run-action-safely-on-found-files
question: How do I pass filenames with spaces or special characters from `find` into commands safely?
alsoAsked:
  - find -print0 and xargs -0 explained
  - pass filenames with spaces from find to command
  - xargs breaks on spaces or quotes in filenames fix
  - find -exec {} + vs xargs -0 linux macos
  - preview xargs command before running on files
  - xargs -r no-run-if-empty when find returns nothing
  - safely run chmod or grep on found files
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, xargs ]
relatedTasks: [ how-find-files-by-size-and-type, how-find-files-by-age-mtime-ctime ]
status: draft
---

## Short answer
Pair `find ... -print0` with `xargs -0` (or run `find ... -exec <cmd> {} +` directly) so filenames with spaces, quotes, or newlines are passed intact without word-splitting.

```bash
find ./files -type f -name "*.txt" -print0 | xargs -0 -r echo ls -lh
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview the exact arguments that will be passed before running any state-changing command:
   ```bash
   find ./scripts -type f -name "*.sh" -print0 | xargs -0 -r echo chmod u+x
   ```
   > Prints the command and every matched path without modifying permissions yet.

2. Run the command safely across all matched files, skipping execution when `find` finds zero matches (`-r`):
   ```bash
   find ./scripts -type f -name "*.sh" -print0 | xargs -0 -r chmod u+x
   ```
   > Applies `chmod u+x` in batched invocations even when filenames contain spaces or punctuation.

3. Or run `find -exec ... {} +` directly without a pipe:
   ```bash
   find ./scripts -type f -name "*.sh" -exec chmod u+x {} +
   ```
   > Passes matched files in safe batches to `chmod u+x` and naturally does nothing if zero files match.

#### Variations
- Insert each filename into a specific argument slot using `-I {}` (for example, copying matching files to a backup directory): `find ./docs -type f -name "*.pdf" -print0 | xargs -0 -I {} cp -iv {} ./backup/`
- Run a command across up to 4 parallel workers (`-P 4`, `-n 1` per job): `find ./logs -type f -name "*.log" -print0 | xargs -0 -n 1 -P 4 gzip`
- Prompt interactively before each command batch is executed: `find ./temp -type f -name "*.tmp" -print0 | xargs -0 -p rm`

## How it works
Standard `xargs` without `-0` treats whitespace (`space`, `tab`, `newline`) and quote characters (`'`, `"`, `\`) as delimiters, breaking a file named `quarterly report.pdf` into two separate arguments. Because NUL (`\0`) cannot appear inside a POSIX filename, `-print0` writes NUL-delimited paths and `xargs -0` reads NUL-delimited paths verbatim.

## Common mistakes
- **Linux and macOS:** Piping plain `find . -name "*.bak" | xargs rm` without `-print0` and `-0`—**warning:** spaces in filenames can split a path into separate arguments and delete an unintended file, while quotes or backslashes can cause `xargs` syntax errors. Always use `-print0 | xargs -0` (or `-exec ... {} +`) and preview first.
- **Linux and macOS:** Running `find ... -print0 | xargs -0 grep "foo"` on GNU/Linux without `-r` when zero files match; `grep` receives no filenames and waits reading from `stdin`. Include `-r` (on GNU/Linux and modern macOS) or use `-exec grep -H "foo" {} +`.
- **Linux and macOS:** Using `-exec cmd {} \;` instead of `-exec cmd {} +` on large file sets, which forks a new process for every single file instead of batching arguments.

## See also
- [find](/command/find)
- [xargs](/command/xargs)
- [How do I set directory traversal (`755`) and file permissions (`644`) recursively across a project tree?](/how/)
- [How do I find files larger than a specific size (such as `+500M`) on a single filesystem?](/how/how-find-files-by-size-and-type)

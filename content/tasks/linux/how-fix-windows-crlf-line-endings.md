---
slug: how-fix-windows-crlf-line-endings
question: 'My shell script fails with \r: command not found after editing on Windows—how do I detect and strip CRLF line endings?'
alsoAsked:
  - fix bash script \r command not found error
  - bad interpreter /bin/bash^M no such file or directory fix
  - convert windows CRLF to unix LF line endings linux
  - detect CRLF line endings with file command
  - remove ^M carriage return characters with sed or tr
  - strip CRLF without dos2unix installed linux macos
  - fix line endings across multiple shell scripts safely
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ ls, sed, tr ]
relatedTasks: [ how-fix-permission-denied-script, how-check-what-file-type-or-metadata, how-find-and-replace-text-in-files ]
status: draft
---

## Short answer
Confirm CRLF endings with `file <script.sh>`, then strip trailing carriage returns cleanly in place (with a backup) on both Linux and macOS using `sed -i.bak $'s/\r$//' <script.sh>`.

```bash
file deploy.sh && sed -i.bak $'s/\r$//' deploy.sh
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Detect whether the script contains Windows CRLF (`\r\n`) line endings:
   ```bash
   file deploy.sh
   ```
   > Prints `Bourne-Again shell script, ASCII text executable, with CRLF line terminators` when Windows line endings are present.

2. Strip trailing `\r` (`^M`) characters in place while saving a `.bak` backup copy (uses Bash/Zsh `$'...'` ANSI-C quoting so it works identically on both GNU/Linux and macOS/BSD):
   ```bash
   sed -i.bak $'s/\r$//' deploy.sh
   ```
   > Removes the carriage return at the end of every line in `deploy.sh` and saves the original file as `deploy.sh.bak`.

3. Verify the file now uses Unix LF line endings and remove the backup once confirmed:
   ```bash
   file deploy.sh && rm deploy.sh.bak
   ```
   > Prints `Bourne-Again shell script, ASCII text executable` with no `CRLF` notice.

#### Variations
- Strip all `\r` bytes cleanly using `tr` without `sed` (write to a temporary file first, then replace): `tr -d '\r' < deploy.sh > deploy.sh.tmp && chmod --reference=deploy.sh deploy.sh.tmp && mv deploy.sh.tmp deploy.sh` (on macOS without `--reference`, preserve permissions with `cp -p deploy.sh deploy.sh.tmp && tr -d '\r' < deploy.sh > deploy.sh.tmp && mv deploy.sh.tmp deploy.sh`)
- Use `dos2unix` if installed (preserves permissions and skips binary files automatically): `dos2unix deploy.sh`
- Find every `.sh` file in a repository that currently has CRLF endings before fixing them: `find ./scripts -type f -name "*.sh" -exec file {} + | grep CRLF`
- Visualize hidden `\r` (`^M`) characters directly in a file: `cat -v deploy.sh | head -n 20`

## How it works
Windows text editors terminate lines with two bytes—carriage return (`\r`, ASCII 13) followed by line feed (`\n`, ASCII 10)—whereas Linux and macOS expect only `\n`. When Linux executes `#!/bin/bash\r\n`, the kernel looks for an interpreter literally named `/bin/bash\r`, failing with `bad interpreter: No such file or directory` or `$'\r': command not found`. Stripping `\r` before every `\n` restores clean Unix LF endings.

## Common mistakes
- **Linux and macOS:** Running `tr -d '\r' < deploy.sh > deploy.sh`—**warning:** redirecting back onto the same input filename truncates `deploy.sh` to 0 bytes *before* `tr` reads a single character, erasing the entire script! Always write to a separate temporary file first or use `sed -i.bak`.
- **Linux and macOS:** Running `sed -i 's/\r$//' deploy.sh` on macOS without `$'...'`; macOS BSD `sed` does not interpret `\r` as a carriage return inside plain single quotes (it matches a literal `r` at end of line instead!). Always use ANSI-C quoting (`sed -i.bak $'s/\r$//'`) on macOS or for cross-OS commands.
- **Linux and macOS:** Running `tr -d '\r'` blindly across an entire directory containing binary files (images, zips, compiled binaries)—**warning:** stripping `0x0D` bytes from binary files corrupts them permanently. Always filter text files with `file` or restrict to explicit extensions like `*.sh` first.

## See also
- [sed](/command/sed)
- [tr](/command/tr)
- [Linux says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-fix-permission-denied-script)
- [A file has no extension or looks corrupted—how do I check its real file type, size, and exact timestamps?](/how/how-check-what-file-type-or-metadata)

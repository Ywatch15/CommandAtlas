---
slug: err-bash-unbound-variable
title: "bash: <x>: <x>: bad interpreter: No such file or directory"
tool: bash
category: bash
platforms: [unix]
difficulty: beginner
signatures:
- "bash: <x>: <x>: bad interpreter: No such file or directory"
- "bash: <x>: /bin/bash^M: bad interpreter: No such file or directory"
- "bash: <x>: /usr/bin/env: 'bash\r': No such file or directory"
- "/usr/bin/env: 'bash\r': No such file or directory"
alsoSeenAs:
- bin bash m bad interpreter no such file or directory
- shell script copied from windows says bad interpreter
- docker entrypoint script bad interpreter no such file or directory
- env bash r no such file or directory
commands: [bash, which, type, source]
relatedTasks: [how-find-which-binary-runs, how-add-folder-to-path-permanently, how-create-command-alias-in-shell]
relatedErrors: [err-bash-syntax-error-unexpected-token, err-bash-cannot-execute-binary-file]
status: draft
---

## What it means
When you ran `./script.sh`, the Linux/Unix kernel read the `#!` shebang on line 1 to locate the interpreter, and that exact path did not exist. Most often, a hidden Windows carriage return (`\r` / `^M`) at the end of line 1 made the kernel look for a file literally named `/bin/bash\r`.

## Likely causes
1. The script was created or checked out on Windows with `CRLF` (`\r\n`) line endings, turning `#!/bin/bash` into `#!/bin/bash^M`.
2. The shebang points to an interpreter path that does not exist on this system (for example, `#!/bin/bash` inside an Alpine Linux container that only ships `/bin/sh`, or `#!/usr/bin/python` when only `python3` is installed).
3. There is a typo or extra space in the shebang path, or a UTF-8 BOM (`\xef\xbb\xbf`) precedes `#!`.

## How to fix it

### 1. Inspect line 1 of the script for hidden ^M characters or wrong paths
```bash
head -n 1 script.sh | cat -A
```
> If you see `#!/bin/bash^M$`, Windows `CRLF` line endings are the cause. If you see `#!/bin/bash$` with no `^M`, verify the interpreter exists with `which bash`.

### 2. Strip Windows CRLF line endings from the script
```bash
sed -i 's/\r$//' script.sh
```
> Removes `\r` from every line in place (on macOS, use `sed -i '' $'s/\r$//' script.sh`, or run `dos2unix script.sh` if installed).

### 3. Fix the shebang path if the interpreter is in a different location
```bash
which bash
```
> Confirms where `bash` is installed (or whether you need `#!/bin/sh` on minimal Alpine containers). Update line 1 to `#!/usr/bin/env bash` for portable Bash scripts, or `#!/bin/sh` for POSIX-only environments.

### 4. Re-test executing the script
```bash
chmod +x script.sh && ./script.sh
```
> Launches cleanly through the shebang interpreter without the `bad interpreter` error.

## Platform notes
- **Alpine Linux / Docker containers:** Alpine ships `/bin/sh` (`ash`), not `/bin/bash`. Either change line 1 to `#!/bin/sh` (and stick to POSIX syntax) or install Bash (`apk add --no-cache bash`).
- **WSL / Git on Windows:** If `git clone` converts scripts to `CRLF`, force `LF` for shell files in `.gitattributes`.

## Prevent it
- Add `*.sh text eol=lf` to `.gitattributes` in every repository so scripts keep Unix line endings on all developer machines.
- Use `#!/usr/bin/env bash` instead of hardcoding distro-specific paths like `/usr/local/bin/bash`.

## See also
- [bash](/command/bash)
- [which](/command/which)
- [type](/command/type)
- [source](/command/source)

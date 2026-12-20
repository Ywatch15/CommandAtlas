---
slug: bash
name: bash
category: bash
difficulty: beginner
supportedOS: [linux, macos, windows]
platforms: [unix]
tags: [bash, shell, scripting, debugging, cli]
aliases: []
relatedCommands: [set, source, shopt, exec, which]
alternatives: []
status: draft
---

## What is it?
`bash` is the GNU Bourne-Again SHell—an interactive command-line interpreter and scripting language. Beyond running scripts, its built-in flags let you syntax-check files without executing them (`-n`), trace every expanded command (`-x`), and execute inline command strings (`-c`).

## Why does it exist?
`bash` combines interactive shell ergonomics (history, tab completion, job control) with a full scripting runtime, and provides built-in debugging flags (`-n`, `-x`, `-u`, `-e`) for validating and troubleshooting shell scripts.

## Syntax
```bash
bash [OPTIONS] [script_file [arguments...]]
```

## Flags
| Flag | Long | Type | Description |
| --- | --- | --- | --- |
| `-n` | | boolean | Read commands and check syntax without executing them |
| `-x` | | boolean | Print each command and its expanded arguments before running it |
| `-c` | | string | Execute commands from the following string argument |
| | `--version` | boolean | Display the installed Bash version and license information |

## Examples
1. Check a script for syntax errors without running it:
   ```bash
   bash -n deploy.sh
   ```
   > Parses the entire script without executing any commands. Prints nothing and exits `0` if valid, or reports the exact line number of any syntax error.

2. Run a script with live execution tracing:
   ```bash
   bash -x deploy.sh
   ```
   > Prints every command prefixed with `+ ` after variable and glob expansion right before running it, making it easy to spot empty variables or broken conditionals.

3. Run a short command string in a fresh subshell:
   ```bash
   bash -c 'echo "Shell: $BASH_VERSION"'
   ```
   > Executes the string in a non-interactive Bash instance and exits cleanly.

4. Inspect your installed Bash version and path:
   ```bash
   which bash && bash --version | head -n 1
   ```
   > Confirms which `bash` binary is active on your `$PATH` and its exact version (useful on macOS, where `/bin/bash` is pinned to `3.2`).

## Real-World Scenarios
- **CI script validation:** Run `bash -n *.sh` as a fast pre-flight check before deploying shell scripts.
- **Debugging silent failures:** Run `bash -x deploy.sh` to see exact variable expansions and branch decisions at runtime.

## When should it NOT be used?
- Do not rely on Bash-only syntax (`[[ ... ]]`, arrays, `shopt`) in scripts declared with `#!/bin/sh`, because `/bin/sh` on Debian/Ubuntu is `dash`.

## Alternatives
- `sh` (POSIX shell / `dash`) for minimal portable scripts.
- `zsh` for interactive shell use (default on macOS).

## How it works internally
`bash` reads input line by line, tokenizes and parses shell grammar into an AST, performs expansions (brace, tilde, parameter, command substitution, word splitting, pathname expansion), sets up redirections/pipes, and forks/execs external commands or runs builtins directly.

## Performance Notes
`bash` starts quickly for interactive use and small scripts, though tight loops spawning external processes (`sed`/`awk`/`grep` per line) are much slower than streaming text through a single pipeline.

## Security Notes
Never pass untrusted input into `bash -c` or `eval`; improper quoting enables command injection.

## Common Mistakes
- Assuming macOS `/bin/bash` is Bash 5.x—it is frozen at Bash 3.2 due to GPLv3 licensing.
- Forgetting to run `bash -n` after editing scripts on Windows, leaving `CRLF` (`\r`) line endings.

## Best Practices
- Use `#!/usr/bin/env bash` in script shebangs for portability across Linux and Homebrew macOS.
- Pair `bash -n` with `shellcheck` during development and CI.

## Interview Questions
1. **Q:** How do you check a Bash script for syntax errors without executing it?
   **A:** Run `bash -n script.sh`.
2. **Q:** How do you print every expanded command as a Bash script executes?
   **A:** Run `bash -x script.sh` (or add `set -x` inside the script).

## Practice Problems
1. Run `bash -n` on a shell script, then trace its execution with `bash -x`.

## References
- [GNU Bash Reference Manual](https://www.gnu.org/software/bash/manual/bash.html)
- [set](/command/set)
- [source](/command/source)
- [shopt](/command/shopt)
- [exec](/command/exec)
- [which](/command/which)

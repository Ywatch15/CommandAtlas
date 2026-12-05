---
slug: how-find-which-binary-runs
question: Which exact version or file path of a command is my shell actually running?
alsoAsked:
  - find path of installed command in linux
  - which python or node am I using
  - type vs which command linux
  - check if command is an alias or binary
  - see all versions of a binary in PATH
  - resolve symlink of installed executable
  - why is my shell running the wrong version of a tool
category: bash
difficulty: beginner
platforms: [ unix ]
commands: [ which, type ]
relatedTasks: [ how-set-and-inspect-environment-variables, how-create-command-alias, how-create-symbolic-link, how-read-command-manual-help ]
status: draft
---

## Short answer
Run `type -a <command>` to see every matching alias, shell function, builtin, and executable path in the exact order your shell resolves them.

```bash
type -a python3
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check how your shell resolves the command name, including aliases, functions, builtins, and every match in `PATH`:
   ```bash
   type -a python3
   ```
   > Lists all matches in lookup priority order (for example, `python3 is /usr/local/bin/python3` followed by `python3 is /usr/bin/python3`).

2. Locate the first matching external executable on `PATH` using `which`:
   ```bash
   which -a node
   ```
   > Prints every executable named `node` found across directories in your `PATH`, with the active one first.

3. Follow any symbolic links to reveal the real underlying binary file:
   ```bash
   readlink -f "$(command -v python3)"
   ```
   > Prints the canonical physical binary path (for example, `/usr/bin/python3.12`) even if `/usr/bin/python3` is a symlink.

#### Variations
- Use the POSIX-portable command check inside shell scripts (exits `0` if found, non-zero if missing): `command -v docker`
- Print only the type category (`alias`, `builtin`, `function`, or `file`) in Bash: `type -t ls`
- Refresh Bash's internal command path cache if you just installed a newer binary earlier in `$PATH` and the shell still runs the old one: `hash -r`

## How it works
When you type a command without a slash, your shell checks in strict order: aliases, shell keywords/functions, shell builtins, and finally each directory listed in `$PATH` from left to right. Because `type` is a shell builtin, it sees your live aliases and functions accurately, whereas external `/usr/bin/which` only searches `$PATH` executables and can mislead you when an alias or builtin shadows a binary.

## Common mistakes
- **Linux and macOS:** Relying on `which` inside scripts or when troubleshooting an unexpected command behavior; `which` is not a POSIX standard, ignores shell aliases and functions in Bash, and may not even be installed in minimal Linux containers—prefer `type -a` interactively and `command -v` in scripts.
- **Linux and macOS:** Installing a new tool into `/usr/local/bin` while Bash still executes the old copy in `/usr/bin` from its hash table; run `hash -r` (or `rehash` in Zsh) to clear cached paths.
- **Linux and macOS:** Forgetting that `sudo <cmd>` often uses a restricted `secure_path` that differs from your user's `$PATH`, so `which node` as your user may not match `sudo which node`.

## See also
- [which](/command/which)
- [type](/command/type)
- [How do I check my PATH and environment variables, or set a variable for one command vs permanently?](/how/how-set-and-inspect-environment-variables)
- [How do I create a short nickname for a long command I type every day?](/how/how-create-command-alias)

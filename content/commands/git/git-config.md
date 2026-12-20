---
slug: git-config
name: git config
category: git
difficulty: beginner
supportedOS: [linux, macos, windows]
supportedShells: [bash, zsh, powershell, cmd]
intentPhrases:
  - "set git username and email"
  - "configure git global settings"
  - "list all git config options"
  - "set git pull rebase default"
tags: [git, config, setup, workflow]
relatedCommands: [git-init, git-status, git-pull, git-push, git-commit]
alternatives: []
status: draft
---

## What is it?
`git config` inspects and updates Git settings across three scopes: `--local` (current repo `.git/config`), `--global` (your user `~/.gitconfig`), and `--system` (all users on the machine).

## Why does it exist?
Repositories need author identity, merge/rebase defaults, credential helpers, and line-ending rules without hardcoding them into source files.

## Syntax
```bash
git config [--local | --global | --system] <key> [<value>]
git config [--list] [--show-origin]
```

## Flags
| Flag | Description |
|---|---|
| `--local` | Read or write the current repository's `.git/config` |
| `--global` | Read or write your user-level `~/.gitconfig` |
| `--system` | Read or write machine-wide configuration |
| `--list` | Print all active key-value pairs |
| `--show-origin` | Show the file path where each setting is defined |
| `--get` | Print the effective value for a single key |
| `--unset` | Remove a key from the target config file |

## Examples
### Set your author name and email globally
```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

### List all active settings and where they come from
```bash
git config --list --show-origin
```

### Read or remove a single setting
```bash
git config --get pull.rebase
git config --unset --global pull.rebase
```

### Modern subcommand syntax (Git 2.46+)
```bash
git config set --global pull.rebase true
git config get pull.rebase
git config list --show-origin
```

## Real-World Scenarios
- Setting `pull.rebase true` globally so `git pull` replays local commits cleanly.
- Enabling `push.autoSetupRemote true` (Git 2.37+) so new branches push without `-u`.

## When should it NOT be used?
Do not store secrets or tokens directly in `.git/config` in plain text; use a credential helper instead.

## Alternatives
- Edit `~/.gitconfig` or `.git/config` directly with a text editor.

## How it works internally
Git merges configuration files in precedence order (`system` -> `global` -> `local` -> CLI `-c` overrides), with later scopes overriding earlier ones.

## Performance Notes
Reading `.git/config` is instantaneous; `--list --show-origin` reads all three config files.

## Security Notes
- **Linux and macOS:** Global config lives at `~/.gitconfig` (or `~/.config/git/config`).
- **PowerShell and cmd:** Global config lives at `%USERPROFILE%\.gitconfig`. Wrap values containing spaces in double quotes (`"Your Name"`).

## Common Mistakes
- Forgetting `--global` when setting `user.name` and wondering why new repositories still prompt for identity.

## Best Practices
- Use `--list --show-origin` when debugging unexpected Git behavior to see which config file set a value.

## Interview Questions
### Q1: What is the precedence order of Git configuration scopes?
Local (`.git/config`) overrides global (`~/.gitconfig`), which overrides system (`/etc/gitconfig`), and `-c key=value` overrides all three for a single command.

## Practice Problems
**Problem:** Set `pull.rebase` to `true` in your global Git configuration.
**Hint:** Use the `--global` flag with `git config`.
**Solution:**
```bash
git config --global pull.rebase true
```

## References
- [git-config(1)](https://git-scm.com/docs/git-config)

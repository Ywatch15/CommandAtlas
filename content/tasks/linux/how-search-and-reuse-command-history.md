---
slug: how-search-and-reuse-command-history
question: I ran a long command yesterday and forgot it—how do I search my terminal history?
alsoAsked:
  - search previous commands in bash or zsh
  - ctrl+r reverse search terminal history
  - grep bash history for old command
  - rerun previous command safely without executing immediately
  - show timestamps in linux command history
  - repeat last command with sudo
  - why is zsh history only showing 16 lines
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ history, grep ]
relatedTasks: [ how-create-command-alias, how-search-text-inside-files, how-set-and-inspect-environment-variables ]
status: draft
---

## Short answer
Press `Ctrl+R` and type any part of the command to interactively search backward through history, or run `history | grep -i "<keyword>"` to list all matching past commands with line numbers.

```bash
history | grep -i "rsync"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Search your command history for a keyword:
   ```bash
   history | grep -i "rsync"
   ```
   > Prints every matching past command preceded by its history event number (in Zsh on macOS/Linux, run `history 1 | grep -i "rsync"` because plain `history` only shows the last 16 commands).

2. Preview a numbered history entry before running it (so you do not execute a destructive command by mistake):
   ```bash
   !412:p
   ```
   > Prints command #412 to the terminal and loads it into your history buffer without executing it; press `Up Arrow` to inspect or edit it, then `Enter` to run.

3. Or use interactive reverse search directly at the prompt:
   ```bash
   # Press Ctrl+R, type a fragment like "docker", press Ctrl+R again to cycle older matches
   ```
   > Highlights the newest matching command inline; press `Right Arrow` or `Esc` to edit before running, `Enter` to execute immediately, or `Ctrl+G` to cancel.

#### Variations
- Display execution timestamps alongside Bash history entries for the current session: `HISTTIMEFORMAT="%F %T " history | tail -n 20`
- Re-run the previous command prefixed with `sudo` (verify what your last command was first): `sudo !!`
- Reuse only the last argument of the previous command (for example, after `mkdir -p a/b/c`): `cd !$` (or press `Alt+.` to insert it visually before running)
- Keep a sensitive command out of history in Bash when `HISTCONTROL=ignorespace` (or `ignoreboth`) is set: start the command with a leading space.

## How it works
Your interactive shell keeps recent commands in memory and saves them to a history file (`~/.bash_history` in Bash or `~/.zsh_history` in Zsh). The `history` builtin prints that list, and history expansion (`!<number>`) lets you recall or preview specific entries.

## Common mistakes
- **Linux and macOS:** Running `!412` or `sudo !!` blindly without checking what that event contains—**warning:** history expansion executes immediately with no confirmation, which can accidentally re-run a destructive `rm` or deployment command. Always append `:p` (`!412:p`) or use `Ctrl+R` + `Right Arrow` to inspect the command before pressing `Enter`.
- **Linux and macOS:** Running `history | grep ...` in Zsh (macOS default) and missing older commands from yesterday; Zsh defaults `history` to the last 16 entries, so pass `1` (`history 1 | grep ...`) to search from the beginning.
- **Linux and macOS:** Running a command in Terminal Tab A and wondering why it does not appear in Tab B's `history`; Bash writes history to `~/.bash_history` on shell exit by default unless you run `history -a` (append) and `history -r` (read).

## See also
- [history](/command/history)
- [grep](/command/grep)
- [How do I create a short nickname for a long command I type every day?](/how/how-create-command-alias)
- [How do I check my PATH and environment variables, or set a variable for one command vs permanently?](/how/how-set-and-inspect-environment-variables)

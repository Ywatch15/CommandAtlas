---
slug: how-create-command-alias
question: How do I create a short nickname for a long command I type every day?
alsoAsked:
  - create bash or zsh alias linux
  - make command alias permanent across restarts
  - list all currently defined shell aliases
  - remove or bypass an alias temporarily
  - alias vs shell function linux
  - add shortcut command to bashrc or zshrc
  - why did my linux alias disappear after closing terminal
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ alias, type ]
relatedTasks: [ how-set-and-inspect-environment-variables, how-find-which-binary-runs, how-search-and-reuse-command-history ]
status: draft
---

## Short answer
Define a session alias with `alias <name>='<command>'`, and append that line to `~/.bashrc` (Bash) or `~/.zshrc` (Zsh) followed by `source` to make it permanent.

```bash
alias ll='ls -lAh'
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Test your alias interactively in the current terminal session first (no spaces around `=`):
   ```bash
   alias ll='ls -lAh'
   ```
   > Registers `ll` for the current shell session and prints no output on success.

2. Verify the alias works and inspect its definition:
   ```bash
   type ll
   ```
   > Prints `ll is aliased to 'ls -lAh'`.

3. Save the alias permanently to your shell startup file (`~/.bashrc` for Bash on Linux, or `~/.zshrc` for Zsh on macOS/Linux):
   ```bash
   echo "alias ll='ls -lAh'" >> ~/.bashrc && source ~/.bashrc
   ```
   > Appends the alias to `~/.bashrc` and reloads the file so the shortcut persists in all future terminal sessions.

4. List every active alias in your shell:
   ```bash
   alias
   ```
   > Prints all currently defined aliases and their expansions.

#### Variations
- Bypass an alias for a single command invocation without deleting it (useful if `rm` or `ls` is aliased): `\ls` or `command ls`
- Remove an alias from the current session: `unalias ll`
- Use single quotes instead of double quotes when your alias contains `$PWD` or `$(...)` so the expression evaluates each time you run the alias rather than once when defined: `alias where='echo $PWD'`
- When you need arguments inserted in the middle of a command, write a shell function in `~/.bashrc` or `~/.zshrc` instead of an alias: `mkcd() { mkdir -p "$1" && cd "$1"; }`

## How it works
`alias` is a shell builtin that performs simple text substitution on the first word of a command before the shell parses or executes it. Aliases live only in the memory of the current shell process unless saved inside your shell's startup file (`~/.bashrc`, `~/.bash_aliases`, or `~/.zshrc`).

## Common mistakes
- **Linux and macOS:** Adding spaces around the equals sign (`alias ll = 'ls -lAh'`), which causes a syntax error; write `alias ll='ls -lAh'` with zero spaces around `=`.
- **Linux and macOS:** Using double quotes around variables (`alias now="echo $(date)"`), which freezes the timestamp to the moment the shell started; use single quotes (`alias now='echo $(date)'`) so it evaluates fresh on every run.
- **Linux and macOS:** Editing `~/.bashrc` on macOS (where Zsh is the default shell) and wondering why aliases never load; check `echo "$SHELL"` first and add persistent aliases to `~/.zshrc` when using Zsh.
- **Linux and macOS:** Aliasing standard destructive commands like `rm` to `rm -i` and developing muscle memory that breaks on remote servers where no prompt exists; prefer explicit muscle memory (`rm -i`) or a distinct shortcut name.

## See also
- [alias](/command/alias)
- [type](/command/type)
- [How do I check my PATH and environment variables, or set a variable for one command vs permanently?](/how/how-set-and-inspect-environment-variables)
- [Which exact version or file path of a command is my shell actually running?](/how/how-find-which-binary-runs)

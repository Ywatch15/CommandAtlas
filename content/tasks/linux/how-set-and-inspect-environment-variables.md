---
slug: how-set-and-inspect-environment-variables
question: How do I check my PATH and environment variables, or set a variable for one command vs permanently?
alsoAsked:
  - list all environment variables in linux
  - view and add directory to PATH linux macos
  - export variable vs setting for single command
  - why didn't my script see the variable I set
  - make environment variable permanent in bashrc or zshrc
  - unset environment variable in terminal
  - printenv vs env command linux
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ env, export ]
relatedTasks: [ how-find-which-binary-runs, how-create-command-alias, how-schedule-recurring-job-with-cron ]
status: draft
---

## Short answer
Inspect variables with `env` (or `echo "$PATH"`), prefix a single command with `KEY=value <cmd>` for a one-off override, or run `export KEY=value` (and save it to `~/.bashrc` or `~/.zshrc`) so child processes inherit it.

```bash
export PATH="$HOME/.local/bin:$PATH"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all exported environment variables or inspect a specific one such as `PATH`:
   ```bash
   env | sort && echo "$PATH"
   ```
   > Prints every exported `KEY=value` pair alphabetically, followed by your colon-separated executable search `PATH`.

2. Set an environment variable for a single command invocation only (without affecting your shell afterward):
   ```bash
   NODE_ENV=production PORT=8080 node server.js
   ```
   > Passes `NODE_ENV` and `PORT` exclusively to `node server.js`, leaving your shell environment untouched once it exits.

3. Export a variable for all subsequent commands in your current shell session:
   ```bash
   export API_BASE_URL="https://api.example.com"
   ```
   > Marks `API_BASE_URL` for inheritance by all child processes spawned from this terminal; prints no output on success.

4. Persist a variable across future terminal sessions (`~/.bashrc` for Bash on Linux, or `~/.zshrc` for Zsh on macOS/Linux):
   ```bash
   echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc && source ~/.bashrc
   ```
   > Appends the `export` line to `~/.bashrc` (single quotes prevent premature expansion) and reloads it into your current shell.

#### Variations
- Print each directory in `PATH` on its own readable line: `printf '%s\n' "${PATH//:/$'\n'}"` (or `echo "$PATH" | tr ':' '\n'`)
- Run a command with a completely clean environment except for one variable: `env -i PATH="/usr/bin:/bin" ./test-script.sh`
- Remove an exported variable from your current shell session: `unset API_BASE_URL`
- Inspect one variable safely without shell quoting issues: `printenv PATH`

## How it works
Shells distinguish between **shell variables** (local to the current shell script or prompt) and **environment variables** (marked via `export` so the kernel copies them into every child process via `execve`). `env` prints the exported environment passed to external commands—or runs a command inside a modified environment.

## Common mistakes
- **Linux and macOS:** Forgetting `export` (`API_KEY="abc"` instead of `export API_KEY="abc"`) and wondering why `node` or `python3` sees an empty value; unexported shell variables are invisible to child processes.
- **Linux and macOS:** Overwriting `PATH` instead of appending/prepending (`export PATH="$HOME/.local/bin"` instead of `export PATH="$HOME/.local/bin:$PATH"`)—**warning:** dropping `:$PATH` makes standard commands like `ls`, `cat`, and `vim` fail with `command not found` in that shell. Restore it immediately with `export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"`.
- **Linux and macOS:** Adding spaces around `=` (`export PORT = 8080`), which causes `export: '=': not a valid identifier`; never place spaces around `=`.
- **Linux and macOS:** Running `env` in shared terminal recordings or CI logs when secrets (`AWS_SECRET_ACCESS_KEY`, `DATABASE_URL`) are exported; filter explicitly (`env | grep '^NODE_'`) instead of dumping all variables.

## See also
- [env](/command/env)
- [export](/command/export)
- [Which exact version or file path of a command is my shell actually running?](/how/how-find-which-binary-runs)
- [How do I create a short nickname for a long command I type every day?](/how/how-create-command-alias)

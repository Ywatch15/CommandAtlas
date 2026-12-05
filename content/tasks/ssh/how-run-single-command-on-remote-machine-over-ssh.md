---
slug: how-run-single-command-on-remote-machine-over-ssh
question: How do I run a single command or script on a remote machine over SSH and return immediately?
alsoAsked:
- run one command over ssh without interactive shell
- execute local bash script on remote server over ssh
- ssh remote command quoting single vs double quotes
- run sudo command over ssh ssh -t
- capture remote command output locally over ssh
- run command on remote host from windows powershell and cmd
- check exit code of remote command run via ssh
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh]
relatedTasks: [how-connect-to-remote-computer-over-ssh, how-save-ssh-shortcuts-in-config-file, how-check-exit-code-of-last-command]
status: draft
---

## Short answer
Pass the remote command as a quoted argument at the end of `ssh user@host '<command>'` so it executes on the remote machine, prints output locally, and exits immediately with the remote command's exit code.
- **Any shell:** `ssh alex@203.0.113.10 'uptime && df -h /'`

## Platforms

### Any shell
#### Steps
1. Run a single non-interactive command (or chained commands) on the remote computer using single quotes so variables like `$HOSTNAME` expand on the *remote* side:
   ```bash
   ssh alex@203.0.113.10 'hostname && df -h /'
   ```
   > Executes `hostname` and `df -h /` on `203.0.113.10`, streams the output to your local terminal, and disconnects immediately.
2. Run a remote command that requires an interactive password prompt (such as `sudo` or `top`) by allocating a remote pseudo-terminal with `-t`:
   ```bash
   ssh -t alex@203.0.113.10 'sudo systemctl status nginx --no-pager'
   ```
   > Allocates a TTY (`-t`) so `sudo` can safely prompt for your password without echoing it.
3. Run a *local* shell script on the remote computer without copying it over first (Linux/macOS):
   ```bash
   ssh alex@203.0.113.10 'bash -s' < ./check-health.sh
   ```
   > Feeds `./check-health.sh` into a remote `bash` interpreter over stdin and prints its output locally.
#### Variations
- Pass arguments to a locally piped script on the remote host: `ssh alex@203.0.113.10 'bash -s -- arg1 arg2' < ./deploy-check.sh`
- Run a command on multiple servers in a loop (pass `-n` so `ssh` does not consume stdin from the loop): `for h in web1 web2; do ssh -n "$h" 'uptime'; done`
#### Shell differences
- **Windows Command Prompt:** cmd does not use single quotes for grouping; wrap the remote command in double quotes (`ssh alex@203.0.113.10 "hostname && df -h /"`).
- **Windows PowerShell:** Single quotes (`'hostname && df -h /'`) prevent local PowerShell variable expansion cleanly; to pipe a local script over stdin, use `Get-Content -Raw .\check-health.sh | ssh alex@203.0.113.10 "bash -s"`.
#### Gotchas
- Non-interactive SSH commands run a *non-login* remote shell, so tools added only inside `~/.bashrc` or `~/.profile` (such as NVM `node` or user-local binaries) may not be in `PATH`; use full binary paths (like `/usr/local/bin/node`) when scripting remote commands.

## How it works
When you supply a command string after `user@host`, `ssh` skips allocating an interactive PTY (unless `-t` is passed), hands the command string to the remote user's login shell via `-c`, forwards stdout/stderr back over the encrypted channel, and exits locally with the remote command's exact exit status.

## Common mistakes
- **Linux, macOS and PowerShell:** Wrapping the remote command in *double* quotes (`ssh host "echo $HOSTNAME"`) when you wanted the remote host's variable; double quotes expand `$HOSTNAME` on your *local* machine before `ssh` even connects—use single quotes (`'...'`) for remote expansion.
- **Any platform:** Running `ssh host 'sudo ...'` without `-t` and getting `sudo: a terminal is required to read the password`; add `-t` whenever the remote command needs interactive input.

## See also
- [ssh](/command/ssh)
- [How do I log in to a remote computer over SSH (including on a custom port)?](/how/how-connect-to-remote-computer-over-ssh)
- [How do I check whether the last command succeeded or failed by inspecting its exit code?](/how/how-check-exit-code-of-last-command)

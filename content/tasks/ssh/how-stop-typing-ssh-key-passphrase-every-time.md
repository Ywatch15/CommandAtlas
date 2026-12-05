---
slug: how-stop-typing-ssh-key-passphrase-every-time
question: How do I load my passphrase-protected SSH key into ssh-agent so I only unlock it once per session?
alsoAsked:
- stop typing ssh key passphrase every time
- ssh-agent and ssh-add tutorial
- save ssh key passphrase in macos keychain
- start ssh-agent service in windows powershell
- list and remove keys loaded in ssh-agent
- ssh-add error could not open a connection to your authentication agent
- add ssh key to agent automatically in ssh config
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh-agent, ssh-add]
relatedTasks: [how-generate-ssh-key-pair, how-save-ssh-shortcuts-in-config-file, how-set-up-passwordless-ssh-login, how-debug-ssh-permission-denied-publickey]
status: draft
---

## Short answer
Start `ssh-agent` for your session (or enable the Windows `ssh-agent` service), then load your private key once with `ssh-add ~/.ssh/id_ed25519`.
- **Any shell:** `eval "$(ssh-agent -s)" && ssh-add ~/.ssh/id_ed25519` (on Windows PowerShell, start the `ssh-agent` service and run `ssh-add ~\.ssh\id_ed25519`)

## Platforms

### Any shell
#### Steps
1. Start the SSH agent in your current session on Linux or macOS:
   ```bash
   eval "$(ssh-agent -s)"
   ```
   > Launches the background agent and exports `SSH_AUTH_SOCK` and `SSH_AGENT_PID` into your shell (`Agent pid 12345`).
2. Add your passphrase-protected private key to the agent (you enter your passphrase once here):
   ```bash
   ssh-add ~/.ssh/id_ed25519
   ```
   > Prompts for your key passphrase once and prints `Identity added: /home/alex/.ssh/id_ed25519`.
3. Verify which keys are currently unlocked in the agent:
   ```bash
   ssh-add -l
   ```
   > Lists the key size, SHA-256 fingerprint, path and type of every loaded identity.
4. Remove all unlocked keys from the agent whenever you step away or finish on a shared machine:
   ```bash
   ssh-add -D
   ```
   > Clears all cached private keys from memory (`All identities removed.`).
#### Variations
- Expire a loaded key automatically after 1 hour (`3600` seconds) for stronger security: `ssh-add -t 3600 ~/.ssh/id_ed25519`
- Store the passphrase in Apple Keychain on macOS so it persists across reboots: `ssh-add --apple-use-keychain ~/.ssh/id_ed25519` (pair with `UseKeychain yes` and `AddKeysToAgent yes` under `Host *` in `~/.ssh/config`)
- Automatically load keys into the agent on first use by adding `AddKeysToAgent yes` to `Host *` in `~/.ssh/config`.
#### Shell differences
- **Windows PowerShell (Admin once to enable):** Windows includes a native OpenSSH Authentication Agent service instead of `eval "$(ssh-agent -s)"`. Run `Set-Service -Name ssh-agent -StartupType Automatic; Start-Service ssh-agent` once as administrator, then run `ssh-add "$env:USERPROFILE\.ssh\id_ed25519"` from any normal terminal.
- **Windows Command Prompt:** Once the Windows `ssh-agent` service is running, run `ssh-add "%USERPROFILE%\.ssh\id_ed25519"` directly.
#### Gotchas
- On Linux and macOS, running plain `ssh-agent` without `eval "$(ssh-agent -s)"` prints environment variable assignments to stdout without applying them to your current shell, causing `ssh-add` to fail with `Could not open a connection to your authentication agent`.

## How it works
`ssh-agent` holds decrypted private keys in RAM behind a local Unix socket (or named pipe on Windows) so `ssh`, `scp`, `sftp` and Git can ask the agent to sign authentication challenges without re-reading or re-decrypting the key file from disk every time.

## Common mistakes
- **Any platform:** Removing the passphrase from a private key (`ssh-keygen -p` with an empty passphrase) just to avoid typing it; using `ssh-agent` gives you the same convenience while keeping the private key encrypted on disk.
- **Any platform:** Passing `-A` (`ForwardAgent yes`) to untrusted remote servers—**warning:** agent forwarding lets `root` on the remote host use your local SSH agent socket to authenticate to *other* servers while you are connected. Prefer `ProxyJump` (`-J`) over agent forwarding whenever possible.

## See also
- [ssh-agent](/command/ssh-agent)
- [ssh-add](/command/ssh-add)
- [How do I generate a modern SSH key pair without accidentally overwriting my existing keys?](/how/how-generate-ssh-key-pair)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)
- [How do I SSH into a private machine that is only reachable through a jump host (bastion) in one command?](/how/how-connect-through-jump-host-bastion-ssh)

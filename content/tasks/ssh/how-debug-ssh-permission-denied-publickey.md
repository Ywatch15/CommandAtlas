---
slug: how-debug-ssh-permission-denied-publickey
question: SSH rejects my key with "Permission denied (publickey)"—how do I trace the handshake and see why?
alsoAsked:
- fix ssh Permission denied (publickey)
- ssh -vvv verbose debug authentication handshake
- why is ssh ignoring my private key
- ssh too many authentication failures fix IdentitiesOnly
- check which ssh keys are being offered to server
- debug ssh publickey error in windows powershell and cmd
- ssh not using the right identity file
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh]
relatedTasks: [how-set-up-passwordless-ssh-login, how-save-ssh-shortcuts-in-config-file, how-generate-ssh-key-pair, how-stop-typing-ssh-key-passphrase-every-time]
status: draft
---

## Short answer
Run `ssh -vvv -i <key-path> -o IdentitiesOnly=yes <user>@<host>` to trace every key offered during the handshake and pinpoint whether the client sent the wrong key, the username was wrong, or the server rejected `authorized_keys`.
- **Any shell:** `ssh -vvv -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes alex@203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Run SSH with maximum verbosity (`-vvv`) while forcing *only* your intended key (`-o IdentitiesOnly=yes`):
   ```bash
   ssh -vvv -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes alex@203.0.113.10
   ```
   > Prints step-by-step debug lines—look specifically for `Offering public key: ...`, `Server accepts key:` (meaning the key matched), or `Skipping ...` / `No more authentication methods to try`.
2. Verify which username, port and identity files SSH resolves from your config before connecting:
   ```bash
   ssh -G 203.0.113.10 | grep -E '^(user|port|identityfile|identitiesonly) '
   ```
   > Confirms whether `~/.ssh/config` is substituting an unexpected `user` or key path (in PowerShell use `Select-String`; in cmd use `findstr /b`).
3. Confirm your local private key matches the `.pub` key installed on the server by comparing fingerprints:
   ```bash
   ssh-keygen -lf ~/.ssh/id_ed25519
   ```
   > Prints the `SHA256:...` fingerprint of your local key; compare it against `ssh-keygen -lf ~/.ssh/authorized_keys` on the remote server if you have console access.
#### Variations
- Use single `-v` for a shorter, less noisy trace when you only need to see offered keys: `ssh -v alex@203.0.113.10`
- Test GitHub or GitLab SSH key authentication specifically: `ssh -Tv git@github.com`
#### Shell differences
- **Windows Command Prompt:** Replace `~/.ssh/id_ed25519` with `"%USERPROFILE%\.ssh\id_ed25519"`.
- **Windows PowerShell:** Works identically with `~\.ssh\id_ed25519` or `"$env:USERPROFILE\.ssh\id_ed25519"`.
#### Gotchas
- If the client trace shows `Offering public key: ...` followed immediately by `Authentications that can continue: publickey` with no error, the rejection happened on the *remote server*—most commonly because the remote username is wrong (for example, `ubuntu` vs `ec2-user` vs `root`), the `.pub` key is missing from `~/.ssh/authorized_keys`, or remote permissions on `~`, `~/.ssh` (`700`) or `authorized_keys` (`600`) are too open.

## How it works
During public-key authentication, the SSH client offers public keys one by one (from `ssh-agent` first, then `IdentityFile` entries). If the server finds a matching key in the remote user's `authorized_keys` and passes strict permission checks, it sends back a challenge that the client signs with its private key. Verbose mode (`-vvv`) logs every offer and response.

## Common mistakes
- **Any platform:** Having 6+ keys loaded in `ssh-agent` and hitting `Too many authentication failures` before SSH ever reaches the right key; pass `-o IdentitiesOnly=yes` (or set `IdentitiesOnly yes` in `~/.ssh/config`) so SSH offers *only* the specified `-i` key.
- **Any platform:** Using the wrong cloud VM default username (for example, connecting as your local username instead of `ubuntu`, `ec2-user`, `admin` or `azureuser`).
- **Linux and macOS:** Editing `authorized_keys` on the remote server as `root`, leaving it owned by `root:root` instead of the login user; fix ownership on the remote machine with `sudo chown -R <user>:<user> /home/<user>/.ssh`.

## See also
- [ssh](/command/ssh)
- [How do I install my public SSH key on a remote machine so I can log in without a password?](/how/how-set-up-passwordless-ssh-login)
- [I am tired of typing long usernames, IPs, ports, and key paths—how do I save short SSH host aliases?](/how/how-save-ssh-shortcuts-in-config-file)
- [How do I load my passphrase-protected SSH key into ssh-agent so I only unlock it once per session?](/how/how-stop-typing-ssh-key-passphrase-every-time)

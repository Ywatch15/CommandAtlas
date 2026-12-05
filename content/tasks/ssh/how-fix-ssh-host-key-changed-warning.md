---
slug: how-fix-ssh-host-key-changed-warning
question: SSH shows a scary "REMOTE HOST IDENTIFICATION HAS CHANGED" warning—how do I verify it and safely clear the old key?
alsoAsked:
- fix REMOTE HOST IDENTIFICATION HAS CHANGED ssh warning
- ssh-keygen -R remove old host key from known_hosts
- offending key in known_hosts fix
- remove host key on custom ssh port known_hosts
- verify new ssh server fingerprint before accepting
- fix ssh host key changed on windows powershell and cmd
- IT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY ssh fix
category: ssh
difficulty: intermediate
platforms: [any]
commands: [ssh-keygen, ssh]
relatedTasks: [how-connect-to-remote-computer-over-ssh, how-debug-ssh-permission-denied-publickey, how-save-ssh-shortcuts-in-config-file]
status: draft
---

## Short answer
First confirm the change is expected (such as a server rebuild, OS reinstall or recycled cloud IP), then remove only that single stale entry with `ssh-keygen -R <host>` instead of deleting your entire `known_hosts` file.
- **Any shell:** `ssh-keygen -R 203.0.113.10`

## Platforms

### Any shell
#### Steps
1. Confirm *why* the host key changed before removing anything—expected causes include rebuilding a VM, reinstalling the OS, or reusing a dynamic IP address. If you have out-of-band console access to the remote server, print its real host key fingerprints there (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`) so you can compare them.
2. Inspect the existing entry in `known_hosts` for that host:
   ```bash
   ssh-keygen -F 203.0.113.10
   ```
   > Shows the line number and stored host key entry (works even when `HashKnownHosts yes` is enabled).
3. Remove *only* the stale entry for that host (creates a backup `known_hosts.old` automatically):
   ```bash
   ssh-keygen -R 203.0.113.10
   ```
   > Deletes the matching host entry from `~/.ssh/known_hosts` and prints `# Host 203.0.113.10 found: line ...` and `known_hosts updated.`.
4. Reconnect with `ssh`, verify the new fingerprint matches your server, and type `yes` to save it:
   ```bash
   ssh alex@203.0.113.10
   ```
   > Prompts to accept the new host fingerprint and writes the fresh key into `known_hosts`.
#### Variations
- Remove an entry for a host running on a non-standard port (brackets around host are required): `ssh-keygen -R '[203.0.113.10]:2222'`
- Remove both the hostname and its IP address if both were previously cached: `ssh-keygen -R prod.example.com && ssh-keygen -R 203.0.113.10`
#### Shell differences
- **Windows Command Prompt:** `ssh-keygen -R 203.0.113.10` works identically; for a custom port, use double quotes (`ssh-keygen -R "[203.0.113.10]:2222"`).
- **Windows PowerShell:** Quote bracketed host/port pairs in single quotes (`ssh-keygen -R '[203.0.113.10]:2222'`) so PowerShell does not parse `[...]` as a type literal.
#### Gotchas
- **Warning:** Never delete your entire `~/.ssh/known_hosts` file (`rm ~/.ssh/known_hosts`) or disable host-key checking permanently (`StrictHostKeyChecking no`)—doing so strips man-in-the-middle protection for every server you connect to. Always remove only the single changed host with `ssh-keygen -R`.

## How it works
OpenSSH records each server's public host key in `~/.ssh/known_hosts` on first login. On every subsequent connection, the server must prove it owns that exact key; if the key changes unexpectedly, `ssh` aborts before sending your credentials so an attacker intercepting traffic cannot steal your password or session.

## Common mistakes
- **Any platform:** Clearing the host key with `ssh-keygen -R` without first checking whether the server was actually rebuilt or its IP reassigned; if nothing changed on the server, treat the warning as a potential network interception and investigate before reconnecting.
- **Any platform:** Passing `ssh-keygen -R 203.0.113.10:2222` without square brackets for a custom port, which fails to find the entry; OpenSSH stores custom ports as `[203.0.113.10]:2222`.

## See also
- [ssh-keygen](/command/ssh-keygen)
- [ssh](/command/ssh)
- [How do I log in to a remote computer over SSH (including on a custom port)?](/how/how-connect-to-remote-computer-over-ssh)
- [SSH rejects my key with "Permission denied (publickey)"—how do I trace the handshake and see why?](/how/how-debug-ssh-permission-denied-publickey)

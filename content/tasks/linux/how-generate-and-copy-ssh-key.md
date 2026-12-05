---
slug: how-generate-and-copy-ssh-key
question: How do I generate an SSH key pair and install it on a remote server for passwordless login?
alsoAsked:
  - create ed25519 ssh key and copy to server
  - set up passwordless ssh login linux macos
  - ssh-keygen and ssh-copy-id tutorial
  - add public ssh key to remote authorized_keys
  - ssh key still asking for password permission fix
  - use custom ssh key filename without overwriting id_ed25519
  - copy ssh key to server on custom port
category: ssh
difficulty: intermediate
platforms: [ unix ]
commands: [ ssh-keygen, ssh-copy-id, ssh ]
relatedTasks: [ how-copy-files-over-ssh, how-create-ssh-port-forwarding-tunnel, how-sync-folders-incrementally, how-set-permissions-files-vs-folders ]
status: draft
---

## Short answer
Generate an Ed25519 key pair with `ssh-keygen -t ed25519`, install the public key on the server with `ssh-copy-id`, and verify key-based login with `ssh -o PasswordAuthentication=no`.

```bash
ssh-keygen -t ed25519 -C "alex@laptop" && ssh-copy-id -i ~/.ssh/id_ed25519.pub user@203.0.113.10
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check existing keys first so you do not accidentally overwrite a key you already use:
   ```bash
   ls -la ~/.ssh
   ```
   > Lists any existing keys (such as `id_ed25519` or `id_rsa`) so you can choose a distinct filename with `-f` if one already exists.

2. Generate a modern Ed25519 SSH key pair (set a passphrase when prompted to protect the private key at rest):
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_server -C "alex@laptop"
   ```
   > Creates two files: `~/.ssh/id_ed25519_server` (private key, mode `600`, never share) and `~/.ssh/id_ed25519_server.pub` (public key).

3. Copy the public key to the remote server's `~/.ssh/authorized_keys` with strict permissions set automatically:
   ```bash
   ssh-copy-id -i ~/.ssh/id_ed25519_server.pub user@203.0.113.10
   ```
   > Prompts once for your remote password, appends your public key safely, and prints `Number of key(s) added: 1`.

4. Test key-only authentication without falling back to a password:
   ```bash
   ssh -i ~/.ssh/id_ed25519_server -o PasswordAuthentication=no user@203.0.113.10
   ```
   > Logs you straight into the remote shell using your key (prompting only for your local key passphrase if you set one).

#### Variations
- Copy a key to a server listening on a custom SSH port: `ssh-copy-id -p 2222 -i ~/.ssh/id_ed25519_server.pub user@203.0.113.10`
- Copy the public key manually if `ssh-copy-id` is unavailable on your client: `cat ~/.ssh/id_ed25519_server.pub | ssh user@203.0.113.10 'umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'`
- Load a passphrase-protected key into `ssh-agent` so you only unlock it once per session: `eval "$(ssh-agent -s)" && ssh-add ~/.ssh/id_ed25519_server` (on macOS, use `ssh-add --apple-use-keychain ~/.ssh/id_ed25519_server`)
- Generate a 4096-bit RSA key only if connecting to legacy devices that reject Ed25519: `ssh-keygen -t rsa -b 4096 -f ~/.ssh/id_rsa_legacy`

## How it works
`ssh-keygen` creates an asymmetric cryptographic key pair. `ssh-copy-id` appends the public key (`.pub`) to the remote user's `~/.ssh/authorized_keys` and fixes directory/file permissions. During login, the server challenges your SSH client to prove possession of the matching private key without the private key ever crossing the network.

## Common mistakes
- **Linux and macOS:** Copying or pasting the *private* key (`id_ed25519_server`) instead of the `.pub` file—**warning:** anyone who obtains your private key can log in as you. If a private key is ever exposed, remove its `.pub` line from every remote `authorized_keys` immediately and generate a new pair.
- **Linux and macOS:** Letting `ssh-keygen` overwrite an existing `~/.ssh/id_ed25519`—**warning:** overwriting your old private key permanently revokes your access to servers and Git hosts that only trust the old key. Always check `ls -la ~/.ssh` first and pass `-f` for new keys.
- **Linux and macOS:** SSH silently refusing key login after manual setup because remote permissions are too open; `sshd` requires `chmod 700 ~/.ssh` and `chmod 600 ~/.ssh/authorized_keys` on the remote host (and your home directory must not be group/world-writable).

## See also
- [ssh-keygen](/command/ssh-keygen)
- [ssh-copy-id](/command/ssh-copy-id)
- [ssh](/command/ssh)
- [How do I securely copy files or folders between my machine and a remote Linux server?](/how/how-copy-files-over-ssh)
- [How do I securely access a private database or web UI on a remote server through an SSH tunnel?](/how/how-create-ssh-port-forwarding-tunnel)

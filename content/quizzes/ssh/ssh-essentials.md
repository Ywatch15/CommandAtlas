---
title: SSH essentials quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command generates a modern Ed25519 SSH key pair?
    options: ["ssh-keygen -t ed25519", "ssh-add -t ed25519", "ssh-copy-id -t ed25519", "ssh -t ed25519"]
    answer: 0
    explain: "`ssh-keygen -t ed25519` creates a new public/private Ed25519 key pair. `ssh-add` loads an existing key into your agent."
    commandRef: ssh-keygen
  - id: q2
    type: mcq
    prompt: Which command installs your public key into a remote server's `~/.ssh/authorized_keys` file?
    options: ["ssh-copy-id user@server", "ssh-keyscan user@server", "ssh-agent user@server", "sshd user@server"]
    answer: 0
    explain: "`ssh-copy-id` appends your public key to the remote `authorized_keys` file with proper permissions. `ssh-keyscan` fetches remote host keys instead."
    commandRef: ssh-copy-id
  - id: q3
    type: mcq
    prompt: Which flag connects to a non-default SSH port `2222`?
    options: ["ssh -P 2222 user@host", "ssh -p 2222 user@host", "ssh -L 2222 user@host", "ssh -i 2222 user@host"]
    answer: 1
    explain: "`ssh` uses lowercase `-p` for the remote port (uppercase `-P` is used by `scp`). `-i` specifies an identity key file."
    commandRef: ssh
  - id: q4
    type: mcq
    prompt: Which flag copies a file recursively using `scp`?
    options: ["scp -r ./dist user@host:/var/www/", "scp -p ./dist user@host:/var/www/", "scp -i ./dist user@host:/var/www/", "scp -L ./dist user@host:/var/www/"]
    answer: 0
    explain: "`-r` enables recursive directory copy in `scp`. `-p` preserves modification times and modes instead."
    commandRef: scp
  - id: q5
    type: mcq
    prompt: Which flag creates a local port forward so `localhost:5432` tunnels through `bastion` to `db.internal:5432`?
    options: ["ssh -L 5432:db.internal:5432 bastion", "ssh -R 5432:db.internal:5432 bastion", "ssh -D 5432 bastion", "ssh -J 5432 bastion"]
    answer: 0
    explain: "`-L` sets up local port forwarding from your machine to the remote destination through the SSH server. `-R` forwards from remote back to local."
    commandRef: ssh
  - id: q6
    type: multi
    prompt: Which two tools work together to cache unlocked SSH private keys in memory for your session?
    options:
      - "`ssh-agent`"
      - "`ssh-add`"
      - "`ssh-keyscan`"
      - "`sshd`"
    answer: [0, 1]
    explain: "`ssh-agent` holds decrypted private keys in memory and `ssh-add` loads keys into that agent. `sshd` is the SSH server daemon."
    commandRef: ssh-agent
  - id: q7
    type: mcq
    prompt: Which tool opens an interactive encrypted file transfer shell over SSH?
    options: ["sftp user@host", "ssh-keyscan user@host", "autossh user@host", "ssh-add user@host"]
    answer: 0
    explain: "`sftp` starts an interactive SSH file transfer session supporting `get`, `put`, and `ls`. `autossh` monitors and restarts dropped SSH tunnels."
    commandRef: sftp
  - id: q8
    type: mcq
    prompt: Which tool automatically restarts an SSH tunnel when the network drops?
    options: ["autossh", "ssh-keygen", "ssh-copy-id", "sshd"]
    answer: 0
    explain: "`autossh` supervises an SSH connection and reconnects automatically if it exits unexpectedly. `ssh-keygen` only generates keys."
    commandRef: autossh
  - id: q9
    type: fix
    prompt: Which command is wrong when passing an SSH port `2222` to `scp`?
    options: ["scp -P 2222 file.txt user@host:~/", "scp -p 2222 file.txt user@host:~/", "scp -P2222 file.txt user@host:~/", "scp -r -P 2222 dir user@host:~/"]
    answer: 1
    explain: "`scp` requires uppercase `-P` for the port number; lowercase `-p` preserves file timestamps and modes and treats `2222` as a filename."
    commandRef: scp
  - id: q10
    type: mcq
    prompt: Which daemon runs on a remote Linux server to accept incoming SSH connections?
    options: ["sshd", "ssh-agent", "ssh-keyscan", "sftp"]
    answer: 0
    explain: "`sshd` is the OpenSSH server daemon listening for client logins. `ssh-agent` is a client-side key caching helper."
    commandRef: sshd
status: draft
---

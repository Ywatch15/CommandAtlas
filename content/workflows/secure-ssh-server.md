---
slug: secure-ssh-server
title: Secure an SSH Server
category: ssh
difficulty: advanced
tags: [ssh, security, hardening, firewall, sshd]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: ssh-keygen
    note: Generate an Ed25519 key pair on your local workstation before touching server settings.
  - command: ssh-copy-id
    note: Install your public key on the server and confirm key-only login works in a second terminal.
  - command: sshd
    note: Harden SSH server config in a drop-in file and validate syntax with sshd -t before reloading.
  - command: ufw
    note: Restrict incoming traffic with a default-deny firewall while explicitly allowing SSH.
  - command: systemctl
    note: Reload the SSH service cleanly without dropping your current administrative session.
relatedWorkflows: [set-up-passwordless-ssh, open-and-verify-a-firewall-port, grant-limited-admin-access]
status: draft
---

## Overview
A freshly provisioned server with password-based root SSH login exposed to the internet attracts automated brute-force attacks within minutes. This workflow sets up key-based authentication first, disables root and password logins safely after syntax validation, and locks down the host firewall without locking you out. Targets Ubuntu/Debian Linux servers (for RHEL/Fedora, substitute `firewall-cmd` for `ufw` and `sshd` for `ssh` in `systemctl`); requires `sudo` access on the server and an SSH client on your local machine.

## Workflow Execution

### Step 1: Generate a dedicated Ed25519 key pair locally with `ssh-keygen`
```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_prod -C "admin@workstation"
```
Run this on your *local* machine. Creates an Ed25519 private key (`id_ed25519_prod`) protected by a passphrase and a matching public key (`id_ed25519_prod.pub`).

Generating and verifying a working SSH key before touching `/etc/ssh/sshd_config` is mandatory—disabling passwords first without an active key locks you out immediately.

### Step 2: Install your public key and test key-only login with `ssh-copy-id`
```bash
ssh-copy-id -i ~/.ssh/id_ed25519_prod.pub alex@203.0.113.10
ssh -i ~/.ssh/id_ed25519_prod -o PasswordAuthentication=no alex@203.0.113.10 'whoami'
```
Appends your `.pub` key to the remote user's `~/.ssh/authorized_keys` with strict permissions, then verifies that key-only authentication works without falling back to a password (`whoami` prints `alex`). Ensure `alex` has working `sudo` access before disabling root login.

Testing with `-o PasswordAuthentication=no` simulates the hardened server state while password login is still available as a safety net.

### Step 3: Harden and validate server configuration with `sshd`
```bash
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
EOF
sudo sshd -t
```
**Warning:** Keep your current SSH session open throughout Steps 3 to 5 so you can revert changes if anything goes wrong.

Writes a drop-in hardening file that disables direct root login and password authentication, then runs `sudo sshd -t` to validate the full effective configuration. `sshd -t` prints nothing and exits `0` when valid, or prints the exact line number of any typo.

Validating with `sshd -t` before reloading prevents a broken configuration file from stopping `sshd` from accepting new connections.

### Step 4: Allow SSH and enable the firewall with `ufw`
```bash
sudo ufw allow OpenSSH && sudo ufw default deny incoming && sudo ufw default allow outgoing && sudo ufw enable && sudo ufw status verbose
```
**Warning:** Always run `sudo ufw allow OpenSSH` (or `sudo ufw allow 2222/tcp` if using a custom port) *before* `sudo ufw enable`, or you will cut off SSH access immediately.

Adds the SSH allow rule, sets a default-deny policy for unsolicited inbound connections, enables the firewall, and prints the active ruleset.

Configuring the firewall ensures only SSH and explicitly permitted application ports remain reachable from the network.

### Step 5: Reload the SSH daemon and verify in a new terminal with `systemctl`
```bash
sudo systemctl reload ssh && sudo systemctl is-active ssh
```
Reloads `sshd` configuration cleanly (`systemctl reload sshd` on RHEL/Fedora) without terminating your existing SSH session and prints `active`. Before closing your current terminal, open a *second* terminal window and verify both that key login succeeds (`ssh -i ~/.ssh/id_ed25519_prod alex@203.0.113.10`) and that password-only login is rejected (`ssh -o PubkeyAuthentication=no alex@203.0.113.10`).

Testing in a second terminal while keeping your original admin session open guarantees you can undo any mistake immediately instead of needing out-of-band console recovery.

## References
- [ssh-keygen command reference](/command/ssh-keygen)
- [ssh-copy-id command reference](/command/ssh-copy-id)
- [sshd command reference](/command/sshd)
- [ufw command reference](/command/ufw)
- [systemctl command reference](/command/systemctl)

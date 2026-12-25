---
title: Security Basics
audience: student
level: Beginner
estimatedWeeks: 8
icon: shield
summary: Permissions, keys, certificates, firewalls and log review for every engineer.
status: draft
outcomes:
  - You can assign least-privilege file modes and stop using chmod 777.
  - You can configure passwordless SSH keys with strict key permissions.
  - You can verify TLS certificates, open only required ports, and lock critical
    files.
  - You can audit SUID files, sudo rules, and service logs for suspicious
    activity.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: whoami-groups
    title: Users, groups and identity
    milestone: foundations
    minutes: 25
    requires: []
    summary: Verify active user ID and group memberships.
    why: Access decisions start with who is running a tool.
    items:
      - type: command
        ref: whoami
        title: whoami
      - type: command
        ref: su
        title: su
      - type: task
        ref: how-check-who-am-i-and-groups
        title: check who am i and groups
  - id: perms-core
    title: Read and set rwx modes
    milestone: foundations
    minutes: 35
    requires: []
    summary: Use symbolic and numeric chmod cleanly.
    why: "Excessive permissions are the #1 beginner mistake."
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: visual
        ref: chmod-644
        title: chmod 644
      - type: visual
        ref: chmod-755
        title: chmod 755
      - type: task
        ref: how-use-symbolic-vs-numeric-permissions
        title: use symbolic vs numeric permissions
  - id: no-777
    title: Stop using chmod 777
    milestone: foundations
    minutes: 30
    requires:
      - perms-core
    summary: Diagnose real failures instead of opening all bits.
    why: 777 lets any local process tamper with your files.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: visual
        ref: chmod-600
        title: chmod 600
      - type: task
        ref: how-stop-using-chmod-777-safely
        title: stop using chmod 777 safely
      - type: error
        ref: err-permission-denied
        title: permission denied
  - id: umask-defaults
    title: Safe default file masks
    milestone: core
    minutes: 30
    requires:
      - perms-core
    summary: Predict permissions on newly created files.
    why: Good defaults prevent leaking secrets on creation.
    items:
      - type: command
        ref: umask
        title: umask
      - type: visual
        ref: umask-022
        title: umask 022
      - type: task
        ref: how-check-and-change-umask
        title: check and change umask
  - id: ownership
    title: Owners, groups and ACLs
    milestone: core
    minutes: 40
    requires:
      - whoami-groups
    summary: Change ownership and delegate fine-grained access.
    why: Shared dirs stay safe when ownership is explicit.
    items:
      - type: command
        ref: chown
        title: chown
      - type: command
        ref: chgrp
        title: chgrp
      - type: command
        ref: setfacl
        title: setfacl
      - type: command
        ref: getfacl
        title: getfacl
  - id: sudo-safe
    title: Safe sudo administration
    milestone: core
    minutes: 40
    requires:
      - whoami-groups
    summary: Edit sudoers safely and avoid root shells.
    why: Single sudo commands reduce blast radius.
    items:
      - type: command
        ref: sudo
        title: sudo
      - type: command
        ref: visudo
        title: visudo
      - type: task
        ref: how-edit-sudo-permissions-safely
        title: edit sudo permissions safely
      - type: workflow
        ref: grant-limited-admin-access
        title: grant limited admin access
  - id: ssh-keys
    title: SSH keys and permissions
    milestone: core
    minutes: 45
    requires:
      - no-777
    summary: Generate Ed25519 keys and fix open key modes.
    why: SSH refuses private keys readable by others.
    items:
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: command
        ref: ssh-copy-id
        title: ssh-copy-id
      - type: command
        ref: ssh-agent
        title: ssh-agent
      - type: task
        ref: how-fix-ssh-key-permissions-too-open
        title: fix ssh key permissions too open
  - id: ssh-hard
    title: Harden SSH access
    milestone: practitioner
    minutes: 45
    requires:
      - ssh-keys
    summary: Disable weak logins and verify server config.
    why: SSH is probed constantly on public hosts.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: sshd
        title: sshd
      - type: error
        ref: err-ssh-permission-denied-publickey
        title: ssh permission denied publickey
      - type: workflow
        ref: secure-ssh-server
        title: secure ssh server
  - id: tls-check
    title: Verify TLS certificates
    milestone: practitioner
    minutes: 35
    requires:
      - whoami-groups
    summary: Inspect remote chains, SANs, and expiry dates.
    why: Never ignore TLS warnings on production APIs.
    items:
      - type: command
        ref: openssl
        title: openssl
      - type: command
        ref: curl
        title: curl
      - type: task
        ref: how-check-ssl-certificate-expiry
        title: check ssl certificate expiry
  - id: fw-basics
    title: Limit exposed ports
    milestone: practitioner
    minutes: 40
    requires:
      - perms-core
    summary: Audit listening sockets and enable ufw.
    why: Only expose ports a service genuinely needs.
    items:
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: ufw
        title: ufw
      - type: command
        ref: firewall-cmd
        title: firewall-cmd
      - type: workflow
        ref: open-and-verify-a-firewall-port
        title: open and verify a firewall port
  - id: immutable
    title: Lock critical config files
    milestone: practitioner
    minutes: 35
    requires:
      - ownership
    summary: Set immutable and append-only inode flags.
    why: Protect vital configs and logs from tampering.
    items:
      - type: command
        ref: chattr
        title: chattr
      - type: command
        ref: lsattr
        title: lsattr
      - type: task
        ref: how-make-log-file-append-only
        title: make log file append only
      - type: error
        ref: err-perm-cannot-delete-immutable
        title: perm cannot delete immutable
  - id: suid-audit
    title: Audit SUID and writable paths
    milestone: advanced
    minutes: 45
    requires:
      - sudo-safe
    summary: Spot risky elevated binaries and world-writable dirs.
    why: SUID misconfigurations enable privilege escalation.
    items:
      - type: command
        ref: setuid
        title: setuid
      - type: command
        ref: setgid
        title: setgid
      - type: command
        ref: sticky-bit
        title: sticky-bit
      - type: task
        ref: how-audit-suid-and-world-writable-paths
        title: audit suid and world writable paths
  - id: log-review
    title: Review service and auth logs
    milestone: advanced
    minutes: 40
    requires:
      - ssh-hard
    summary: Inspect recent journal entries for failures.
    why: Logs reveal brute-force attempts and crashes.
    items:
      - type: command
        ref: journalctl
        title: journalctl
      - type: command
        ref: grep
        title: grep
      - type: workflow
        ref: analyze-web-server-logs
        title: analyze web server logs
  - id: lockdown-all
    title: System lockdown checklist
    milestone: advanced
    minutes: 45
    requires:
      - immutable
      - suid-audit
    summary: Combine flags, permissions, and SSH hygiene.
    why: Defense in depth catches single-layer slips.
    items:
      - type: command
        ref: chattr
        title: chattr
      - type: command
        ref: chmod
        title: chmod
      - type: command
        ref: sshd
        title: sshd
      - type: workflow
        ref: lock-down-sensitive-files
        title: lock down sensitive files
---

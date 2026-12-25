---
title: Linux Administrator
audience: professional
level: Beginner to advanced
estimatedWeeks: 14
icon: cpu
summary: "Run Linux servers with confidence: users, storage, services,
  networking, firewalls, backups and hardening."
status: draft
outcomes:
  - You can manage users, permissions, sudo and ACLs.
  - You can add, mount and repair storage safely.
  - You can run, monitor and troubleshoot services.
  - You can configure firewalls and harden SSH.
  - You can schedule backups and rotate logs.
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
  - id: fs-nav
    title: Filesystem navigation
    milestone: foundations
    minutes: 30
    requires: []
    summary: List, change, tree and find.
    why: Everything in Linux is a file in a tree.
    items:
      - type: command
        ref: ls
        title: ls
      - type: command
        ref: cd
        title: cd
      - type: command
        ref: tree
        title: tree
      - type: command
        ref: find
        title: find
      - type: task
        ref: how-find-files-by-name
        title: Find files by name
      - type: task
        ref: how-list-files-including-hidden
        title: List files including hidden
      - type: practice
        ref: navigate-the-filesystem
        title: "Practice: filesystem drill"
  - id: users-perms
    title: Users and permissions
    milestone: foundations
    minutes: 45
    requires:
      - fs-nav
    summary: Owners, groups, modes and umask.
    why: Permissions are your first security boundary.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: command
        ref: chown
        title: chown
      - type: command
        ref: umask
        title: umask
      - type: task
        ref: how-check-and-change-umask
        title: Check and change umask
      - type: task
        ref: how-change-owner-and-group-recursively
        title: Change owner and group recursively
      - type: error
        ref: err-permission-denied
        title: Permission denied
      - type: visual
        ref: permission-bits
        title: Permission bits visualizer
  - id: text-tools
    title: Text processing
    milestone: foundations
    minutes: 40
    requires:
      - fs-nav
    summary: grep, sed, awk and cut for log work.
    why: Admins read more text than anything else.
    items:
      - type: command
        ref: grep
        title: grep
      - type: command
        ref: sed
        title: sed
      - type: command
        ref: awk
        title: awk
      - type: command
        ref: cut
        title: cut
      - type: task
        ref: how-find-and-replace-text-in-files
        title: Find and replace text in files
      - type: task
        ref: how-search-text-inside-files
        title: Search text inside files
  - id: pkg-mgmt
    title: Package management
    milestone: foundations
    minutes: 40
    requires:
      - users-perms
    summary: Install, update and remove software.
    why: Patching is half the job.
    items:
      - type: command
        ref: apt
        title: apt
      - type: command
        ref: dnf
        title: dnf
      - type: command
        ref: dpkg
        title: dpkg
      - type: command
        ref: rpm
        title: rpm
      - type: command
        ref: snap
        title: snap
      - type: workflow
        ref: update-and-clean-up-software
        title: Update and clean up software
  - id: processes
    title: Process control
    milestone: core
    minutes: 50
    requires:
      - text-tools
    summary: Inspect, prioritise and stop processes.
    why: Taming runaway processes keeps servers responsive.
    items:
      - type: command
        ref: ps
        title: ps
      - type: command
        ref: top
        title: top
      - type: command
        ref: htop
        title: htop
      - type: command
        ref: kill
        title: kill
      - type: task
        ref: how-kill-a-process
        title: Kill a process
      - type: task
        ref: how-find-program-pid-by-name
        title: Find program pid by name
      - type: workflow
        ref: stop-a-runaway-process
        title: Stop a runaway process
  - id: systemd
    title: Services and journals
    milestone: core
    minutes: 50
    requires:
      - processes
    summary: Manage units and read journald.
    why: Services are how Linux keeps software running.
    items:
      - type: command
        ref: systemctl
        title: systemctl
      - type: command
        ref: journalctl
        title: journalctl
      - type: task
        ref: how-check-and-restart-systemd-service
        title: Check and restart systemd service
      - type: task
        ref: how-read-systemd-service-logs
        title: Read systemd service logs
      - type: workflow
        ref: investigate-service-failure
        title: Investigate service failure
  - id: disks
    title: Disks and space
    milestone: core
    minutes: 55
    requires:
      - users-perms
    summary: See devices, partitions and usage.
    why: '"Disk full" is the classic 3 a.m. page.'
    items:
      - type: command
        ref: lsblk
        title: lsblk
      - type: command
        ref: df
        title: df
      - type: command
        ref: du
        title: du
      - type: command
        ref: fdisk
        title: fdisk
      - type: task
        ref: how-list-block-devices-and-partitions
        title: List block devices and partitions
      - type: task
        ref: how-see-disk-space
        title: See disk space
      - type: workflow
        ref: free-up-disk-space
        title: Free up disk space
  - id: mounts-fs
    title: Filesystems and mounts
    milestone: core
    minutes: 60
    requires:
      - disks
    summary: Format, mount and persist volumes in fstab.
    why: Adding storage safely avoids data loss.
    items:
      - type: command
        ref: mount
        title: mount
      - type: command
        ref: umount
        title: umount
      - type: command
        ref: mkfs
        title: mkfs
      - type: task
        ref: how-configure-persistent-mount-in-fstab
        title: Configure persistent mount in fstab
      - type: workflow
        ref: mount-a-new-disk
        title: Mount a new disk
      - type: error
        ref: err-fs-wrong-fs-type-bad-superblock
        title: Fs wrong fs type bad superblock
      - type: error
        ref: err-fs-device-or-resource-busy
        title: Fs device or resource busy
  - id: sudo-acl
    title: sudo and ACLs
    milestone: core
    minutes: 55
    requires:
      - users-perms
    summary: Delegate access precisely.
    why: Shared folders and limited admin rights need more than chmod.
    items:
      - type: command
        ref: sudo
        title: sudo
      - type: command
        ref: visudo
        title: visudo
      - type: command
        ref: setfacl
        title: setfacl
      - type: command
        ref: getfacl
        title: getfacl
      - type: task
        ref: how-edit-sudo-permissions-safely
        title: Edit sudo permissions safely
      - type: task
        ref: how-manage-posix-acls-on-folder
        title: Manage posix acls on folder
      - type: workflow
        ref: share-a-folder-with-a-team
        title: Share a folder with a team
  - id: network-basics
    title: Network basics
    milestone: practitioner
    minutes: 55
    requires:
      - processes
    summary: Addresses, sockets and DNS.
    why: You cannot administer what you cannot reach.
    items:
      - type: command
        ref: ip
        title: ip
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: ping
        title: ping
      - type: command
        ref: dig
        title: dig
      - type: task
        ref: how-check-ip-address-and-interfaces
        title: Check ip address and interfaces
      - type: task
        ref: how-find-what-is-using-a-port
        title: Find what is using a port
      - type: workflow
        ref: diagnose-no-internet
        title: Diagnose no internet
  - id: firewall
    title: Firewalls
    milestone: practitioner
    minutes: 50
    requires:
      - network-basics
    summary: Open and verify ports with ufw, firewalld and iptables.
    why: Only expose what you intend to.
    items:
      - type: command
        ref: ufw
        title: ufw
      - type: command
        ref: firewall-cmd
        title: firewall-cmd
      - type: command
        ref: iptables
        title: iptables
      - type: task
        ref: how-check-and-open-firewall-ports
        title: Check and open firewall ports
      - type: workflow
        ref: open-and-verify-a-firewall-port
        title: Open and verify a firewall port
      - type: builder
        ref: ufw-rule-builder
        title: Firewall rule builder
  - id: ssh-hardening
    title: SSH server hardening
    milestone: practitioner
    minutes: 55
    requires:
      - sudo-acl
      - network-basics
    summary: Keys only, sane config, no surprises.
    why: SSH is the most attacked service you run.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: sshd
        title: sshd
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: task
        ref: how-fix-ssh-key-permissions-too-open
        title: Fix ssh key permissions too open
      - type: error
        ref: err-ssh-permission-denied-publickey
        title: Ssh permission denied publickey
      - type: workflow
        ref: secure-ssh-server
        title: Secure ssh server
  - id: cron-backups
    title: Scheduling and backups
    milestone: practitioner
    minutes: 50
    requires:
      - text-tools
      - disks
    summary: Cron jobs, tar archives and log rotation.
    why: Backups that run themselves are the only backups that exist.
    items:
      - type: command
        ref: cron
        title: cron
      - type: command
        ref: crontab
        title: crontab
      - type: command
        ref: tar
        title: tar
      - type: task
        ref: how-schedule-recurring-job-with-cron
        title: Schedule recurring job with cron
      - type: workflow
        ref: schedule-a-recurring-backup
        title: Schedule a recurring backup
      - type: workflow
        ref: archive-and-rotate-logs
        title: Archive and rotate logs
      - type: builder
        ref: cron-expression
        title: Cron expression builder
  - id: perf
    title: Performance triage
    milestone: practitioner
    minutes: 60
    requires:
      - systemd
    summary: CPU, memory and I/O in minutes.
    why: A methodical check beats guessing.
    items:
      - type: command
        ref: vmstat
        title: vmstat
      - type: command
        ref: iostat
        title: iostat
      - type: command
        ref: sar
        title: sar
      - type: command
        ref: free
        title: free
      - type: task
        ref: how-find-whats-eating-memory
        title: Find whats eating memory
      - type: workflow
        ref: troubleshoot-slow-server
        title: Troubleshoot slow server
  - id: kernel
    title: Kernel parameters and modules
    milestone: advanced
    minutes: 60
    requires:
      - perf
    summary: sysctl, modules and kernel logs.
    why: Tuning and driver issues live in the kernel.
    items:
      - type: command
        ref: sysctl
        title: sysctl
      - type: command
        ref: lsmod
        title: lsmod
      - type: command
        ref: modprobe
        title: modprobe
      - type: command
        ref: dmesg
        title: dmesg
      - type: task
        ref: how-inspect-kernel-parameters-with-sysctl
        title: Inspect kernel parameters with sysctl
      - type: task
        ref: how-check-if-oom-killer-stopped-a-program
        title: Check if oom killer stopped a program
  - id: fs-repair
    title: Repair and recover filesystems
    milestone: advanced
    minutes: 65
    requires:
      - mounts-fs
    summary: Check ext4, handle read-only mounts and ghost space.
    why: Recovery skills pay off once, hugely.
    items:
      - type: command
        ref: fsck
        title: fsck
      - type: task
        ref: how-check-and-repair-ext4-filesystem
        title: Check and repair ext4 filesystem
      - type: workflow
        ref: check-and-repair-a-filesystem
        title: Check and repair a filesystem
      - type: error
        ref: err-fs-read-only-file-system
        title: Fs read only file system
      - type: task
        ref: how-reclaim-space-from-deleted-open-files
        title: Reclaim space from deleted open files
      - type: task
        ref: how-fix-disk-full-but-du-shows-space
        title: Fix disk full but du shows space
  - id: traffic
    title: Packets and syscalls
    milestone: advanced
    minutes: 70
    requires:
      - firewall
    summary: Capture traffic and trace programs.
    why: Deep tools settle arguments with evidence.
    items:
      - type: command
        ref: tcpdump
        title: tcpdump
      - type: command
        ref: strace
        title: strace
      - type: command
        ref: lsof
        title: lsof
      - type: task
        ref: how-capture-live-network-packets-on-port
        title: Capture live network packets on port
      - type: workflow
        ref: capture-and-inspect-traffic
        title: Capture and inspect traffic
      - type: workflow
        ref: trace-a-slow-connection
        title: Trace a slow connection
  - id: lockdown
    title: Lock down the system
    milestone: advanced
    minutes: 60
    requires:
      - ssh-hardening
      - sudo-acl
    summary: Audit SUID files and protect critical files.
    why: Hardening closes the gaps attackers rely on.
    items:
      - type: command
        ref: chattr
        title: chattr
      - type: command
        ref: setuid
        title: setuid
      - type: task
        ref: how-audit-suid-and-world-writable-paths
        title: Audit suid and world writable paths
      - type: task
        ref: how-make-log-file-append-only
        title: Make log file append only
      - type: error
        ref: err-perm-cannot-delete-immutable
        title: Perm cannot delete immutable
      - type: workflow
        ref: lock-down-sensitive-files
        title: Lock down sensitive files
---

---
slug: open-and-verify-a-firewall-port
title: Open a Firewall Port and Verify It
category: networking
difficulty: intermediate
tags: [firewall, ufw, ports, security, networking]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: ufw
    note: Inspect active firewall rules first, ensure SSH is allowed, and open only the required port.
  - command: ss
    note: Confirm your application is actually listening on the external interface rather than localhost only.
  - command: nc
    note: Probe TCP connectivity to the newly opened port from another machine.
  - command: nmap
    note: Verify from an authorized host that only intended ports appear open externally.
relatedWorkflows: [find-what-uses-a-port, secure-ssh-server, diagnose-no-internet]
status: draft
---

## Overview
Opening a firewall port without checking existing rules can accidentally lock you out of SSH, and opening the firewall alone will not help if your app is only listening on `127.0.0.1`. This workflow safely adds a rule, confirms the local listener's bind address, and verifies external reachability. Targets Linux shells using `ufw` (on RHEL/Fedora/Rocky, use `firewall-cmd --list-all` and `firewall-cmd --add-port=8080/tcp --permanent && firewall-cmd --reload` in Step 1); requires `sudo` on the server plus `nc` and `nmap` on a test client.

## Workflow Execution

### Step 1: Inspect existing rules and open the port with `ufw`
```bash
sudo ufw status numbered && sudo ufw allow 8080/tcp
```
**Warning:** Never run `sudo ufw enable` on a remote server before confirming an SSH allow rule (`sudo ufw allow OpenSSH` or your custom SSH port) is already present, or you will lock yourself out immediately.

Lists current rules with numbers, adds an explicit TCP rule for port `8080` (use `sudo ufw allow from 203.0.113.0/24 to any port 8080 proto tcp` if only a specific IP range should reach it), and prints `Rule added`. Verify the active table again with `sudo ufw status verbose`.

### Step 2: Verify the service bind address with `ss`
```bash
sudo ss -tulpn 'sport = :8080'
```
Confirms your application is listening on `0.0.0.0:8080` or `*:8080` (all interfaces) rather than `127.0.0.1:8080`.

Checking `ss` right after `ufw` catches the most common false firewall alarm: if the service is bound only to `127.0.0.1`, external traffic will still receive `Connection refused` even when the firewall allows port `8080`.

### Step 3: Test TCP reachability from another host with `nc`
```bash
nc -vz -w 3 203.0.113.10 8080
```
Run this from a *separate* machine outside the server (not locally on the server itself). Prints `succeeded!` when the TCP 3-way handshake completes, `Connection refused` if the firewall passed traffic but nothing is listening, or times out if an upstream cloud security group or router is still blocking port `8080`.

Testing from an external host proves that both the OS firewall (`ufw`) and any cloud provider security group allow traffic end to end.

### Step 4: Verify external port exposure with `nmap`
```bash
nmap -Pn -p 22,80,443,8080 203.0.113.10
```
**Warning:** Only run `nmap` against hosts and networks you own or have explicit written authorization to scan. Unauthorized port scanning can violate acceptable-use policies or trigger intrusion alerts.

Reports each tested port as `open`, `closed`, or `filtered`. Confirm port `8080` shows `open` and no unintended administrative ports were accidentally exposed.

## References
- [ufw command reference](/command/ufw)
- [ss command reference](/command/ss)
- [nc command reference](/command/nc)
- [nmap command reference](/command/nmap)

---
slug: err-ssh-connection-timed-out
title: "ssh: connect to host <x> port <x>: Connection timed out"
tool: ssh
category: ssh
platforms: [any]
difficulty: beginner
signatures:
- "ssh: connect to host <x> port <x>: Connection timed out"
- "ssh: connect to host <x> port <x>: Operation timed out"
alsoSeenAs:
- ssh hangs and then times out
- ssh stuck waiting for response
- ec2 or cloud vm ssh operation timed out
- ssh port 22 timed out
- cannot ssh into server nothing happens
commands: [ssh, sshd]
relatedTasks: [how-connect-through-jump-host-bastion-ssh, how-connect-to-remote-computer-over-ssh, how-copy-files-between-servers]
relatedErrors: [err-ssh-connection-refused, err-ssh-no-route-to-host, err-ssh-broken-pipe]
status: draft
---

## What it means
Your SSH client sent TCP connection requests to the target host and port, waited until the timeout expired, and received no reply at all. Something along the path silently dropped your packets.

## Likely causes
1. A cloud security group, network ACL, or host firewall (`ufw`/`firewalld`) is dropping inbound port `22` from your current IP address.
2. The target server is powered off, stopped, or disconnected from the network.
3. You are targeting a private IP (`10.x.x.x`, `172.16.x.x`, `192.168.x.x`) without connecting to the required VPN or jump host.
4. Your local Wi-Fi, corporate firewall, or ISP blocks outbound port `22`.

## How to fix it

### 1. Run a quick verbose connection test with a short timeout
```bash
ssh -vvv -o ConnectTimeout=5 user@203.0.113.10
```
> Look for `Connecting to 203.0.113.10 [203.0.113.10] port 22.` hanging with no reply—this confirms packets are being dropped before reaching `sshd`.

### 2. Verify your local route and VPN state
```bash
ip route get 203.0.113.10
```
> Prints the interface and gateway your OS uses for that IP. Confirm private VPC IPs route through your VPN tunnel interface rather than your home Wi-Fi gateway.

### 3. Allow your current public IP in the firewall or cloud security group
```bash
sudo ufw status numbered
```
> On the server (via cloud serial console), verify an `ALLOW IN` rule exists for port `22/tcp`. In AWS/GCP/Azure, confirm the instance security group allows TCP `22` from your current public IP (your home IP may have changed).

### 4. Connect through a jump host if the target is in a private subnet
```bash
ssh -J user@bastion.example.com user@10.0.1.25
```
> Tunnels SSH cleanly through the public bastion to reach a private host with no direct internet route.

## Platform notes
- **macOS and BSD:** Prints `Operation timed out` instead of `Connection timed out` for the exact same failure.
- **PowerShell and cmd:** Use `Test-NetConnection -ComputerName 203.0.113.10 -Port 22` in PowerShell to test raw TCP reachability and see `TcpTestSucceeded : False`.

## Prevent it
- Restrict cloud security groups to a stable VPN or bastion IP instead of editing rules every time your ISP rotates your home IP.
- Keep out-of-band cloud console access ready before modifying `ufw` or `iptables` rules on remote servers.

## See also
- [ssh](/command/ssh)
- [sshd](/command/sshd)

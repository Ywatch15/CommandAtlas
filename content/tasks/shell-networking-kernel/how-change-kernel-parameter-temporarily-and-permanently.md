---
slug: how-change-kernel-parameter-temporarily-and-permanently
question: How do I tune a live kernel parameter with sysctl and persist it across reboots safely?
alsoAsked:
- change sysctl parameter temporarily and permanently
- persist sysctl setting in /etc/sysctl.d
- sysctl -w vs sysctl --system
- tune kernel parameter across reboots linux
- apply sysctl.conf changes safely
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [sysctl]
relatedTasks: [how-inspect-kernel-parameters-with-sysctl, how-check-kernel-inotify-watcher-limit, how-enable-ip-forwarding-in-kernel]
status: draft
---

## Short answer
Test the change live with `sudo sysctl -w <key>=<value>`, then write it to `/etc/sysctl.d/99-custom.conf` and reload with `sudo sysctl --system`.
- **Linux and macOS:** `sudo sysctl -w net.core.somaxconn=4096`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Record the current value first so you know how to revert if needed:
   ```bash
   sysctl net.core.somaxconn
   ```
   > Prints the current live value (for example `net.core.somaxconn = 4096`).
2. Apply the new value temporarily in memory with `sysctl -w`:
   ```bash
   sudo sysctl -w net.core.somaxconn=4096
   ```
   > Updates the active kernel parameter immediately without modifying files on disk (reverts on reboot).
3. Persist the setting in `/etc/sysctl.d/` and load all system sysctl files:
   ```bash
   echo "net.core.somaxconn=4096" | sudo tee /etc/sysctl.d/99-custom.conf && sudo sysctl --system
   ```
   > Writes `/etc/sysctl.d/99-custom.conf` and applies all drop-in files in lexical order, printing each applied key-value pair.
#### Variations
- Load only a single drop-in file instead of all system files: `sudo sysctl -p /etc/sysctl.d/99-custom.conf`
- On macOS, `sudo sysctl -w <key>=<value>` sets live values, while persistent settings across boots are typically configured via `/etc/sysctl.conf` or a LaunchDaemon.
#### Gotchas
- Windows has no `sysctl`; persistent Windows kernel/network parameters are configured through PowerShell cmdlets (`Set-NetTCPSetting`), `netsh`, or registry keys.

## How it works
`sysctl -w` writes directly to `/proc/sys/...` in memory, taking effect immediately until the next reboot. During boot, `systemd-sysctl` reads `/etc/sysctl.d/*.conf` and `/etc/sysctl.conf` in sorted order—using a `99-` prefix ensures your custom override runs after vendor defaults.

## Common mistakes
- **Linux and macOS:** Editing `/etc/sysctl.conf` or `/etc/sysctl.d/*.conf` without running `sudo sysctl --system` (or `sysctl -p`) and assuming the new value is already active before rebooting.
- **Linux and macOS:** Persisting aggressive memory, panic, or network settings directly into `/etc/sysctl.d/` before testing them live with `sysctl -w` first.

## See also
- [sysctl](/command/sysctl)
- [How do I view and search live tunable kernel settings like memory swappiness or TCP limits?](/how/how-inspect-kernel-parameters-with-sysctl)
- [How do I check and enable IPv4/IPv6 packet forwarding in the kernel for a router, VPN, or container host?](/how/how-enable-ip-forwarding-in-kernel)

---
slug: how-inspect-kernel-parameters-with-sysctl
question: How do I view and search live tunable kernel settings like memory swappiness or TCP limits?
alsoAsked:
- view kernel parameters with sysctl
- search sysctl settings swappiness tcp
- sysctl -a grep parameter linux
- check live kernel sysctl value
- inspect tunable kernel variables
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [sysctl]
relatedTasks: [how-change-kernel-parameter-temporarily-and-permanently, how-check-kernel-inotify-watcher-limit, how-enable-ip-forwarding-in-kernel]
status: draft
---

## Short answer
Read a specific parameter with `sysctl <key>` (or `sysctl -n <key>` for the value alone) and search all tunable parameters with `sysctl -a | grep <pattern>`.
- **Linux and macOS:** `sysctl vm.swappiness` (or `sysctl -a | grep swappiness`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Read a single live kernel parameter by key name:
   ```bash
   sysctl vm.swappiness
   ```
   > Prints `vm.swappiness = 60` (or the active value on Linux; on macOS, query macOS-specific keys such as `sysctl kern.maxfiles`).
2. Search across all exposed kernel parameters for a subsystem keyword:
   ```bash
   sysctl -a 2>/dev/null | grep -i 'somaxconn'
   ```
   > Filters the full `sysctl` key-value list to matching lines such as `net.core.somaxconn = 4096`.
#### Variations
- Print only the raw value without the key prefix (useful in scripts): `sysctl -n net.core.somaxconn`
- On Linux, inspect the corresponding virtual file directly under `/proc/sys/` (dots map to slashes, e.g. `cat /proc/sys/vm/swappiness`).
#### Gotchas
- Windows has no `sysctl` interface; Windows kernel and TCP/IP tuning uses PowerShell cmdlets (such as `Get-NetTCPSetting`), `netsh`, or registry settings under `HKLM\SYSTEM\CurrentControlSet`.

## How it works
On Linux, `sysctl` reads and writes entries exposed by the kernel under `/proc/sys/`, translating dot-separated parameter names (such as `net.ipv4.ip_forward`) into `/proc/sys/net/ipv4/ip_forward`. On macOS/BSD, `sysctl` invokes the `sysctl(3)` system call to read kernel MIB variables.

## Common mistakes
- **Linux and macOS:** Using Linux-only parameter names (`vm.swappiness`, `fs.inotify.*`) on macOS, where kernel MIB hierarchies (`kern.*`, `vm.*`, `net.*`) differ.
- **Linux and macOS:** Running `sysctl -a` without redirecting `2>/dev/null` as an unprivileged user and mistaking permission warnings on restricted keys for command failure.

## See also
- [sysctl](/command/sysctl)
- [How do I tune a live kernel parameter with sysctl and persist it across reboots safely?](/how/how-change-kernel-parameter-temporarily-and-permanently)
- [My dev server says "System limit for number of file watchers reached"—how do I check and raise the kernel inotify limit?](/how/how-check-kernel-inotify-watcher-limit)

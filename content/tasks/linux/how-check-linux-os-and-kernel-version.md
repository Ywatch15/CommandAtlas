---
slug: how-check-linux-os-and-kernel-version
question: How do I check which Linux distribution, release, and kernel version I am running?
alsoAsked:
  - check ubuntu or debian version from terminal
  - see linux kernel version and architecture
  - uname -a vs /etc/os-release
  - check if linux system is x86_64 or arm64
  - how to find linux distro name command line
  - hostnamectl check OS version linux
  - verify linux version before installing package
category: kernel
difficulty: beginner
platforms: [ unix ]
commands: [ sysctl, cat ]
relatedTasks: [ how-check-system-uptime-and-load, how-check-ram-and-swap-usage, how-check-ip-address-and-interfaces ]
status: draft
---

## Short answer
Run `cat /etc/os-release` to see your Linux distribution and version number, and `uname -srm` to check the active kernel release and CPU architecture.

```bash
cat /etc/os-release && uname -srm
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print the Linux distribution name, version number, and codename:
   ```bash
   cat /etc/os-release
   ```
   > Outputs key-value pairs such as `PRETTY_NAME="Ubuntu 24.04.1 LTS"`, `ID=ubuntu`, and `VERSION_ID="24.04"`.

2. Print the active Linux kernel release and CPU architecture:
   ```bash
   uname -srm
   ```
   > Outputs three fields: kernel name, kernel version, and hardware architecture (for example, `Linux 6.8.0-45-generic x86_64`).

3. Print all kernel and system fields together (including hostname and build timestamp):
   ```bash
   uname -a
   ```
   > Prints a single comprehensive line covering kernel name, nodename, release, build version, machine architecture, and OS.

#### Variations
- Print a clean summary of OS, kernel, architecture, and virtualization on systemd-based Linux machines: `hostnamectl`
- Check only the CPU architecture (`x86_64` vs `aarch64`): `uname -m`
- Check only the exact kernel release string (useful in package installation scripts): `uname -r`
- Check OS and kernel version on macOS (macOS has no `/etc/os-release`): `sw_vers && uname -srm`

## How it works
`uname` calls the kernel's `uname(2)` system call to report details about the currently booted Linux kernel and CPU architecture. Because the kernel itself does not know which Linux distribution packaged the userland tools around it, distributions standardize identity metadata inside `/etc/os-release`.

## Common mistakes
- **Linux and macOS:** Running `uname -a` expecting to see the distribution version (like Ubuntu 24.04 or Rocky Linux 9); `uname` reports the kernel build, not the distro release—always read `/etc/os-release` for the distribution version.
- **Linux and macOS:** Relying on `lsb_release -a` inside minimal Docker containers or Alpine Linux, where `lsb_release` is usually not installed; `/etc/os-release` is present across almost all modern Linux distros and containers.
- **Linux and macOS:** Confusing the kernel version shown by `uname -r` with a newly installed kernel package before rebooting; `uname -r` reports the *currently running* kernel until the machine reboots.

## See also
- [cat](/command/cat)
- [How do I check how long the server has been running and whether CPU load average is overloaded?](/how/how-check-system-uptime-and-load)
- [How do I check how much memory (RAM) and swap space my system is using?](/how/how-check-ram-and-swap-usage)

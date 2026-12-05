---
slug: how-check-os-and-kernel-version
question: How do I check my operating system, CPU architecture, and kernel version from the terminal?
alsoAsked:
- check linux kernel version and OS distro
- uname -a explained
- check if computer is arm64 or x86_64 architecture
- check windows version and build number in powershell
- ver and systeminfo command prompt cmd
- check macos version and darwin kernel from terminal
- see exact OS release version in terminal
category: kernel
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [uname]
relatedTasks: [how-inspect-cpu-and-hardware-details-from-kernel, how-check-kernel-boot-parameters-and-cmdline, how-list-loaded-kernel-modules-and-drivers]
status: draft
---

## Short answer
Query the kernel and OS release metadata to see exact version numbers and CPU architecture (`x86_64`/`amd64` vs `arm64`).
- **Linux and macOS:** `uname -a` (plus `cat /etc/os-release` on Linux or `sw_vers` on macOS)
- **PowerShell:** `Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture`
- **Command Prompt:** `ver` and `systeminfo | findstr /B /C:"OS Name" /C:"OS Version" /C:"System Type"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print the kernel name, hostname, kernel release, build date and CPU architecture:
   ```bash
   uname -a
   ```
   > Displays a full kernel summary (such as `Linux host 6.8.0-49-generic ... x86_64 GNU/Linux` or `Darwin Mac ... arm64`).
2. Check the exact Linux distribution name and version (Linux only):
   ```bash
   cat /etc/os-release
   ```
   > Prints `PRETTY_NAME`, `VERSION_ID`, `ID` and `VERSION_CODENAME` (for example, `Ubuntu 24.04.1 LTS`).
3. Check the macOS marketing version and build number on macOS:
   ```bash
   sw_vers
   ```
   > Prints `ProductName`, `ProductVersion` and `BuildVersion`.
#### Variations
- Print only the kernel release number (`-r`) or CPU architecture (`-m`): `uname -rm`
#### Gotchas
- On macOS, `uname -r` prints the underlying *Darwin* kernel version (such as `24.1.0`), not the macOS release version (`15.1`); use `sw_vers` for the macOS version.

### Windows PowerShell
#### Steps
1. Display Windows edition, version, build number and architecture:
   ```powershell
   Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture
   ```
   > Prints readable fields such as `Microsoft Windows 11 Pro`, `10.0.26100`, `26100` and `64-bit`.
2. Also check the exact PowerShell engine and platform version:
   ```powershell
   $PSVersionTable.PSVersion
   ```
   > Shows whether you are running Windows PowerShell 5.1 or cross-platform PowerShell 7+.
#### Gotchas
- Windows 11 still reports `Version` starting with `10.0.` (distinguished by `BuildNumber` `22000` and higher).

### Windows Command Prompt (cmd)
#### Steps
1. Print the Windows kernel/OS build version immediately:
   ```bat
   ver
   ```
   > Outputs a single line such as `Microsoft Windows [Version 10.0.26100.2314]`.
2. Print the OS edition, full version and CPU architecture (`x64-based PC` or `ARM64-based PC`):
   ```bat
   systeminfo | findstr /B /C:"OS Name" /C:"OS Version" /C:"System Type"
   ```
   > Extracts just the OS and architecture lines from `systeminfo`.
#### Gotchas
- `systeminfo` takes a few seconds to run; use `ver` and `echo %PROCESSOR_ARCHITECTURE%` when you want an instant answer.

## How it works
Unix `uname` invokes the `uname(2)` kernel system call to read compiled-in kernel strings, while `/etc/os-release` (Linux) and `sw_vers` (macOS) read user-space OS branding metadata. On Windows, `Win32_OperatingSystem`, `ver` and `systeminfo` read the NT kernel version and registry build identifiers.

## Common mistakes
- **Linux:** Running `uname -a` expecting to see the exact Ubuntu or Fedora version number; `uname` only knows the *kernel* version—read `/etc/os-release` for the distribution release.
- **macOS:** Confusing `uname -m` returning `x86_64` inside a Rosetta 2 terminal on Apple Silicon; verify native hardware with `sysctl -n hw.optional.arm64` (`1` means Apple Silicon).

## See also
- [uname](/command/uname)
- [How do I inspect my CPU cores, PCI devices, and attached USB hardware from the terminal?](/how/how-inspect-cpu-and-hardware-details-from-kernel)
- [How do I see the exact kernel boot arguments my computer started with?](/how/how-check-kernel-boot-parameters-and-cmdline)

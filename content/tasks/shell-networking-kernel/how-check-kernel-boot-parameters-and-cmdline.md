---
slug: how-check-kernel-boot-parameters-and-cmdline
question: How do I see the exact kernel boot arguments my computer started with?
alsoAsked:
- check kernel boot parameters linux
- view /proc/cmdline and dmesg command line
- see kernel boot flags grub
- check current boot arguments linux
- dmesg command line kernel boot options
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [dmesg]
relatedTasks: [how-check-kernel-logs-for-hardware-or-usb-errors, how-load-or-unload-kernel-module-safely]
status: draft
---

## Short answer
Inspect `/proc/cmdline` or search `dmesg` for `Command line:` to see the exact parameters passed to the kernel by the bootloader.
- **Linux and macOS:** `cat /proc/cmdline` (or `sudo dmesg | grep -i "Command line:"`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Read the kernel's active boot command line from `/proc/cmdline`:
   ```bash
   cat /proc/cmdline
   ```
   > Prints the exact space-separated boot arguments (such as `BOOT_IMAGE=... root=UUID=... ro quiet`) used for the current boot.
2. Or extract the early boot command-line message from the kernel ring buffer via `dmesg`:
   ```bash
   sudo dmesg | grep -i "Command line:"
   ```
   > Prints the `[    0.000000] Command line: ...` entry logged at kernel initialization.
#### Variations
- Print one kernel boot parameter per line for easier scanning: `tr ' ' '\n' < /proc/cmdline`
- On macOS, inspect NVRAM boot arguments with `nvram boot-args` instead of `/proc/cmdline`.
#### Gotchas
- Windows has no `/proc/cmdline` or `dmesg`; inspect Windows boot loader options with `bcdedit` in an elevated Command Prompt or PowerShell.

## How it works
During boot, the bootloader (such as GRUB or systemd-boot) passes a null-terminated argument string to the Linux kernel image, which logs it early to the kernel ring buffer and exposes it read-only at `/proc/cmdline`.

## Common mistakes
- **Linux and macOS:** Editing `/etc/default/grub` and assuming `/proc/cmdline` updates immediately before regenerating GRUB config (`update-grub` / `grub2-mkconfig`) and rebooting.
- **Linux and macOS:** Running `dmesg` without `sudo` on systems where `kernel.dmesg_restrict=1` blocks unprivileged ring-buffer reads; `/proc/cmdline` remains readable without root.

## See also
- [dmesg](/command/dmesg)
- [A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?](/how/how-check-kernel-logs-for-hardware-or-usb-errors)
- [How do I manually load, unload, or blacklist a faulty kernel driver module safely?](/how/how-load-or-unload-kernel-module-safely)

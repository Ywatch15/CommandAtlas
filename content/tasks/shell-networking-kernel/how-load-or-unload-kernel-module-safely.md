---
slug: how-load-or-unload-kernel-module-safely
question: How do I manually load, unload, or blacklist a faulty kernel driver module safely?
alsoAsked:
- load and unload kernel module modprobe
- blacklist faulty driver module linux
- modprobe -r remove kernel module safely
- check module dependencies before unloading lsmod
- prevent kernel module from loading at boot
category: shell-networking-kernel
difficulty: advanced
platforms: [unix]
commands: [modprobe, lsmod]
relatedTasks: [how-list-loaded-kernel-modules-and-drivers, how-check-kernel-logs-for-hardware-or-usb-errors, how-check-kernel-boot-parameters-and-cmdline]
status: draft
---

## Short answer
Inspect module usage with `lsmod`, load a module with `sudo modprobe <module>`, unload an unused module with `sudo modprobe -r <module>`, and prevent automatic loading via `/etc/modprobe.d/*.conf`.
- **Linux and macOS:** `sudo modprobe <module>` and `sudo modprobe -r <module>` (Linux)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check whether the module is loaded and whether other modules or devices depend on it:
   ```bash
   lsmod | grep -w "<module>"
   ```
   > Shows the module's size, reference count (`Used by`), and any dependent modules; a `0` reference count means no active consumer holds it open.
2. Load or unload the module safely with `modprobe`:
   ```bash
   sudo modprobe <module> && sudo modprobe -r <module>
   ```
   > Resolves module dependencies automatically when loading (`modprobe`) or unloading (`modprobe -r`), exiting with status `0` on success.
3. Blacklist a faulty module so udev/boot does not auto-load it, then update initramfs if needed:
   ```bash
   printf 'blacklist %s\ninstall %s /bin/false\n' "<module>" "<module>" | sudo tee /etc/modprobe.d/blacklist-<module>.conf
   ```
   > Prevents both automatic alias loading (`blacklist`) and explicit dependency loading (`install ... /bin/false`).
#### Variations
- Dry-run `modprobe` with `--dry-run -v` (`sudo modprobe --dry-run -v <module>`) to see what actions and dependencies `modprobe` would execute without changing kernel state.
- On macOS, kernel extensions are managed via `kextload` / `kextunload` or DriverKit system extensions rather than Linux `modprobe`.
#### Gotchas
- Windows has no `modprobe` or `/etc/modprobe.d/`; Windows kernel drivers are managed via `pnputil`, `sc`, or Device Manager.

## How it works
`modprobe` reads `/lib/modules/$(uname -r)/modules.dep` and `/etc/modprobe.d/*.conf` to resolve module dependencies and options before invoking `init_module` or `delete_module` syscalls. Using `install <module> /bin/false` blocks even indirect loads triggered as a dependency of another module.

## Common mistakes
- **Linux and macOS:** Unloading (`modprobe -r`) a storage, filesystem, or network driver that currently hosts your root filesystem or active SSH connection, immediately cutting off access or crashing the system.
- **Linux and macOS:** Adding only `blacklist <module>` without `install <module> /bin/false` when another module pulls it in as a hard dependency.

## See also
- [modprobe](/command/modprobe)
- [lsmod](/command/lsmod)
- [How do I see which kernel modules or device drivers are currently loaded and inspect details about one?](/how/how-list-loaded-kernel-modules-and-drivers)
- [A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?](/how/how-check-kernel-logs-for-hardware-or-usb-errors)

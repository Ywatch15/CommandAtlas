---
slug: how-list-loaded-kernel-modules-and-drivers
question: How do I see which kernel modules or device drivers are currently loaded and inspect details about one?
alsoAsked:
- list loaded kernel modules lsmod
- inspect driver details with modinfo
- check loaded drivers in powershell
- driverquery command prompt windows
- see active kernel drivers on my computer
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [lsmod, modinfo]
relatedTasks: [how-load-or-unload-kernel-module-safely, how-check-kernel-logs-for-hardware-or-usb-errors]
status: draft
---

## Short answer
List currently loaded kernel modules or drivers and query details for a specific module name.
- **Linux and macOS:** `lsmod` and `modinfo <module-name>` (Linux; `kextstat` on macOS)
- **PowerShell:** `Get-CimInstance -ClassName Win32_SystemDriver | Where-Object { $_.State -eq "Running" } | Select-Object Name, DisplayName, PathName`
- **Command Prompt:** `driverquery /v`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List all currently loaded Linux kernel modules:
   ```bash
   lsmod
   ```
   > Prints `Module`, `Size` (in bytes), and `Used by` reference counts/dependent modules from `/proc/modules`.
2. Inspect metadata, file path, parameters, and dependencies for a specific module:
   ```bash
   modinfo ext4
   ```
   > Prints `filename`, `description`, `license`, `depends`, `vermagic`, and configurable `parm` options for the `ext4` module.
#### Variations
- Filter `lsmod` for a specific subsystem or driver: `lsmod | grep -i nvme`
- On macOS, list loaded kernel extensions with `kextstat` instead of `lsmod`.
#### Gotchas
- Built-in kernel drivers compiled directly into `vmlinuz` (`=y`) do not appear in `lsmod` (though `modinfo` can still show built-in info via `modules.builtin`).

### Windows PowerShell
#### Steps
1. List active kernel and filesystem drivers via CIM:
   ```powershell
   Get-CimInstance -ClassName Win32_SystemDriver | Where-Object { $_.State -eq "Running" } | Select-Object Name, DisplayName, StartMode, PathName
   ```
   > Displays running driver names, display names, start modes, and `.sys` binary paths.
2. Inspect details for a single driver by name:
   ```powershell
   Get-CimInstance -ClassName Win32_SystemDriver -Filter "Name = 'tcpip'" | Format-List *
   ```
   > Prints all properties of the `tcpip` system driver.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Win32_SystemDriver` is a Windows CIM class.
- Inspect installed third-party driver packages with `Get-WindowsDriver -Online` (requires running PowerShell as Administrator).
#### Gotchas
- `Get-WindowsDriver -Online` requires an elevated Administrator session, whereas `Get-CimInstance Win32_SystemDriver` works for standard read queries.

### Windows Command Prompt (cmd)
#### Steps
1. List installed and running drivers with verbose status and path details:
   ```bat
   driverquery /v
   ```
   > Prints `Module Name`, `Display Name`, `Driver Type`, `Start Mode`, `State` (`Running` or `Stopped`), and `Path`.
2. Filter the output for running drivers or a specific driver name:
   ```bat
   driverquery /v | findstr Running
   ```
   > Displays only driver rows whose state is `Running`.
#### Variations
- Output in table or CSV format: `driverquery /fo csv /v`
- Show digital signature status for drivers: `driverquery /si`
#### Gotchas
- `driverquery` lists both stopped and running drivers unless you filter by `Running`.

## How it works
On Linux, loadable kernel modules (`.ko` files) dynamically extend kernel functionality and expose active state in `/proc/modules`, which `lsmod` formats while `modinfo` reads ELF `.modinfo` sections from module files under `/lib/modules/$(uname -r)`. Windows exposes kernel driver service objects through the Service Control Manager and CIM/WMI (`Win32_SystemDriver`).

## Common mistakes
- **Linux and macOS:** Assuming a driver is missing just because `lsmod` does not list it, when the driver is compiled directly into the kernel image rather than built as a loadable module.
- **Command Prompt:** Reading `driverquery` without `/v` and assuming every listed driver is currently `Running`.

## See also
- [lsmod](/command/lsmod)
- [modinfo](/command/modinfo)
- [How do I manually load, unload, or blacklist a faulty kernel driver module safely?](/how/how-load-or-unload-kernel-module-safely)
- [A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?](/how/how-check-kernel-logs-for-hardware-or-usb-errors)

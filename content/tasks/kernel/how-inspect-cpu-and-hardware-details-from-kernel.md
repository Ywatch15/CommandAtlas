---
slug: how-inspect-cpu-and-hardware-details-from-kernel
question: How do I inspect my CPU cores, PCI devices, and attached USB hardware from the terminal?
alsoAsked:
- check CPU model cores and threads in terminal
- lscpu lspci lsusb explained linux
- check GPU network card and USB devices from command line
- check CPU cores and USB devices in powershell
- list connected USB hardware in command prompt pnputil
- check CPU and USB hardware on macos terminal
- see if kernel detected my USB or PCIe card
category: kernel
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [lscpu, lspci, lsusb]
relatedTasks: [how-check-os-and-kernel-version, how-list-loaded-kernel-modules-and-drivers, how-check-kernel-logs-for-hardware-or-usb-errors]
status: draft
---

## Short answer
Query the kernel's CPU and bus device trees to verify hardware models, core counts and whether a PCIe or USB device was detected.
- **Linux:** `lscpu`, `lspci`, `lsusb` (**macOS:** `sysctl -n machdep.cpu.brand_string hw.ncpu` and `system_profiler SPUSBDataType`)
- **PowerShell:** `Get-CimInstance Win32_Processor` and `Get-PnpDevice -Class USB -Status OK`
- **Command Prompt:** `pnputil /enum-devices /connected /class USB`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Display CPU architecture, model name, sockets, physical cores, threads and cache sizes on Linux:
   ```bash
   lscpu
   ```
   > Prints a clean summary of CPU topology (`Architecture`, `CPU(s)`, `Core(s) per socket`, `Model name` and virtualization support).
2. List all detected PCI/PCIe devices (GPUs, NVMe controllers, Wi-Fi and Ethernet adapters) on Linux:
   ```bash
   lspci
   ```
   > Prints each PCI bus address, device class and vendor/model name (add `-k` to see which kernel driver is bound to each device).
3. List all connected USB buses and attached USB devices on Linux:
   ```bash
   lsusb
   ```
   > Prints bus/device numbers, `VendorID:ProductID` hex codes and device names (add `-t` for a tree showing USB link speeds like `5000M`).
4. Inspect CPU and USB hardware on macOS (macOS does not include `lscpu`, `lspci` or `lsusb`):
   ```bash
   sysctl -n machdep.cpu.brand_string && sysctl -n hw.physicalcpu hw.logicalcpu && system_profiler SPUSBDataType
   ```
   > Prints the CPU brand string, physical/logical core counts and connected USB device tree on macOS.
#### Variations
- Show only GPU and network controllers from `lspci` on Linux: `lspci -k | grep -iA 3 -E 'vga|3d|network|ethernet'`
#### Gotchas
- On minimal Linux installs, `lspci` comes from `pciutils` and `lsusb` comes from `usbutils`.

### Windows PowerShell
#### Steps
1. Display CPU model, physical cores, logical threads and clock speed:
   ```powershell
   Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed
   ```
   > Prints the processor model and core/thread counts cleanly.
2. List connected USB devices and PCI/display adapters:
   ```powershell
   Get-PnpDevice -Class USB -Status OK | Select-Object FriendlyName, InstanceId
   Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion
   ```
   > Lists active USB controllers/devices and installed GPUs with their driver versions.
#### Gotchas
- `Get-PnpDevice -Status Error` is a quick way to spot hardware devices with missing or failing drivers on Windows.

### Windows Command Prompt (cmd)
#### Steps
1. Print processor count and basic CPU summary:
   ```bat
   echo Logical CPUs: %NUMBER_OF_PROCESSORS% && systeminfo | findstr /i "Processor"
   ```
   > Shows logical processor count and the processor lines from `systeminfo`.
2. List connected USB devices using built-in `pnputil`:
   ```bat
   pnputil /enum-devices /connected /class USB
   ```
   > Displays each connected USB device's description, manufacturer, instance ID and status.
#### Gotchas
- Older Windows guides use `wmic cpu get ...`, but `wmic` is deprecated and removed on newer Windows 11 builds; use PowerShell `Get-CimInstance` or `pnputil` instead.

## How it works
Linux `lscpu`, `lspci` and `lsusb` read hardware descriptors exposed directly by the kernel under `/proc/cpuinfo`, `/sys/bus/pci` and `/sys/bus/usb` and map numeric vendor/device IDs to human-readable names. macOS `sysctl`/`system_profiler` and Windows CIM/`pnputil` query the OS kernel's Plug-and-Play device tree the same way.

## Common mistakes
- **Linux:** Seeing an unfamiliar numeric ID in `lspci` or `lsusb` and assuming the hardware is broken; the device is detected by the kernel, and running `sudo update-pciids` / checking `lspci -k` shows whether a kernel driver is bound.
- **macOS:** Running `lscpu`, `lspci` or `lsusb` and getting `command not found`; use `sysctl` and `system_profiler` on macOS.

## See also
- [lscpu](/command/lscpu)
- [lspci](/command/lspci)
- [lsusb](/command/lsusb)
- [How do I check my operating system, CPU architecture, and kernel version from the terminal?](/how/how-check-os-and-kernel-version)
- [How do I see which kernel modules or device drivers are currently loaded and inspect details about one?](/how/how-list-loaded-kernel-modules-and-drivers)
- [A USB device or drive is acting up—how do I read kernel logs with readable timestamps to spot hardware errors?](/how/how-check-kernel-logs-for-hardware-or-usb-errors)

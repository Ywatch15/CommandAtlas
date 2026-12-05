---
slug: how-check-which-program-uses-a-file-or-folder
question: My computer says a file or drive is in use—how do I find which program has it open?
alsoAsked:
- find which process is using a file in linux
- file in use which program has it locked
- fuser check open file or directory
- who is locking a file or folder
- check open files powershell
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [fuser, ps]
relatedTasks: [how-find-what-is-using-a-network-port, how-pause-and-resume-running-process]
status: draft
---

## Short answer
Check open file or directory handles using process/handle inspection tools.
- **Linux and macOS:** `fuser -v /path/to/file-or-dir` (on Linux)
- **PowerShell:** `Get-Process | Where-Object { $_.Path -like "*<name>*" }` (for open file handles, Sysinternals `handle.exe` or Resource Monitor is typically needed)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Find processes accessing a file or directory on Linux with `fuser`:
   ```bash
   fuser -v /path/to/file-or-dir
   ```
   > Prints PIDs and details of processes currently using the file, directory, or mount point.
2. Inspect the process details for a returned PID with `ps`:
   ```bash
   ps -fp <PID>
   ```
   > Displays the user, PID, start time, and full command of the process holding the path.
#### Variations
- Check processes keeping a mount point busy before unmounting: `fuser -vm /mnt/mountpoint`
- List only PIDs without extra formatting: `fuser /path/to/file-or-dir`
#### Gotchas
- macOS does not include GNU/Linux `fuser` by default; `lsof` is commonly used on macOS to list open files.

### Windows PowerShell
#### Steps
1. List running processes and their executable paths to locate locking applications:
   ```powershell
   Get-Process | Select-Object Id, ProcessName, Path
   ```
   > Prints process IDs, names, and file paths so you can identify open apps or editors.
2. Check loaded DLL modules for a specific process when investigating binaries:
   ```powershell
   (Get-Process -Id <PID>).Modules | Select-Object ModuleName, FileName
   ```
   > Lists loaded module paths associated with `<PID>`.
#### Variations
- `pwsh` also runs on Linux and macOS, though Windows file handle inspection is Windows-specific.
- For exact open file/directory handle paths on Windows, Microsoft Sysinternals `handle.exe` is commonly used alongside built-in tools.
#### Gotchas
- Built-in `Get-Process` does not enumerate every open file handle path across all processes; `HandleCount` only shows a count rather than file paths.

## How it works
Operating systems track open descriptors or handles linking a process to files, directories, and mounted filesystems. Tools like `fuser` scan process descriptor tables on Linux to match target paths or mount points to active PIDs.

## Common mistakes
- **Linux and macOS:** Killing a process holding a file open abruptly before checking what it is doing can cause unsaved data loss or lock-file remnants.
- **PowerShell:** Assuming `Get-Process` lists every open document or directory handle by path.

## See also
- [fuser](/command/fuser)
- [ps](/command/ps)
- [My app says a port is already in use—how do I find which process is holding that port?](/how/how-find-what-is-using-a-network-port)

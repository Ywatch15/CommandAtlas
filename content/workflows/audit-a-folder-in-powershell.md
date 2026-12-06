---
slug: audit-a-folder-in-powershell
title: Audit a Folder in PowerShell
category: powershell
difficulty: beginner
tags: [powershell, files, auditing, csv, disk-usage]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: get-childitem
    note: Recursively enumerate all files under the target directory while handling permission errors cleanly.
  - command: sort-object
    note: Rank the discovered files from largest to smallest by exact byte length.
  - command: select-object
    note: Project clean audit columns including calculated megabyte sizes and last modified dates.
  - command: export-csv
    note: Save the structured audit report to a UTF-8 CSV file ready for Excel or sharing.
relatedWorkflows: [process-a-csv-in-powershell, find-large-files, free-up-disk-space]
status: draft
---

## Overview
Finding oversized or stale files buried deep in Windows project directories or shared drives is tedious in File Explorer, and plain directory listings cannot be opened cleanly in a spreadsheet. This read-only workflow recursively inventories a folder, ranks the largest files, formats clean columns, and exports a CSV report. Targets Windows PowerShell 5.1 and cross-platform PowerShell 7+ (`pwsh` on Windows, macOS, and Linux); requires read access to the target folder.

## Workflow Execution

### Step 1: Enumerate all files recursively with `get-childitem`
```powershell
Get-ChildItem -Path .\Projects -File -Recurse -ErrorAction SilentlyContinue
```
Walks `.\Projects` recursively (`-Recurse`), returning only file objects (`-File`, skipping directory entries) while suppressing access-denied errors on protected subfolders (`-ErrorAction SilentlyContinue`).

Filtering with `-File` right at the start avoids mixing empty folder entries into your size rankings and keeps the pipeline focused strictly on files.

### Step 2: Rank files largest-first with `sort-object`
```powershell
Get-ChildItem -Path .\Projects -File -Recurse -ErrorAction SilentlyContinue |
  Sort-Object -Property Length -Descending
```
Orders every `FileInfo` object from largest to smallest using its exact `Length` property in bytes.

Sorting *before* selecting or exporting puts the heaviest storage consumers at the very top of both your terminal preview and the exported report.

### Step 3: Format clean audit columns with `select-object`
```powershell
Get-ChildItem -Path .\Projects -File -Recurse -ErrorAction SilentlyContinue |
  Sort-Object -Property Length -Descending |
  Select-Object -First 50 Name, DirectoryName, @{Name='SizeMB';Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime
```
Keeps the top 50 largest files (`-First 50`) and outputs four readable properties—filename, parent folder, calculated `SizeMB`, and `LastWriteTime`—printing a clean preview in your console.

Projecting exact columns with `Select-Object` prevents `Export-Csv` from dumping 20+ raw `.NET` `FileInfo` properties (such as `PSDrive` and `VersionInfo`) that clutter spreadsheets.

### Step 4: Save the audit report with `export-csv`
```powershell
Get-ChildItem -Path .\Projects -File -Recurse -ErrorAction SilentlyContinue |
  Sort-Object -Property Length -Descending |
  Select-Object -First 50 Name, DirectoryName, @{Name='SizeMB';Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime |
  Export-Csv -Path .\folder-audit.csv -NoTypeInformation -Encoding UTF8
```
Writes the structured objects to `.\folder-audit.csv` without the legacy `#TYPE` header line (`-NoTypeInformation`) in UTF-8 encoding. Confirm the saved file with `Get-Content .\folder-audit.csv -TotalCount 5`.

Exporting at the end of the pipeline produces a clean, shareable spreadsheet without modifying or deleting a single file in `.\Projects`.

## References
- [get-childitem command reference](/command/get-childitem)
- [sort-object command reference](/command/sort-object)
- [select-object command reference](/command/select-object)
- [export-csv command reference](/command/export-csv)

---
slug: how-loop-over-files-safely-with-spaces
question: How do I loop over files in a shell script without breaking when filenames contain spaces?
alsoAsked:
- bash for loop over files with spaces
- why you should never parse ls in a bash loop
- loop over files safely with find -print0 while IFS= read -r -d ''
- loop over files with spaces in powershell Get-ChildItem
- bash nullglob handle empty folder in for loop
- quote variable "$f" in shell script loop
- iterate over all .txt or .log files safely
category: bash
difficulty: intermediate
platforms: [unix, powershell]
commands: [find, echo]
relatedTasks: [how-pass-arguments-into-shell-script, how-make-bash-script-stop-on-error, how-run-commands-in-parallel-in-bash]
status: draft
---

## Short answer
Use a direct glob loop with double-quoted `"$f"` in Bash (`for f in *.txt; do ... "$f" ...; done`), or `Get-ChildItem | ForEach-Object` in PowerShell—never loop over unquoted `$(ls)`.
- **Linux and macOS:** `for f in ./*.log; do [ -e "$f" ] || continue; echo "File: $f"; done`
- **PowerShell:** `Get-ChildItem -File -Filter *.log | ForEach-Object { Write-Output "File: $($_.FullName)" }`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Loop over matching files in a single directory safely using a glob and double quotes around `"$f"` (prefixing `./` also protects against filenames starting with `-`):
   ```bash
   for f in ./*.log; do
     [ -e "$f" ] || continue
     echo "Processing: $f"
   done
   ```
   > Keeps filenames containing spaces (like `./my app.log`) intact as a single item, and skips cleanly if zero `.log` files exist instead of running on a literal `*.log` string.
2. Loop recursively across subdirectories safely (handling spaces, quotes and even newlines in filenames) using `find -print0` and `while IFS= read -r -d ''`:
   ```bash
   find ./docs -type f -name "*.pdf" -print0 | while IFS= read -r -d '' file; do
     echo "Found: $file"
   done
   ```
   > Splits strictly on NUL bytes (`-d ''`), preserves leading/trailing spaces (`IFS=`), and prevents backslash escaping (`-r`).
#### Variations
- Enable `shopt -s nullglob` at the top of a Bash script so an unmatched glob (`./*.log`) expands to nothing automatically without needing `[ -e "$f" ] || continue`.
- Loop recursively with Bash 4+ `globstar` (`shopt -s globstar nullglob`): `for f in ./**/*.log; do echo "$f"; done`
#### Gotchas
- **Warning:** Always test your loop with `echo` first before placing a destructive command like `rm` or `mv` inside it, and always double-quote `"$f"` everywhere inside the loop body.
- In Bash, piping into `while read` runs the loop in a subshell, so variables modified inside the loop do not persist afterward—use process substitution (`while IFS= read -r -d '' file; do ...; done < <(find ...)`) when you need to update counters or arrays.

### Windows PowerShell
#### Steps
1. Loop over files in the current directory safely using `Get-ChildItem` (PowerShell passes `FileInfo` objects, so spaces in filenames never cause word-splitting):
   ```powershell
   Get-ChildItem -Path . -File -Filter "*.log" | ForEach-Object {
     Write-Output "Processing: $($_.FullName)"
   }
   ```
   > Iterates cleanly over every `.log` file, preserving spaces and special characters in `$_.FullName` and `$_.Name`.
2. Loop recursively across all subdirectories:
   ```powershell
   Get-ChildItem -Path .\docs -File -Recurse -Filter "*.pdf" | ForEach-Object {
     Write-Output "Found: $($_.FullName)"
   }
   ```
   > Recursively visits every matching `.pdf` file without word-splitting.
#### Variations
- Preview a destructive action inside a loop safely with `-WhatIf`: `Get-ChildItem -File -Filter "*.tmp" | ForEach-Object { Remove-Item -LiteralPath $_.FullName -WhatIf }`
#### Gotchas
- Pass `-LiteralPath $_.FullName` (instead of `-Path`) to cmdlets like `Remove-Item`, `Copy-Item` or `Get-Content` when filenames may contain square brackets (`[1]`), because `-Path` treats `[...]` as a wildcard pattern.

## How it works
Shell glob expansion (`./*.log`) passes each matched path directly as a separate argument without word-splitting, provided you double-quote `"$f"` when using it. PowerShell pipelines pass structured `System.IO.FileInfo` objects rather than raw whitespace-delimited text, avoiding word-splitting bugs entirely.

## Common mistakes
- **Linux and macOS:** Writing `for f in $(ls *.log)` or omitting double quotes (`rm $f`)—**warning:** `my report.log` splits into `my` and `report.log`, which can delete an unrelated file named `my`! Always use `for f in ./*.log` and quote `"$f"`.
- **PowerShell:** Passing `$_.FullName` to `-Path` instead of `-LiteralPath` when filenames contain `[` or `]`, causing PowerShell to skip the file silently.

## See also
- [bash](/command/bash)
- [How do I read command-line arguments and count how many were passed into a shell script?](/how/how-pass-arguments-into-shell-script)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
- [How do I run a batch of slow shell tasks in parallel with a cap on concurrency and wait for them to finish?](/how/how-run-commands-in-parallel-in-bash)

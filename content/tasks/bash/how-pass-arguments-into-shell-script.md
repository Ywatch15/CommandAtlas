---
slug: how-pass-arguments-into-shell-script
question: How do I read command-line arguments and count how many were passed into a shell script?
alsoAsked:
- pass arguments into bash script $1 $2 $@ $#
- difference between $@ and $* in bash
- check number of arguments passed to shell script
- read command line parameters in powershell script param()
- validate required arguments in bash and powershell
- forward all script arguments safely "$@"
- shift arguments in a bash script
category: bash
difficulty: intermediate
platforms: [unix, powershell]
commands: [bash]
relatedTasks: [how-use-default-value-for-empty-variable, how-make-bash-script-stop-on-error, how-loop-over-files-safely-with-spaces]
status: draft
---

## Short answer
In Bash, read positional arguments with `"$1"`, `"$2"`, count them with `$#`, and forward all of them safely with `"$@"`; in PowerShell, declare named or positional parameters in a `param(...)` block at the top of your `.ps1` script.
- **Linux and macOS:** `echo "Count: $#, First: $1, All: $@"`
- **PowerShell:** `param([string]$Target, [int]$Retries = 3)` (or `$args.Count` and `$args[0]`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check that the required number of arguments was passed (`$#`), then assign `"$1"` and `"$2"` to readable variable names inside your script (`greet.sh`):
   ```bash
   #!/usr/bin/env bash
   set -euo pipefail

   if [ "$#" -lt 2 ]; then
     echo "Usage: $0 <name> <role> [extra...]" >&2
     exit 1
   fi

   name="$1"
   role="$2"
   shift 2

   echo "Name: $name | Role: $role | Extra args count: $#"
   for extra in "$@"; do
     echo "  Extra: $extra"
   done
   ```
   > Validates at least 2 arguments were given, shifts them off with `shift 2`, and loops safely over any remaining arguments via `"$@"` (preserving spaces inside each argument).
2. Run the script with quoted arguments containing spaces:
   ```bash
   bash greet.sh "Alex Smith" "DevOps Engineer" "note one" "note two"
   ```
   > Prints `Name: Alex Smith | Role: DevOps Engineer | Extra args count: 2` followed by each extra argument intact.
#### Variations
- Forward every argument passed to a wrapper script straight to another command: `exec real-command "$@"`
- Read optional flags like `-f <file>` and `-v` cleanly using Bash's built-in `getopts "f:v" opt`.
#### Gotchas
- For arguments 10 and above in Bash, braces are mandatory (`"${10}"`); writing `"$10"` expands `"$1"` followed by a literal `0`.

### Windows PowerShell
#### Steps
1. Declare typed, named and positional parameters using a `param(...)` block at the very top of your `.ps1` script (`greet.ps1`):
   ```powershell
   param(
     [Parameter(Mandatory = $true, Position = 0)]
     [string]$Name,

     [Parameter(Mandatory = $true, Position = 1)]
     [string]$Role,

     [Parameter(ValueFromRemainingArguments = $true)]
     [string[]]$Extra
   )

   Write-Output "Name: $Name | Role: $Role | Extra args count: $($Extra.Count)"
   foreach ($item in $Extra) {
     Write-Output "  Extra: $item"
   }
   ```
   > Enforces mandatory parameters automatically, supports both positional and `-Name` named invocation, and captures any extra arguments into `$Extra`.
2. Run the script with either positional or named arguments:
   ```powershell
   .\greet.ps1 "Alex Smith" "DevOps Engineer" "note one" "note two"
   .\greet.ps1 -Name "Alex Smith" -Role "DevOps Engineer"
   ```
   > Prints the exact parsed arguments without losing spaces.
#### Variations
- For a quick throwaway script without a `param()` block, read `$args.Count`, `$args[0]` and `$args[1]`.
#### Gotchas
- The `param(...)` block must be the first executable statement in the `.ps1` file (only comments or `#requires` statements may appear above it).

## How it works
When you invoke a script, the shell populates positional argument slots (`$0` for the script name, `$1`, `$2`, ... in Bash; `$args` or bound `param()` variables in PowerShell) before running the first line of the script. Double-quoting `"$@"` in Bash preserves the exact boundary of every individual argument even when arguments contain spaces.

## Common mistakes
- **Linux and macOS:** Using `$*` or unquoted `$@` instead of `"$@"` when forwarding arguments; both split arguments containing spaces into separate words—always write `"$@"`.
- **Linux and macOS:** Referring to `"$1"` directly when `set -u` (`nounset`) is enabled without checking `$#` or supplying a default (`"${1:-}"`), causing an `unbound variable` error when no argument is passed.
- **PowerShell:** Passing arguments to a PowerShell script separated by commas (`.\greet.ps1 "Alex", "DevOps"`); commas build an *array* for the first parameter instead of passing two separate arguments—separate parameters with spaces.

## See also
- [bash](/command/bash)
- [How do I give a shell variable a fallback default value when it is unset or empty?](/how/how-use-default-value-for-empty-variable)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
- [How do I loop over files in a shell script without breaking when filenames contain spaces?](/how/how-loop-over-files-safely-with-spaces)

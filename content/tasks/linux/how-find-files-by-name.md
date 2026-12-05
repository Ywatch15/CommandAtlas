---
slug: how-find-files-by-name
question: I forgot where I saved a file—how do I search for it by name or file extension?
alsoAsked:
  - find file by name in linux terminal
  - search for all pdf or log files in directory
  - find command case insensitive filename search
  - locate lost file anywhere on linux machine
  - find folders only by name linux
  - hide permission denied errors when running find
  - find files without searching node_modules
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ find ]
relatedTasks: [ how-search-text-inside-files, how-find-files-modified-recently, how-find-and-delete-old-logs-safely, how-run-command-on-many-found-files ]
status: draft
---

## Short answer
Run `find <start-dir> -iname "*<pattern>*"` with quotes around wildcards to search recursively for files or directories matching a name regardless of case.

```bash
find . -iname "*report*.pdf"
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Search from your current directory (`.`) for any file matching a case-insensitive filename pattern:
   ```bash
   find . -type f -iname "*invoice*"
   ```
   > Recursively scans subdirectories and prints every matching regular file path such as `./docs/2026/Invoice_Oct.pdf`.

2. Search for directories only by name:
   ```bash
   find . -type d -name "migrations"
   ```
   > Prints only matching directory paths and skips regular files.

3. Search the entire filesystem starting at `/` while hiding noisy `Permission denied` errors:
   ```bash
   find / -type f -name "nginx.conf" 2>/dev/null
   ```
   > Prints readable matches like `/etc/nginx/nginx.conf` while sending permission warnings to `/dev/null`.

#### Variations
- Limit search depth to the current directory and 2 levels of subfolders: `find . -maxdepth 2 -type f -name "*.json"`
- Match multiple extensions in one pass: `find . -type f \( -name "*.jpg" -o -name "*.png" \)`
- Skip heavy directories like `.git` and `node_modules` while searching: `find . \(-name .git -o -name node_modules\) -prune -o -type f -name "*.js" -print`
- Always pass an explicit starting directory like `.` (`find . -name "*.log"`); GNU `find` on Linux defaults to `.` when omitted, but macOS/BSD `find` exits with an error if the starting path is missing.

## How it works
`find` traverses the directory hierarchy live starting from the path you provide (`.` for current directory, `~` for home, `/` for root) and evaluates each predicate (`-type`, `-name`, `-iname`) from left to right. Because it reads the live filesystem rather than a cached index, newly created files appear immediately.

## Common mistakes
- **Linux and macOS:** Forgetting to quote wildcards (`find . -name *.log` instead of `find . -name "*.log"`); without quotes, your shell expands `*.log` in the current directory before `find` runs, causing either a syntax error or missed matches in subfolders.
- **Linux and macOS:** Running `find / -name ...` without filtering `stderr` (`2>/dev/null`) as a non-root user, which buries real results in hundreds of `Permission denied` lines.
- **Linux and macOS:** Searching with `-name` when you are unsure about capitalization; `-name` is strictly case-sensitive on Linux, so default to `-iname` unless exact case matters.

## See also
- [find](/command/find)
- [How do I search for a word or error message inside every file in a project folder?](/how/how-search-text-inside-files)
- [Something changed on the server in the last hour—how do I find all files modified recently?](/how/how-find-files-modified-recently)
- [How do I safely pass filenames (even ones with spaces) from find into another command like grep or chmod?](/how/how-run-command-on-many-found-files)

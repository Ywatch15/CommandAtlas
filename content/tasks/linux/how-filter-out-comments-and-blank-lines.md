---
slug: how-filter-out-comments-and-blank-lines
question: How do I view a huge config file without all the # comments and empty lines cluttering the screen?
alsoAsked:
  - remove comments and blank lines when viewing config file linux
  - grep hide # comments and empty lines
  - print only active settings in sshd_config or nginx.conf
  - strip comments from ini file with semicolon linux
  - grep -v exclude lines starting with hash
  - read config file ignoring commented lines and whitespace
  - show non-comment lines with original line numbers grep
category: linux
difficulty: intermediate
platforms: [ unix ]
commands: [ grep ]
relatedTasks: [ how-search-text-inside-files, how-view-file-contents, how-compare-two-files, how-extract-columns-from-text-or-csv ]
status: draft
---

## Short answer
Run `grep -Ev '^[[:space:]]*(#|$)' <config-file>` to hide empty lines, whitespace-only lines, and lines starting with `#` (even when indented).

```bash
grep -Ev '^[[:space:]]*(#|$)' /etc/ssh/sshd_config
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print only active, non-comment, non-blank configuration lines from a `#`-commented file:
   ```bash
   grep -Ev '^[[:space:]]*(#|$)' /etc/ssh/sshd_config
   ```
   > Displays only active directives such as `PermitRootLogin no` and `PasswordAuthentication no`, skipping blank lines and `#` comments.

2. Include original line numbers from the config file so you can jump straight to a setting in your editor:
   ```bash
   grep -Evn '^[[:space:]]*(#|$)' /etc/ssh/sshd_config
   ```
   > Prefixes each active setting with its exact line number in the file.

3. Filter INI-style configs (such as `php.ini` or `systemd` units) that use both `#` and `;` for comments:
   ```bash
   grep -Ev '^[[:space:]]*(#|;|$)' /etc/php/8.3/cli/php.ini
   ```
   > Hides blank lines as well as comments starting with either `#` or `;`.

#### Variations
- Strip inline `#` comments as well as full-line comments when inspecting simple config files (avoid on files containing `#` inside quoted passwords or URLs): `sed -E 's/#.*$//; /^[[:space:]]*$/d' config.conf`
- Compare only the active settings of two heavily commented config files using Bash/Zsh process substitution: `diff -u <(grep -Ev '^[[:space:]]*(#|$)' old.conf) <(grep -Ev '^[[:space:]]*(#|$)' new.conf)`
- Check active settings across an entire `.d/` config directory with filenames printed: `grep -EvH '^[[:space:]]*(#|$)' /etc/ssh/sshd_config.d/*.conf`

## How it works
In `grep -Ev '^[[:space:]]*(#|$)'`, `-E` enables extended regular expressions, `-v` inverts matching so matched lines are omitted, `^` anchors to line start, `[[:space:]]*` skips any leading spaces or tabs (portable across both GNU/Linux and macOS/BSD), and `(#|$)` matches either a `#` comment or end-of-line (`$`) on blank lines.

## Common mistakes
- **Linux and macOS:** Running `grep -v '^#' file.conf` without handling leading spaces or blank lines; indented comments (`   # option`) and empty lines still flood your terminal—always use `^[[:space:]]*(#|$)`.
- **Linux and macOS:** Using `\s` (`grep -Ev '^\s*(#|$)'`) in scripts meant for cross-OS portability; POSIX `[[:space:]]` works reliably across both GNU/Linux and macOS/BSD `grep`.
- **Linux and macOS:** Redirecting filtered output back onto the original file (`grep -Ev ... app.conf > app.conf`)—**warning:** shell redirection truncates `app.conf` to zero bytes before `grep` reads it, wiping out your entire config file! Always inspect on stdout or write to a separate new file (`> app.conf.clean`).

## See also
- [grep](/command/grep)
- [How do I search for a word or error message inside every file in a project folder?](/how/how-search-text-inside-files)
- [How do I read a short text file or scroll through a large file without flooding my terminal?](/how/how-view-file-contents)
- [How do I see the exact line-by-line differences between two config or text files?](/how/how-compare-two-files)

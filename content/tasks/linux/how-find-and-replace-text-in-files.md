---
slug: how-find-and-replace-text-in-files
question: How do I search and replace a string across one or many files safely after previewing the changes?
alsoAsked:
  - find and replace text in file linux sed
  - sed replace string across multiple files in directory
  - sed -i error on macos invalid command code
  - replace URL containing slashes with sed
  - preview sed substitution before editing files in place
  - bulk search and replace in linux terminal
  - sed in place replace with backup file
category: text-processing
difficulty: intermediate
platforms: [ unix ]
commands: [ sed, grep, diff ]
relatedTasks: [ how-search-text-inside-files, how-compare-two-files, how-run-command-on-many-found-files, how-fix-windows-crlf-line-endings ]
status: draft
---

## Short answer
Preview the substitution first without `-i` (or against `diff`), then apply it in place with a backup using `sed -i.bak 's|old|new|g' <file>`—which works identically on both Linux and macOS.

```bash
sed -i.bak 's|http://old.local|https://new.example.com|g' config.env
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview the exact lines that will change on a single file without modifying it:
   ```bash
   sed 's|http://old.local|https://new.example.com|g' config.env | diff -u config.env -
   ```
   > Prints a unified diff showing every `-` old line and `+` replacement line while leaving `config.env` completely untouched.

2. Apply the replacement in place while keeping a `.bak` backup copy (portable on both GNU/Linux and macOS/BSD):
   ```bash
   sed -i.bak 's|http://old.local|https://new.example.com|g' config.env
   ```
   > Updates `config.env` and saves the original version as `config.env.bak` (remove `config.env.bak` once verified).

3. To replace across multiple files in a folder, first list every matching file and verify the list:
   ```bash
   grep -rlI --exclude-dir=.git --exclude-dir=node_modules "old_api_key" ./src
   ```
   > Prints only the exact files containing `old_api_key` so you confirm no unintended binary or vendor files will be touched.

4. Apply the substitution across those matched files safely (handling filenames with spaces via `-Z`/`-0` on Linux, or `xargs` on macOS):
   ```bash
   grep -rlIZ --exclude-dir=.git --exclude-dir=node_modules "old_api_key" ./src | xargs -0 sed -i.bak 's|old_api_key|new_api_key|g'
   ```
   > Replaces all occurrences in matching files and saves `.bak` backups (on macOS, BSD `grep` uses `--null` instead of `-Z`, which works on GNU `grep` too).

#### Variations
- In-place edit with no backup file on GNU/Linux: `sed -i 's|old|new|g' file.txt`
- In-place edit with no backup file on macOS/BSD (requires an explicit empty string argument `''`): `sed -i '' 's|old|new|g' file.txt`
- Replace only on lines matching a filter pattern (for example, lines starting with `PORT=`): `sed -i.bak '/^PORT=/s/3000/8080/' .env`
- Use extended regular expressions (`+`, `?`, `|`, `(...)` without backslashes) portably on modern Linux and macOS: `sed -E 's/foo(bar|baz)/qux/g' file.txt`

## How it works
`sed` (stream editor) reads each file line by line, applies the `s|pattern|replacement|g` substitution command (`g` replaces every match on a line rather than only the first), and writes the result to stdout—or overwrites the file when `-i` is given. Using `|` (or `#`) as the delimiter avoids escaping forward slashes in URLs or file paths.

## Common mistakes
- **Linux and macOS:** Running `sed -i` across a whole directory without previewing first—**warning:** `sed -i` overwrites files permanently with no undo (and can corrupt binary files or `.git/` internals if not excluded). Always preview with `grep -rlI` and `diff -u` first, or use `-i.bak` / run inside a clean Git working tree so `git diff` and `git restore` act as your safety net.
- **Linux and macOS:** Running `sed -i 's/old/new/g' file.txt` on macOS and getting `invalid command code` or creating weird backup files; BSD `sed` requires an argument directly after `-i` (`sed -i ''` or `sed -i.bak`).
- **Linux and macOS:** Forgetting that characters like `.`, `*`, `[`, `&`, and `/` are special in `sed` patterns and replacements (`&` in the replacement expands to the entire matched text); escape them (`\.`, `\&`) when matching literal strings.

## See also
- [sed](/command/sed)
- [grep](/command/grep)
- [diff](/command/diff)
- [How do I search for a word or error message inside every file in a project folder?](/how/how-search-text-inside-files)
- [How do I safely pass filenames (even ones with spaces) from find into another command like grep or chmod?](/how/how-run-command-on-many-found-files)

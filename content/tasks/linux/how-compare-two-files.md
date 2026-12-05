---
slug: how-compare-two-files
question: How do I see the exact line-by-line differences between two config or text files?
alsoAsked:
  - compare two files in linux terminal
  - diff unified format explained
  - compare two directories recursively linux
  - diff ignore whitespace and indentation changes
  - side by side file diff in terminal
  - check if two files are identical linux
  - diff exit code 0 vs 1
category: unix
difficulty: beginner
platforms: [ unix ]
commands: [ diff ]
relatedTasks: [ how-view-file-contents, how-find-duplicate-files-by-checksum, how-filter-out-comments-and-blank-lines ]
status: draft
---

## Short answer
Run `diff -u <old-file> <new-file>` to display line-by-line additions (`+`) and removals (`-`) with surrounding context in readable unified format.

```bash
diff -u nginx.conf.bak nginx.conf
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Compare two text or config files in unified diff format:
   ```bash
   diff -u nginx.conf.bak nginx.conf
   ```
   > Prints no output (and exits `0`) if the files are identical; otherwise prints changed hunks with `-` lines removed from the first file and `+` lines added in the second file.

2. Ignore whitespace-only formatting or indentation changes:
   ```bash
   diff -uw nginx.conf.bak nginx.conf
   ```
   > Filters out spaces and tabs so only substantive configuration changes appear.

3. Compare two directories recursively to see which files differ:
   ```bash
   diff -rq ./config-prod ./config-staging
   ```
   > Lists only differing file paths (`Files ... differ`) and files present in only one folder (`Only in ...`) without dumping full file diffs.

#### Variations
- View two files side by side with only differing lines displayed: `diff -y --suppress-common-lines -W 120 file1.txt file2.txt`
- Colorize unified diff output (GNU `diff` 3.4+ and modern macOS): `diff -u --color=auto file1.txt file2.txt`
- Compare the outputs of two commands directly without saving temporary files (Bash/Zsh process substitution): `diff -u <(sort list1.txt) <(sort list2.txt)`
- Compare two directories recursively and print full unified diffs for every changed file: `diff -ru ./dir1 ./dir2`

## How it works
`diff` computes the minimal line-by-line edit sequence that transforms the first file into the second. Passing `-u` outputs standard unified format (3 lines of unchanged context above and below each change, identical to `git diff`). `diff` exits with `0` when inputs match, `1` when differences exist, and `2` on an error such as a missing file.

## Common mistakes
- **Linux and macOS:** Putting files in reverse order (`diff -u new.conf old.conf`), which flips `+` and `-` signs and makes additions look like deletions; always pass the original/older file first and the modified/newer file second.
- **Linux and macOS:** Running `diff` without `-u` and getting cryptic classic ed-style `14c14` output with no surrounding lines; always default to `diff -u`.
- **Linux and macOS:** Using `diff` inside a `set -e` shell script without handling its exit code `1` (which means "differences found", not a crash); check `if diff -q a b >/dev/null; then ...` instead.

## See also
- [diff](/command/diff)
- [How do I read a short text file or scroll through a large file without flooding my terminal?](/how/how-view-file-contents)
- [How do I find exact duplicate files across folders by comparing file checksums instead of filenames?](/how/how-find-duplicate-files-by-checksum)

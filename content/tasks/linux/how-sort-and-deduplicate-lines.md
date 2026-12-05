---
slug: how-sort-and-deduplicate-lines
question: How do I sort a text file, remove duplicate lines, and count how often each line appears?
alsoAsked:
  - remove duplicate lines from text file linux
  - sort and count unique occurrences bash
  - why did uniq not remove all duplicates
  - find most frequent IP addresses in log file
  - sort file numerically in reverse order linux
  - show only duplicated lines in a file uniq -d
  - deduplicate file while keeping original line order
category: text-processing
difficulty: intermediate
platforms: [ unix ]
commands: [ sort, uniq, head ]
relatedTasks: [ how-extract-columns-from-text-or-csv, how-count-lines-words-files, how-compare-two-files ]
status: draft
---

## Short answer
Pipe `sort <file> | uniq -c | sort -nr` to sort lines, collapse duplicates with occurrence counts, and rank the most frequent lines at the top.

```bash
sort ips.txt | uniq -c | sort -nr | head -n 15
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Sort a file alphabetically and remove all duplicate lines in one step:
   ```bash
   sort -u names.txt
   ```
   > Prints each unique line once in sorted order without modifying `names.txt`.

2. Count how many times each unique line appears and rank from highest to lowest:
   ```bash
   sort access-ips.txt | uniq -c | sort -nr | head -n 15
   ```
   > Prints the 15 most frequent entries preceded by their exact counts (for example, `412 203.0.113.10`).

3. Print only lines that appear more than once (duplicate detection):
   ```bash
   sort emails.txt | uniq -d
   ```
   > Outputs only entries that occurred two or more times in `emails.txt`.

#### Variations
- Sort numbers numerically instead of alphabetically (so `2` comes before `10`): `sort -n numbers.txt`
- Sort by a specific column (for example, the 3rd comma-separated column numerically in descending order): `sort -t',' -k3,3nr data.csv`
- Remove duplicate lines while preserving their original order (without sorting): `awk '!seen[$0]++' input.txt`
- Speed up sorting huge ASCII/UTF-8 logs and avoid locale collation quirks: `LC_ALL=C sort huge.log | uniq -c | sort -nr`

## How it works
`uniq` scans input sequentially and compares each line only against the line immediately preceding it, which keeps memory usage minimal on huge streams. Because non-adjacent duplicates are ignored by `uniq`, you must pass the stream through `sort` first so identical lines sit next to each other.

## Common mistakes
- **Linux and macOS:** Running `uniq file.txt` without sorting first and wondering why duplicates remain; `uniq` only collapses consecutive identical lines, so always run `sort file.txt | uniq` (or `sort -u file.txt`).
- **Linux and macOS:** Writing `sort file.txt > file.txt` to sort a file in place—**warning:** shell redirection `> file.txt` truncates `file.txt` to zero bytes *before* `sort` opens it, erasing all your data! Always write to a separate file first or use `sort -o file.txt file.txt` (which safely reads the input before writing).
- **Linux and macOS:** Using plain `sort` on numbers (`1`, `10`, `2`, `20`), which sorts lexicographically; pass `-n` for numeric sorting or `-h` for human-readable suffixes (`K`, `M`, `G`).

## See also
- [sort](/command/sort)
- [uniq](/command/uniq)
- [How do I pull out specific columns from space-separated command output or a CSV file?](/how/how-extract-columns-from-text-or-csv)
- [How do I count how many lines are in a file or how many files are inside a folder?](/how/how-count-lines-words-files)

---
slug: how-extract-columns-from-text-or-csv
question: How do I pull out specific columns from space-separated command output or a CSV file?
alsoAsked:
  - extract specific columns from command output linux
  - awk print columns vs cut command
  - get 2nd and 4th column from csv file bash
  - print last column of every line awk
  - cut delimiter comma select fields linux
  - filter rows and print columns with awk
  - split space aligned table columns terminal
category: text-processing
difficulty: intermediate
platforms: [ unix ]
commands: [ awk, cut ]
relatedTasks: [ how-sort-and-deduplicate-lines, how-filter-out-comments-and-blank-lines, how-find-and-replace-text-in-files ]
status: draft
---

## Short answer
Use `awk '{print $1, $4}'` for space- or tab-aligned command output (where column spacing varies), and `cut -d',' -f1,3 <file.csv>` or `awk -F','` for single-character delimited files like simple CSVs.

```bash
ps aux | awk '{print $1, $2, $11}'
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Extract columns from whitespace-aligned command output (such as `ps aux` or `df -h`):
   ```bash
   df -h | awk '{print $1, $5, $6}'
   ```
   > Splits each line on runs of spaces or tabs and prints columns 1 (filesystem), 5 (percent used), and 6 (mount point).

2. Extract columns from a simple comma-separated file using `cut`:
   ```bash
   cut -d',' -f1,3 users.csv
   ```
   > Splits each line on `,` and prints fields 1 and 3 separated by commas.

3. Filter rows and reorder columns in one pass using `awk`:
   ```bash
   awk -F',' 'NR > 1 && $3 > 100 {print $2, $3}' sales.csv
   ```
   > Skips the header row (`NR > 1`), keeps only rows where column 3 exceeds `100`, and prints column 2 followed by column 3.

#### Variations
- Print the very last column of every line regardless of how many columns exist: `awk '{print $NF}' access.log`
- Output tab-separated columns cleanly from `awk` for piping into other tools: `awk -F',' -v OFS='\t' '{print $3, $1}' users.csv`
- Extract fields 2 through 5 (or from field 3 to the end of the line) with `cut`: `cut -d':' -f1,3-5 /etc/passwd`
- Sum all values in column 4 of a simple CSV: `awk -F',' 'NR > 1 {sum += $4} END {print sum}' expenses.csv`

## How it works
`cut` splits each line on a single literal delimiter character (`-d`, defaulting to Tab) and prints selected fields in their original left-to-right order. `awk` treats any consecutive run of spaces and tabs as a single field separator by default, exposes fields as `$1`, `$2`, ..., `$NF` (last field), and lets you filter, reorder, and format columns cleanly.

## Common mistakes
- **Linux and macOS:** Running `cut -d' ' -f2` on aligned command output like `ls -l` or `ps aux`; because `cut` treats every consecutive space as a separate delimiter, variable padding produces blank fields—always use `awk` for whitespace-aligned tables.
- **Linux and macOS:** Passing `cut -d',' -f3,1` expecting column 3 to print before column 1; `cut` always prints columns in ascending original order (`1,3`), so use `awk -F',' '{print $3 "," $1}'` whenever you want to reorder columns.
- **Linux and macOS:** Parsing complex CSV files containing quoted commas (such as `"Pathak, Alex",2026`) with `cut` or basic `awk -F','`; both split inside quoted strings—use Python's `csv` module (`python3 -c "import csv,sys; ..."`) for quoted CSV data.

## See also
- [awk](/command/awk)
- [cut](/command/cut)
- [How do I sort a text file, remove duplicate lines, and count how often each line appears?](/how/how-sort-and-deduplicate-lines)
- [How do I view a huge config file without all the # comments and empty lines cluttering the screen?](/how/how-filter-out-comments-and-blank-lines)

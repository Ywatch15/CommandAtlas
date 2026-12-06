---
slug: clean-up-a-csv-file
title: Clean Up and Summarize a CSV File
category: text-processing
difficulty: intermediate
tags: [csv, data-cleaning, awk, sort, text-processing]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: cut
    note: Extract only the columns you need from a simple comma-delimited CSV file.
  - command: sort
    note: Order rows cleanly (skipping the header) so duplicate records sit adjacent.
  - command: uniq
    note: Deduplicate repeated rows or count how often each category appears.
  - command: awk
    note: Filter rows by numeric thresholds and compute column sums or averages.
  - command: wc
    note: Count total lines before and after cleanup to verify how many rows were removed.
relatedWorkflows: [analyze-web-server-logs, replace-text-across-many-files, process-a-csv-in-powershell]
status: draft
---

## Overview
Exported spreadsheets and database dumps often arrive with extra columns, duplicate rows, and no summary totals, making them clumsy to inspect in a GUI editor when files grow to hundreds of thousands of lines. This workflow extracts relevant columns, removes duplicates, summarizes numeric totals, and verifies final row counts from the terminal. Targets Linux and macOS shells; assumes simple unquoted CSV fields (files containing commas inside quoted strings require a dedicated CSV parser such as Python's `csv` module or `miller`).

## Workflow Execution

### Step 1: Inspect the header and extract needed columns with `cut`
```bash
head -n 5 sales.csv && cut -d',' -f1,3,4 sales.csv | head -n 5
```
Displays the first 5 lines of `sales.csv` so you verify column positions, then extracts only columns 1 (`order_id`), 3 (`region`), and 4 (`amount`) using `,` as the delimiter (`-d','`).

Dropping irrelevant columns with `cut` first makes subsequent deduplication and summaries cleaner and avoids treating two identical records as different just because an export timestamp column differed.

### Step 2: Sort data rows while preserving the header with `sort`
```bash
(head -n 1 sales.csv | cut -d',' -f1,3,4; tail -n +2 sales.csv | cut -d',' -f1,3,4 | sort) > sales-sorted.csv
```
Writes the extracted header row first, then sorts all remaining data rows (`tail -n +2`) and saves the result to `sales-sorted.csv` without modifying the original `sales.csv`.

Keeping the header out of `sort` prevents the column-title line from getting buried in the middle of the file alphabetically.

### Step 3: Remove duplicate rows and check category counts with `uniq`
```bash
(head -n 1 sales-sorted.csv; tail -n +2 sales-sorted.csv | uniq) > sales-clean.csv
tail -n +2 sales-clean.csv | cut -d',' -f2 | sort | uniq -c | sort -nr
```
Deduplicates consecutive identical data rows into `sales-clean.csv`, then prints a frequency breakdown of column 2 (`region`) ranked from most common to least common.

Running `uniq` immediately after `sort` ensures every duplicate record is collapsed accurately before you calculate financial sums or row counts.

### Step 4: Filter and sum numeric values with `awk`
```bash
awk -F',' 'NR > 1 && $3 + 0 > 0 { total += $3; by_region[$2] += $3 } END { printf "Grand Total: %.2f\n", total; for (r in by_region) printf "%-12s %.2f\n", r, by_region[r] }' sales-clean.csv
```
Skips the header (`NR > 1`), ignores zero or malformed rows (`$3 + 0 > 0`), accumulates both a grand total and per-region subtotals from column 3 (`amount`), and prints formatted currency totals in the `END` block.

Computing totals with `awk` *after* deduplication guarantees duplicate export rows do not inflate your sums.

### Step 5: Verify row counts before and after cleanup with `wc`
```bash
wc -l sales.csv sales-clean.csv
```
Prints the exact line count of the original `sales.csv` alongside `sales-clean.csv` so you can see immediately how many duplicate rows were removed.

Comparing line counts with `wc -l` is a quick sanity check that confirms your pipeline neither dropped the whole file nor left duplicates behind.

## References
- [cut command reference](/command/cut)
- [sort command reference](/command/sort)
- [uniq command reference](/command/uniq)
- [awk command reference](/command/awk)
- [wc command reference](/command/wc)

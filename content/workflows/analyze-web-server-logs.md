---
slug: analyze-web-server-logs
title: Analyze Web Server Logs
category: text-processing
difficulty: intermediate
tags: [logs, nginx, apache, awk, troubleshooting]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: grep
    note: Narrow the access log down to error responses (4xx or 5xx) or a specific time window.
  - command: awk
    note: Extract the exact fields you want to rank, such as client IP, status code, and request path.
  - command: sort
    note: Group identical entries together so adjacent duplicates can be counted accurately.
  - command: uniq
    note: Count occurrences of each unique entry and prepare them for frequency ranking.
  - command: head
    note: Display the top offending endpoints or client IPs cleanly in your terminal.
relatedWorkflows: [watch-live-logs, search-and-copy-logs, clean-up-a-csv-file]
status: draft
---

## Overview
When an API latency spike or 500-error alert fires, scrolling through tens of thousands of Nginx or Apache access-log lines by hand is futile. This workflow chains five standard text-processing tools into a fast frequency report that surfaces the top failing URLs or abusive client IPs in seconds. Targets Linux and macOS shells; requires read access to a standard Combined Log Format access log (such as `/var/log/nginx/access.log`).

## Workflow Execution

### Step 1: Filter the access log to error responses with `grep`
```bash
grep -E '" 5[0-9]{2} ' /var/log/nginx/access.log | head -n 5
```
Filters `access.log` down to HTTP 5xx server-error lines (`" 500 `, `" 502 `, `" 503 `, `" 504 `) and previews the first 5 lines so you confirm the exact column layout before extracting fields.

Filtering with `grep` first shrinks the data stream dramatically before passing it to `awk` and `sort`, speeding up analysis on multi-hundred-megabyte logs and confirming your regex matches real status codes rather than byte counts or timestamps.

### Step 2: Extract status codes and request paths with `awk`
```bash
grep -E '" 5[0-9]{2} ' /var/log/nginx/access.log | awk '{print $9, $7}' | head -n 10
```
Prints column `$9` (HTTP status code) and column `$7` (requested URL path) from each matching Combined Log Format line. Previewing 10 lines confirms the fields align cleanly (if your log format adds a custom leading column, adjust `$9` and `$7` accordingly).

Extracting only the columns you want to group on keeps `sort` fast and prevents unique timestamps or user agents from splitting identical failing endpoints into separate lines.

### Step 3: Sort matching rows to group duplicates with `sort`
```bash
grep -E '" 5[0-9]{2} ' /var/log/nginx/access.log | awk '{print $9, $7}' | sort
```
Orders identical `STATUS PATH` pairs so they sit immediately adjacent to each other.

`uniq` only collapses *consecutive* identical lines—skipping `sort` before `uniq` produces broken, scattered counts instead of true totals.

### Step 4: Count unique occurrences with `uniq`
```bash
grep -E '" 5[0-9]{2} ' /var/log/nginx/access.log | awk '{print $9, $7}' | sort | uniq -c | sort -nr
```
Counts each consecutive group (`uniq -c`) and pipes the result into a second numeric reverse sort (`sort -nr`) so the highest-frequency failing endpoints rise to the top.

Adding the second `sort -nr` turns an alphabetically sorted count list into a true top-offenders ranking.

### Step 5: Display the top offenders with `head`
```bash
grep -E '" 5[0-9]{2} ' /var/log/nginx/access.log | awk '{print $9, $7}' | sort | uniq -c | sort -nr | head -n 15
```
Prints the 15 most frequent `count status path` combinations (for example, `1482 502 /api/v1/checkout`). Swap `awk '{print $9, $7}'` for `awk '{print $1}'` to rank the top client IPs hitting your server instead.

Capping output with `head -n 15` gives you a clean incident summary ready to paste into a ticket or chat thread.

## References
- [grep command reference](/command/grep)
- [awk command reference](/command/awk)
- [sort command reference](/command/sort)
- [uniq command reference](/command/uniq)
- [head command reference](/command/head)

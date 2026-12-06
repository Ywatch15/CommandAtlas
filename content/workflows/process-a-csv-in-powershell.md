---
slug: process-a-csv-in-powershell
title: Process a CSV With the PowerShell Pipeline
category: powershell
difficulty: intermediate
tags: [powershell, csv, pipeline, data-cleaning, automation]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: import-csv
    note: Parse the CSV file into structured PowerShell objects with properly quoted fields intact.
  - command: where-object
    note: Filter rows down to active or valid records using typed comparisons.
  - command: foreach-object
    note: Normalize values and compute derived fields across every matching row.
  - command: select-object
    note: Reorder and pick the final output columns cleanly for reporting.
  - command: export-csv
    note: Write the transformed dataset to a new CSV file without modifying the original source.
relatedWorkflows: [audit-a-folder-in-powershell, clean-up-a-csv-file, analyze-web-server-logs]
status: draft
---

## Overview
Unlike plain text tools that break when a CSV field contains commas inside quotes, PowerShell's object pipeline parses CSV headers and quoted values natively. This workflow imports a raw CSV, filters out invalid rows, normalizes and enriches fields, chooses the exact final columns, and exports a clean output file without touching the original. Targets Windows PowerShell 5.1 and cross-platform PowerShell 7+ (`pwsh` on Windows, macOS, and Linux); requires a source CSV file (for example, `orders.csv` with `OrderId,Customer,Status,Amount`).

## Workflow Execution

### Step 1: Load the CSV as structured objects with `import-csv`
```powershell
Import-Csv -Path .\orders.csv | Select-Object -First 5 | Format-Table -AutoSize
```
Reads `orders.csv`, turns each row into a `PSCustomObject` using the header row as property names, and previews the first 5 records cleanly in a table.

Inspecting the first 5 rows immediately verifies exact column names and confirms the delimiter (pass `-Delimiter ';'` if your export uses semicolons instead of commas).

### Step 2: Filter out irrelevant rows with `where-object`
```powershell
Import-Csv -Path .\orders.csv |
  Where-Object { $_.Status -eq 'Completed' -and [decimal]$_.Amount -gt 0 }
```
Keeps only rows where `Status` is `Completed` and `Amount` (cast explicitly to `[decimal]` since CSV values import as strings) is greater than `0`.

Filtering early with `Where-Object` drops cancelled, blank, or refunded rows before you perform calculations, and casting `[decimal]` avoids string-comparison bugs where `"9"` sorts higher than `"100"`.

### Step 3: Transform and enrich each record with `foreach-object`
```powershell
Import-Csv -Path .\orders.csv |
  Where-Object { $_.Status -eq 'Completed' -and [decimal]$_.Amount -gt 0 } |
  ForEach-Object {
    $amount = [decimal]$_.Amount
    [PSCustomObject]@{
      OrderId  = $_.OrderId.Trim()
      Customer = $_.Customer.Trim()
      Amount   = $amount
      Tax      = [math]::Round($amount * 0.18, 2)
      Total    = [math]::Round($amount * 1.18, 2)
    }
  }
```
Trims stray whitespace from `OrderId` and `Customer`, calculates 18% `Tax` and `Total`, and emits a clean typed `PSCustomObject` for every row.

Using `ForEach-Object` to build clean objects gives you full `.NET` string and math methods while streaming row by row without loading unnecessary intermediate copies.

### Step 4: Order and select final columns with `select-object`
```powershell
Import-Csv -Path .\orders.csv |
  Where-Object { $_.Status -eq 'Completed' -and [decimal]$_.Amount -gt 0 } |
  ForEach-Object {
    $amount = [decimal]$_.Amount
    [PSCustomObject]@{
      OrderId  = $_.OrderId.Trim()
      Customer = $_.Customer.Trim()
      Amount   = $amount
      Tax      = [math]::Round($amount * 0.18, 2)
      Total    = [math]::Round($amount * 1.18, 2)
    }
  } |
  Select-Object OrderId, Customer, Amount, Tax, Total
```
Enforces the exact column order (`OrderId`, `Customer`, `Amount`, `Tax`, `Total`) and drops any unintended extra properties before export.

Explicitly listing columns with `Select-Object` guarantees downstream tools or spreadsheets always receive a predictable schema.

### Step 5: Write the cleaned dataset to a new file with `export-csv`
```powershell
Import-Csv -Path .\orders.csv |
  Where-Object { $_.Status -eq 'Completed' -and [decimal]$_.Amount -gt 0 } |
  ForEach-Object {
    $amount = [decimal]$_.Amount
    [PSCustomObject]@{
      OrderId  = $_.OrderId.Trim()
      Customer = $_.Customer.Trim()
      Amount   = $amount
      Tax      = [math]::Round($amount * 0.18, 2)
      Total    = [math]::Round($amount * 1.18, 2)
    }
  } |
  Select-Object OrderId, Customer, Amount, Tax, Total |
  Export-Csv -Path .\orders-cleaned.csv -NoTypeInformation -Encoding UTF8
```
Saves the processed records into `.\orders-cleaned.csv` while leaving the original `.\orders.csv` completely untouched. Verify the output with `Import-Csv .\orders-cleaned.csv | Measure-Object`.

Writing to a new filename instead of overwriting `orders.csv` lets you compare row counts and re-run the pipeline safely if you adjust a filter or tax rate.

## References
- [import-csv command reference](/command/import-csv)
- [where-object command reference](/command/where-object)
- [foreach-object command reference](/command/foreach-object)
- [select-object command reference](/command/select-object)
- [export-csv command reference](/command/export-csv)

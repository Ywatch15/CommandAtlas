---
title: Windows Admin with PowerShell
audience: professional
level: Intermediate
estimatedWeeks: 10
icon: windows
summary: Objects, pipelines, services, ACLs and remoting with PowerShell.
status: draft
outcomes:
  - You can discover cmdlets, inspect object properties, and navigate drives in
    PowerShell.
  - You can filter, sort, transform, and export structured CSV data through
    pipelines.
  - You can manage files, processes, services, and Windows ACLs safely.
  - You can call REST APIs and audit folders directly from PowerShell.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: ps-help
    title: Discover cmdlets and help
    milestone: foundations
    minutes: 25
    requires: []
    summary: Query commands and inspect object members.
    why: PowerShell passes live objects, not raw text.
    items:
      - type: command
        ref: get-help
        title: get-help
      - type: command
        ref: get-command
        title: get-command
      - type: command
        ref: get-member
        title: get-member
  - id: ps-nav
    title: Navigate files and paths
    milestone: foundations
    minutes: 25
    requires: []
    summary: List items, move locations, and test paths.
    why: Verify paths exist before automating changes.
    items:
      - type: command
        ref: get-childitem
        title: get-childitem
      - type: command
        ref: set-location
        title: set-location
      - type: command
        ref: get-item
        title: get-item
      - type: command
        ref: test-path
        title: test-path
  - id: ps-items
    title: Create, copy and remove items
    milestone: foundations
    minutes: 30
    requires:
      - ps-nav
    summary: Manage files and folders with consistent verbs.
    why: Verb-Noun naming makes commands predictable.
    items:
      - type: command
        ref: new-item
        title: new-item
      - type: command
        ref: copy-item
        title: copy-item
      - type: command
        ref: remove-item
        title: remove-item
  - id: ps-content
    title: Read and write file content
    milestone: core
    minutes: 30
    requires:
      - ps-items
    summary: Inspect, overwrite, and append text files.
    why: Simple cmdlets replace external cat/echo tools.
    items:
      - type: command
        ref: get-content
        title: get-content
      - type: command
        ref: set-content
        title: set-content
      - type: command
        ref: add-content
        title: add-content
  - id: ps-select
    title: Select and sort properties
    milestone: core
    minutes: 35
    requires:
      - ps-help
    summary: Pick columns and order output objects cleanly.
    why: Filter early and format late in pipelines.
    items:
      - type: command
        ref: select-object
        title: select-object
      - type: command
        ref: sort-object
        title: sort-object
      - type: command
        ref: get-member
        title: get-member
  - id: ps-filter
    title: Filter and loop objects
    milestone: core
    minutes: 40
    requires:
      - ps-select
    summary: Use Where-Object and ForEach-Object cleanly.
    why: PowerShell pipelines excel at batch admin work.
    items:
      - type: command
        ref: where-object
        title: where-object
      - type: command
        ref: foreach-object
        title: foreach-object
      - type: command
        ref: select-object
        title: select-object
  - id: ps-csv
    title: Import and export CSV data
    milestone: core
    minutes: 35
    requires:
      - ps-filter
    summary: Process spreadsheets without opening Excel.
    why: Structured CSV pipelines preserve every column.
    items:
      - type: command
        ref: import-csv
        title: import-csv
      - type: command
        ref: export-csv
        title: export-csv
      - type: workflow
        ref: process-a-csv-in-powershell
        title: process a csv in powershell
  - id: ps-procs
    title: Inspect and start processes
    milestone: practitioner
    minutes: 35
    requires:
      - ps-filter
    summary: Monitor active processes and launch apps.
    why: Filter processes by CPU or memory cleanly.
    items:
      - type: command
        ref: get-process
        title: get-process
      - type: command
        ref: start-process
        title: start-process
      - type: command
        ref: where-object
        title: where-object
  - id: ps-services
    title: Manage Windows services
    milestone: practitioner
    minutes: 35
    requires:
      - ps-procs
    summary: Query service status and filter stopped services.
    why: Essential for diagnosing app outages on Windows.
    items:
      - type: command
        ref: get-service
        title: get-service
      - type: command
        ref: where-object
        title: where-object
      - type: command
        ref: sort-object
        title: sort-object
  - id: ps-web
    title: Call APIs and web endpoints
    milestone: practitioner
    minutes: 40
    requires:
      - ps-select
    summary: Fetch JSON APIs and raw web responses.
    why: Invoke-RestMethod parses JSON straight to objects.
    items:
      - type: command
        ref: invoke-restmethod
        title: invoke-restmethod
      - type: command
        ref: invoke-webrequest
        title: invoke-webrequest
      - type: command
        ref: select-object
        title: select-object
  - id: ps-acl-read
    title: Inspect NTFS folder ACLs
    milestone: practitioner
    minutes: 40
    requires:
      - ps-nav
    summary: Audit permissions with PowerShell and icacls.
    why: Catch overly broad shares before incidents.
    items:
      - type: command
        ref: get-acl
        title: get-acl
      - type: command
        ref: icacls
        title: icacls
      - type: workflow
        ref: audit-a-folder-in-powershell
        title: audit a folder in powershell
  - id: ps-acl-write
    title: Modify ACLs and ownership
    milestone: advanced
    minutes: 45
    requires:
      - ps-acl-read
    summary: Grant, update, and reclaim NTFS access safely.
    why: Explicit ACL automation beats manual GUI clicks.
    items:
      - type: command
        ref: set-acl
        title: set-acl
      - type: command
        ref: takeown
        title: takeown
      - type: command
        ref: icacls
        title: icacls
  - id: ps-clixml
    title: Serialize state with CLIXML
    milestone: advanced
    minutes: 35
    requires:
      - ps-acl-read
    summary: Back up and restore rich PowerShell objects.
    why: CLIXML preserves object types unlike plain CSV.
    items:
      - type: command
        ref: export-clixml
        title: export-clixml
      - type: command
        ref: import-clixml
        title: import-clixml
      - type: command
        ref: get-acl
        title: get-acl
  - id: ps-audit-wf
    title: Full folder audit pipeline
    milestone: advanced
    minutes: 45
    requires:
      - ps-csv
      - ps-acl-write
    summary: Combine ACLs, CSV exports, and filtering.
    why: Turn recurring compliance checks into one script.
    items:
      - type: workflow
        ref: audit-a-folder-in-powershell
        title: audit a folder in powershell
      - type: workflow
        ref: process-a-csv-in-powershell
        title: process a csv in powershell
      - type: command
        ref: export-csv
        title: export-csv
---

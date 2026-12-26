---
command: get-childitem
base: Get-ChildItem
style: powershell
platforms: [powershell]
source: authored
safety: null
status: draft
arguments:
  - id: path
    label: Location path
    placeholder: .
    required: false
    position: 0
    named: -Path
    explain: Directory path or wildcard pattern to inspect.
    quote: auto
options:
  - id: recurse
    flag: -Recurse
    long: null
    label: Search child folders
    explain: Walk all subdirectories recursively below the target path.
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: depth
    flag: -Depth
    long: null
    label: Maximum recursion depth
    explain: Limit how many folder levels -Recurse descends.
    group: Scope
    takesValue: true
    valueType: number
    valueLabel: Depth
    valuePlaceholder: "2"
    requires: [recurse]
    conflictsWith: []
    danger: null
  - id: filter
    flag: -Filter
    long: null
    label: Provider wildcard filter
    explain: Fast provider-side wildcard filter such as *.log or *.json.
    group: Matching
    takesValue: true
    valueLabel: Pattern
    valuePlaceholder: "*.log"
    requires: []
    conflictsWith: []
    danger: null
  - id: include
    flag: -Include
    long: null
    label: Include matching items
    explain: Return only items matching these wildcard patterns (repeat to add more).
    group: Matching
    takesValue: true
    repeatable: true
    valueLabel: Pattern
    valuePlaceholder: "*.ps1"
    requires: []
    conflictsWith: []
    danger: null
  - id: exclude
    flag: -Exclude
    long: null
    label: Exclude matching items
    explain: Omit items matching this wildcard pattern from output.
    group: Matching
    takesValue: true
    valueLabel: Pattern
    valuePlaceholder: "*.tmp"
    requires: []
    conflictsWith: []
    danger: null
  - id: force
    flag: -Force
    long: null
    label: Show hidden and system items
    explain: Include hidden files and system entries omitted by default.
    group: Visibility
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: file-only
    flag: -File
    long: null
    label: Files only
    explain: Return only file objects and skip directories.
    group: Visibility
    exclusiveGroup: entry-type
    takesValue: false
    requires: []
    conflictsWith: [dir-only]
    danger: null
  - id: dir-only
    flag: -Directory
    long: null
    label: Directories only
    explain: Return only directory objects and skip files.
    group: Visibility
    exclusiveGroup: entry-type
    takesValue: false
    requires: []
    conflictsWith: [file-only]
    danger: null
  - id: hidden
    flag: -Hidden
    long: null
    label: Hidden items only
    explain: Show only items carrying the Hidden attribute.
    group: Visibility
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Find log files recursively
    values:
      recurse: true
      filter: "*.log"
      file-only: true
      path: .
  - label: Top 2 folder levels
    values:
      recurse: true
      depth: "2"
      dir-only: true
      path: ./src
  - label: All hidden files
    values:
      force: true
      hidden: true
      path: "C:\\Projects"
examples:
  - values:
      recurse: true
      filter: "*.log"
      file-only: true
      path: .
    expect: "Get-ChildItem -Recurse -Filter *.log -File -Path ."
  - values:
      recurse: true
      depth: "2"
      dir-only: true
      path: ./src
    expect: "Get-ChildItem -Recurse -Depth 2 -Directory -Path ./src"
  - values:
      force: true
      hidden: true
      path: "C:\\My Projects"
    expect: "Get-ChildItem -Force -Hidden -Path 'C:\\My Projects'"
---

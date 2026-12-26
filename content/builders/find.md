---
command: find
base: find
style: posix
platforms: [unix]
source: authored
safety: "Avoid combining -delete with untested filters; preview matching paths before deleting."
status: draft
arguments:
  - id: root
    label: Start directory
    placeholder: .
    required: true
    position: 0
    explain: Root directory path where find begins traversing.
    quote: auto
options:
  - id: maxdepth
    flag: -maxdepth
    long: null
    label: Limit recursion depth
    explain: Descend at most N directory levels below the start path. Place before action flags such as -delete on GNU and BSD/macOS find.
    group: Scope
    takesValue: true
    valueType: number
    valueLabel: Levels
    valuePlaceholder: "2"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: type
    flag: -type
    long: null
    label: Filter by entry type
    explain: Match regular files (f), directories (d), or symbolic links (l).
    group: Matching
    takesValue: true
    choices: [f, d, l]
    valueLabel: Type
    valuePlaceholder: f
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: name
    flag: -name
    long: null
    label: Match filename (case-sensitive)
    explain: Match the base filename against a case-sensitive shell glob pattern.
    group: Matching
    exclusiveGroup: name-match
    takesValue: true
    valueLabel: Pattern
    valuePlaceholder: "*.log"
    joiner: space
    requires: []
    conflictsWith: [iname]
    danger: null
  - id: iname
    flag: -iname
    long: null
    label: Match filename (ignore case)
    explain: Match the base filename against a case-insensitive shell glob pattern.
    group: Matching
    exclusiveGroup: name-match
    takesValue: true
    valueLabel: Pattern
    valuePlaceholder: "*.png"
    joiner: space
    requires: []
    conflictsWith: [name]
    danger: null
  - id: size
    flag: -size
    long: null
    label: Filter by file size
    explain: Match files by size using prefixes + (greater) or - (smaller), such as +100M.
    group: Filters
    takesValue: true
    valueLabel: Size
    valuePlaceholder: "+100M"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: mtime
    flag: -mtime
    long: null
    label: Filter by days modified
    explain: Match files modified N×24 hours ago (for example -7 for the past week, +30 for older than 30 days).
    group: Filters
    takesValue: true
    valueLabel: Days
    valuePlaceholder: "-7"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: delete
    flag: null
    long: -delete
    label: Delete matching entries
    explain: Permanently unlink every matched file or empty directory without prompting (implies -depth on GNU and BSD/macOS find).
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Permanently deletes every matched file or empty directory without confirmation; preview matches without -delete first."
presets:
  - label: Find log files
    values:
      root: /var/log
      type: f
      name: "*.log"
  - label: Large files over 100M
    values:
      root: .
      type: f
      size: "+100M"
  - label: Images ignoring case
    values:
      root: ./assets
      maxdepth: "2"
      type: f
      iname: "*.png"
  - label: Delete old temp files
    values:
      root: /tmp
      maxdepth: "1"
      type: f
      mtime: "+30"
      delete: true
examples:
  - values:
      root: /var/log
      type: f
      name: "*.log"
    expect: "find -type f -name '*.log' /var/log"
  - values:
      root: .
      type: f
      size: "+100M"
    expect: "find -type f -size +100M ."
  - values:
      root: ./assets
      maxdepth: "2"
      type: f
      iname: "*.png"
    expect: "find -maxdepth 2 -type f -iname '*.png' ./assets"
  - values:
      root: /tmp
      maxdepth: "1"
      type: f
      mtime: "+30"
      delete: true
    expect: "find -delete -maxdepth 1 -type f -mtime +30 /tmp"
---

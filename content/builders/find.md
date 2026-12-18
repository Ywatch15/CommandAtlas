---
command: find
base: find
platforms: [unix]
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
    label: limit recursion depth
    explain: Descend at most N directory levels below the start path.
    group: Traversal
    takesValue: true
    valueLabel: Levels
    valuePlaceholder: "2"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: type
    flag: -type
    long: null
    label: filter by entry type
    explain: Match regular files (f), directories (d), or symlinks (l).
    group: Filters
    takesValue: true
    valueLabel: Type
    valuePlaceholder: f
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: name
    flag: -name
    long: null
    label: match filename glob
    explain: Match base filename against a case-sensitive shell glob pattern.
    group: Filters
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
    label: match filename case-insensitively
    explain: Match base filename against a case-insensitive shell glob pattern.
    group: Filters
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
    label: filter by size
    explain: Match files by size (for example +100M for larger than 100 MiB).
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
    label: filter by days modified
    explain: Match files modified N*24 hours ago (for example -7 for last 7 days, +30 for older than 30 days).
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
    label: delete matching entries
    explain: Permanently unlink every matched file or empty directory without confirmation.
    group: Actions
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Destructive: -delete permanently removes every matched path. Preview without -delete first."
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
  - label: Old temp files (danger)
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
      root: /tmp
      maxdepth: "1"
      type: f
      mtime: "+30"
      delete: true
    expect: "find -delete -maxdepth 1 -type f -mtime +30 /tmp"
---

---
command: ps
base: ps
style: posix
platforms: [unix]
source: authored
safety: null
status: draft
arguments: []
options:
  - id: all-unix
    flag: -e
    long: null
    label: Select all processes (UNIX)
    explain: List every running process on the system using standard UNIX syntax.
    group: Selection
    takesValue: false
    requires: []
    conflictsWith: [user, pid, command-name]
    danger: null
  - id: full-format
    flag: -f
    long: null
    label: Full-format columns
    explain: Display UID, PID, PPID, start time, and full command-line arguments.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: hierarchy
    flag: -H
    long: null
    label: Show process tree hierarchy
    explain: Visually indent child processes beneath their parent processes.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: user
    flag: -u
    long: null
    label: Filter by user
    explain: Show only processes owned by this username or numeric user ID.
    group: Selection
    takesValue: true
    valueLabel: Username
    valuePlaceholder: postgres
    joiner: space
    requires: []
    conflictsWith: [all-unix]
    danger: null
  - id: pid
    flag: -p
    long: null
    label: Filter by PID list
    explain: Display details for a specific PID or comma-separated list of PIDs.
    group: Selection
    takesValue: true
    valueLabel: PID(s)
    valuePlaceholder: "1234,5678"
    joiner: space
    requires: []
    conflictsWith: [all-unix]
    danger: null
  - id: command-name
    flag: -C
    long: null
    label: Filter by command name
    explain: Select processes matching an exact executable name (GNU/Linux procps only; unavailable on BSD/macOS).
    group: Selection
    takesValue: true
    valueLabel: Name
    valuePlaceholder: nginx
    joiner: space
    requires: []
    conflictsWith: [all-unix]
    danger: null
  - id: columns
    flag: -o
    long: null
    label: Custom output columns
    explain: Choose exact columns such as pid,ppid,pcpu,pmem,comm.
    group: Output
    takesValue: true
    valueLabel: Columns
    valuePlaceholder: "pid,pmem,comm"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: sort
    flag: null
    long: --sort
    label: Sort by column
    explain: Sort rows by a column name; prefix with - for descending order (GNU/Linux procps only).
    group: Output
    takesValue: true
    valueLabel: Sort key
    valuePlaceholder: "-%mem"
    joiner: equals
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: All processes full format
    values:
      all-unix: true
      full-format: true
  - label: Process tree view
    values:
      all-unix: true
      full-format: true
      hierarchy: true
  - label: Top memory consumers
    values:
      all-unix: true
      columns: "pid,pmem,comm"
      sort: "-%mem"
examples:
  - values:
      all-unix: true
      full-format: true
    expect: "ps -ef"
  - values:
      all-unix: true
      full-format: true
      hierarchy: true
    expect: "ps -efH"
  - values:
      all-unix: true
      columns: "pid,pmem,comm"
      sort: "-%mem"
    expect: "ps -e -o pid,pmem,comm --sort=-%mem"
  - values:
      command-name: nginx
      full-format: true
    expect: "ps -f -C nginx"
---

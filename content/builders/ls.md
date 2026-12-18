---
command: ls
base: ls
platforms: [unix]
safety: null
status: draft
arguments:
  - id: path
    label: Directory or file
    placeholder: .
    required: false
    position: 0
    explain: Target directory or file path (defaults to the current directory when omitted).
    quote: auto
options:
  - id: long-format
    flag: -l
    long: null
    label: use long listing format
    explain: Show permissions, link count, owner, group, size, and timestamp for each entry.
    group: Display
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: all
    flag: -a
    long: --all
    label: include hidden dotfiles
    explain: Do not ignore entries starting with a dot (including . and ..).
    group: Visibility
    takesValue: false
    requires: []
    conflictsWith: [almost-all]
    danger: null
  - id: almost-all
    flag: -A
    long: --almost-all
    label: show hidden except . and ..
    explain: Show hidden dotfiles while omitting the implied . and .. entries.
    group: Visibility
    takesValue: false
    requires: []
    conflictsWith: [all]
    danger: null
  - id: human-readable
    flag: -h
    long: --human-readable
    label: human-readable sizes
    explain: Print file sizes using units like K, M, and G (used alongside long listing -l).
    group: Display
    takesValue: false
    requires: [long-format]
    conflictsWith: []
    danger: null
  - id: sort-time
    flag: -t
    long: null
    label: sort by modified time
    explain: Sort entries by modification time, newest first.
    group: Sorting
    takesValue: false
    requires: []
    conflictsWith: [sort-size]
    danger: null
  - id: sort-size
    flag: -S
    long: null
    label: sort by file size
    explain: Sort entries by file size, largest first.
    group: Sorting
    takesValue: false
    conflictsWith: [sort-time]
    danger: null
  - id: reverse
    flag: -r
    long: --reverse
    label: reverse sort order
    explain: Reverse the active sort order (for example, oldest or smallest first).
    group: Sorting
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Detailed human-readable list
    values:
      long-format: true
      all: true
      human-readable: true
      path: .
  - label: Newest files first
    values:
      long-format: true
      human-readable: true
      sort-time: true
      path: /var/log
  - label: Largest files first
    values:
      long-format: true
      human-readable: true
      sort-size: true
      path: .
examples:
  - values:
      long-format: true
      all: true
      human-readable: true
      path: .
    expect: "ls -lah ."
  - values:
      long-format: true
      sort-time: true
      human-readable: true
      path: /var/log
    expect: "ls -lht /var/log"
  - values:
      almost-all: true
      sort-size: true
      reverse: true
      human-readable: true
    expect: "ls -lAhSr"
---

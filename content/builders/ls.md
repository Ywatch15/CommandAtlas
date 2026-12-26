---
command: ls
base: ls
style: posix
platforms: [unix]
source: authored
safety: null
status: draft
arguments:
  - id: path
    label: Directory or file
    placeholder: .
    required: false
    position: 0
    explain: Target directory or file path (defaults to the current folder when omitted).
    quote: auto
options:
  - id: long-format
    flag: -l
    long: null
    label: Use long listing format
    explain: Display permissions, links, owner, group, size, and timestamp for each entry.
    group: Display
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: all
    flag: -a
    long: --all
    label: Show all hidden files
    explain: Include entries starting with a dot, including . and .. (long flag --all is GNU only; macOS/BSD uses -a).
    group: Visibility
    exclusiveGroup: visibility
    takesValue: false
    requires: []
    conflictsWith: [almost-all]
    danger: null
  - id: almost-all
    flag: -A
    long: --almost-all
    label: Show hidden except . and ..
    explain: Include dotfiles while omitting . and .. (long flag --almost-all is GNU only; macOS/BSD uses -A).
    group: Visibility
    exclusiveGroup: visibility
    takesValue: false
    requires: []
    conflictsWith: [all]
    danger: null
  - id: human-readable
    flag: -h
    long: --human-readable
    label: Show readable file sizes
    explain: Format file sizes in units like K, M, and G alongside -l (long flag --human-readable is GNU only; macOS/BSD uses -h).
    group: Display
    takesValue: false
    requires: [long-format]
    conflictsWith: []
    danger: null
  - id: sort-time
    flag: -t
    long: null
    label: Sort newest first
    explain: Sort entries by modification time with the most recently changed files first.
    group: Sorting
    exclusiveGroup: sort
    takesValue: false
    requires: []
    conflictsWith: [sort-size]
    danger: null
  - id: sort-size
    flag: -S
    long: null
    label: Sort largest first
    explain: Sort entries by file size with the largest files first.
    group: Sorting
    exclusiveGroup: sort
    takesValue: false
    requires: []
    conflictsWith: [sort-time]
    danger: null
  - id: reverse
    flag: -r
    long: --reverse
    label: Reverse sort order
    explain: Reverse the active sort order, such as oldest or smallest first (long flag --reverse is GNU only; macOS/BSD uses -r).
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
  - values:
      long-format: true
      sort-time: true
      reverse: true
      path: ./logs
    expect: "ls -ltr ./logs"
---

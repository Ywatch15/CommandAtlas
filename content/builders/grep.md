---
command: grep
base: grep
platforms: [unix]
safety: null
status: draft
arguments:
  - id: pattern
    label: Search pattern
    placeholder: TODO
    required: true
    position: 0
    explain: Text or regular expression to match against each line.
    quote: auto
  - id: target
    label: Path
    placeholder: src/
    required: false
    position: 1
    explain: File or directory to search (reads stdin when omitted).
    quote: auto
options:
  - id: recursive
    flag: -r
    long: --recursive
    label: search recursively
    explain: Recurse into subdirectories when a directory path is given.
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: line-number
    flag: -n
    long: --line-number
    label: show line numbers
    explain: Prefix each matching line with its 1-based line number.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: ignore-case
    flag: -i
    long: --ignore-case
    label: ignore case
    explain: Match uppercase and lowercase letters identically.
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: whole-word
    flag: -w
    long: --word-regexp
    label: match whole words
    explain: Require matches to form complete words bounded by non-word characters.
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: extended
    flag: -E
    long: --extended-regexp
    label: use extended regex
    explain: Interpret the pattern as an Extended Regular Expression (no backslashes for +, ?, |).
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: [fixed-strings]
    danger: null
  - id: fixed-strings
    flag: -F
    long: --fixed-strings
    label: match literal text
    explain: Treat the pattern as plain literal text instead of a regular expression.
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: [extended]
    danger: null
  - id: invert
    flag: -v
    long: --invert-match
    label: invert match
    explain: Print lines that do NOT match the pattern.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: files-only
    flag: -l
    long: --files-with-matches
    label: list filenames only
    explain: Print only the names of files that contain at least one match.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [line-number]
    danger: null
  - id: include-glob
    flag: null
    long: --include
    label: filter by file glob
    explain: Only search files matching this glob pattern (requires recursive search).
    group: Scope
    takesValue: true
    valueLabel: Glob
    valuePlaceholder: "*.ts"
    joiner: equals
    requires: [recursive]
    conflictsWith: []
    danger: null
presets:
  - label: Find TODOs in source
    values:
      recursive: true
      line-number: true
      ignore-case: true
      pattern: TODO
      target: src/
  - label: List files containing secret
    values:
      recursive: true
      files-only: true
      ignore-case: true
      pattern: API_KEY
      target: .
  - label: Literal match with spaces
    values:
      fixed-strings: true
      line-number: true
      pattern: connection refused
      target: app.log
examples:
  - values:
      recursive: true
      line-number: true
      ignore-case: true
      pattern: TODO
      target: src/
    expect: "grep -rni TODO src/"
  - values:
      recursive: true
      files-only: true
      ignore-case: true
      pattern: API_KEY
      target: .
    expect: "grep -ril API_KEY ."
  - values:
      fixed-strings: true
      line-number: true
      include-glob: "*.js"
      pattern: "connection refused"
      target: src/
    expect: "grep -rnF --include='*.js' 'connection refused' src/"
---

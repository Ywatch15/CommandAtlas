---
command: grep
base: grep
style: posix
platforms: [unix]
source: authored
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
    explain: File or directory to search (reads standard input when omitted).
    quote: auto
options:
  - id: recursive
    flag: -r
    long: --recursive
    label: Search subfolders recursively
    explain: Descend into subdirectories when searching a directory path.
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: line-number
    flag: -n
    long: --line-number
    label: Show line numbers
    explain: Prefix each matching line with its 1-based line number in the file.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: ignore-case
    flag: -i
    long: --ignore-case
    label: Ignore letter case
    explain: Treat uppercase and lowercase letters as equal when matching.
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: whole-word
    flag: -w
    long: --word-regexp
    label: Match whole words only
    explain: Match only complete words bounded by non-word characters.
    group: Matching
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: extended
    flag: -E
    long: --extended-regexp
    label: Use extended regex
    explain: Interpret the pattern as an extended regular expression without escaping +, ?, or |.
    group: Matching
    exclusiveGroup: pattern-mode
    takesValue: false
    requires: []
    conflictsWith: [fixed-strings]
    danger: null
  - id: fixed-strings
    flag: -F
    long: --fixed-strings
    label: Match literal text
    explain: Treat the pattern as plain literal text rather than a regular expression.
    group: Matching
    exclusiveGroup: pattern-mode
    takesValue: false
    requires: []
    conflictsWith: [extended]
    danger: null
  - id: invert
    flag: -v
    long: --invert-match
    label: Show non-matching lines
    explain: Print lines that do not match the search pattern.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: files-only
    flag: -l
    long: --files-with-matches
    label: List filenames only
    explain: Print only the paths of files containing at least one match.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [line-number]
    danger: null
  - id: include-glob
    flag: null
    long: --include
    label: Limit to filename glob
    explain: Search only files matching this glob pattern when recursing (supported on GNU grep and modern BSD/macOS grep).
    group: Scope
    takesValue: true
    repeatable: true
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
  - label: List files with API_KEY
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
  - label: Filter JS and TS files
    values:
      recursive: true
      line-number: true
      include-glob: ["*.js", "*.ts"]
      pattern: export
      target: src/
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
      include-glob: ["*.js"]
      pattern: "connection refused"
      target: src/
    expect: "grep -rnF --include='*.js' 'connection refused' src/"
  - values:
      recursive: true
      line-number: true
      include-glob: ["*.js", "*.ts"]
      pattern: export
      target: src/
    expect: "grep -rn --include='*.js' --include='*.ts' export src/"
---

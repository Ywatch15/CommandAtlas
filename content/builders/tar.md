---
command: tar
base: tar
platforms: [unix]
safety: "Extracting untrusted archives can overwrite existing files; inspect contents with -t first."
status: draft
arguments:
  - id: targets
    label: Files or directories
    placeholder: ./src
    required: false
    position: 0
    explain: Source files/directories to archive (when creating) or specific paths to extract.
    quote: auto
options:
  - id: create
    flag: -c
    long: --create
    label: create new archive
    explain: Create a new tar archive from the specified files or directories.
    group: Mode
    takesValue: false
    requires: []
    conflictsWith: [extract, list]
    danger: null
  - id: extract
    flag: -x
    long: --extract
    label: extract archive
    explain: Extract files from an existing tar archive into the current or target directory.
    group: Mode
    takesValue: false
    requires: []
    conflictsWith: [create, list]
    danger: "Overwrites matching files in the destination directory without prompting."
  - id: list
    flag: -t
    long: --list
    label: list archive contents
    explain: List files stored in an archive without extracting them.
    group: Mode
    takesValue: false
    requires: []
    conflictsWith: [create, extract]
    danger: null
  - id: gzip
    flag: -z
    long: --gzip
    label: compress/decompress with gzip
    explain: Filter the archive through gzip (.tar.gz / .tgz).
    group: Compression
    takesValue: false
    requires: []
    conflictsWith: [xz]
    danger: null
  - id: xz
    flag: -J
    long: --xz
    label: compress/decompress with xz
    explain: Filter the archive through xz (.tar.xz).
    group: Compression
    takesValue: false
    requires: []
    conflictsWith: [gzip]
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: verbose output
    explain: Print each processed filename as it is archived or extracted.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: archive-file
    flag: -f
    long: --file
    label: archive filename
    explain: Specify the archive file path to read or write.
    group: Target
    takesValue: true
    valueLabel: Archive path
    valuePlaceholder: backup.tar.gz
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: directory
    flag: -C
    long: --directory
    label: change to directory
    explain: Change to this directory before archiving or extracting.
    group: Target
    takesValue: true
    valueLabel: Directory
    valuePlaceholder: /tmp/out
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: exclude
    flag: null
    long: --exclude
    label: exclude pattern
    explain: Skip files matching the specified pattern when creating or extracting.
    group: Filters
    takesValue: true
    valueLabel: Pattern
    valuePlaceholder: node_modules
    joiner: equals
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Create gzip archive
    values:
      create: true
      gzip: true
      verbose: true
      archive-file: backup.tar.gz
      targets: ./src
  - label: Extract into folder
    values:
      extract: true
      gzip: true
      verbose: true
      archive-file: backup.tar.gz
      directory: /tmp/restore
  - label: List archive contents
    values:
      list: true
      gzip: true
      archive-file: backup.tar.gz
examples:
  - values:
      create: true
      gzip: true
      verbose: true
      archive-file: backup.tar.gz
      targets: ./src
    expect: "tar -czv -f backup.tar.gz ./src"
  - values:
      extract: true
      gzip: true
      verbose: true
      archive-file: backup.tar.gz
      directory: /tmp/restore
    expect: "tar -xzv -f backup.tar.gz -C /tmp/restore"
  - values:
      list: true
      gzip: true
      exclude: node_modules
      archive-file: backup.tar.gz
    expect: "tar -tz -f backup.tar.gz --exclude=node_modules"
---

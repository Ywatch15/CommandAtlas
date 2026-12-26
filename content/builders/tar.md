---
command: tar
base: tar
style: posix
platforms: [unix]
source: authored
safety: "Extracting untrusted archives can overwrite existing files; inspect contents with -t first."
status: draft
arguments:
  - id: targets
    label: Files or directories
    placeholder: ./src
    required: false
    position: 0
    repeatable: true
    explain: Source files or folders to archive when creating, or specific paths to extract.
    quote: auto
options:
  - id: create
    flag: -c
    long: --create
    label: Create a new archive
    explain: Build a new tar archive from the files or directories you specify.
    group: Mode
    exclusiveGroup: mode
    takesValue: false
    requires: []
    conflictsWith: [extract, list]
    danger: null
  - id: extract
    flag: -x
    long: --extract
    label: Extract an archive
    explain: Unpack files from an existing archive into the current or chosen directory.
    group: Mode
    exclusiveGroup: mode
    takesValue: false
    requires: []
    conflictsWith: [create, list]
    danger: "Overwrites matching files in the destination directory without prompting."
  - id: list
    flag: -t
    long: --list
    label: List archive contents
    explain: Print the file names stored inside an archive without extracting them.
    group: Mode
    exclusiveGroup: mode
    takesValue: false
    requires: []
    conflictsWith: [create, extract]
    danger: null
  - id: gzip
    flag: -z
    long: --gzip
    label: Compress with gzip
    explain: Filter the archive through gzip (.tar.gz or .tgz).
    group: Compression
    exclusiveGroup: compression
    takesValue: false
    requires: []
    conflictsWith: [xz]
    danger: null
  - id: xz
    flag: -J
    long: --xz
    label: Compress with xz
    explain: Filter the archive through xz (.tar.xz); supported on GNU tar and modern BSD/macOS tar.
    group: Compression
    exclusiveGroup: compression
    takesValue: false
    requires: []
    conflictsWith: [gzip]
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: List processed files
    explain: Print each file path as it is added, listed, or extracted.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: archive-file
    flag: -f
    long: --file
    label: Archive filename
    explain: Path to the archive file to create, read, or extract.
    group: Files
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
    label: Change to directory
    explain: Switch to this directory before reading or extracting archive paths.
    group: Files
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
    label: Exclude matching pattern
    explain: Skip files matching this pattern when archiving or extracting (GNU and BSD/macOS tar).
    group: Scope
    takesValue: true
    repeatable: true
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
      targets: ["./src"]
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
  - label: Archive multiple folders
    values:
      create: true
      gzip: true
      exclude: ["node_modules"]
      archive-file: project.tar.gz
      targets: ["./src", "./docs"]
examples:
  - values:
      create: true
      gzip: true
      verbose: true
      archive-file: backup.tar.gz
      targets: ["./src"]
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
      exclude: ["node_modules"]
      archive-file: backup.tar.gz
    expect: "tar -tz -f backup.tar.gz --exclude=node_modules"
  - values:
      create: true
      gzip: true
      exclude: ["node_modules"]
      archive-file: project.tar.gz
      targets: ["./src", "./docs"]
    expect: "tar -cz -f project.tar.gz --exclude=node_modules ./src ./docs"
---

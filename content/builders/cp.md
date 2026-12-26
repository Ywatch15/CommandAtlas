---
command: cp
base: cp
style: posix
platforms: [unix]
source: authored
safety: "By default cp overwrites existing destination files without prompting; use -i when unsure."
status: draft
arguments:
  - id: source
    label: Source path
    placeholder: config.ini
    required: true
    position: 0
    explain: File or directory to copy from.
    quote: auto
  - id: destination
    label: Destination path
    placeholder: config.ini.bak
    required: true
    position: 1
    explain: Target filename or folder to copy into.
    quote: auto
options:
  - id: recursive
    flag: -r
    long: --recursive
    label: Copy directories recursively
    explain: Copy folders and all nested contents inside them (required when the source is a directory).
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: [archive]
    danger: null
  - id: archive
    flag: -a
    long: --archive
    label: Archive copy (preserve all)
    explain: Recursively copy while preserving symlinks, modes, ownership, and timestamps (GNU and modern BSD/macOS cp).
    group: Metadata
    takesValue: false
    requires: []
    conflictsWith: [recursive]
    danger: null
  - id: preserve
    flag: -p
    long: null
    label: Preserve mode & timestamps
    explain: Retain original permissions, ownership (where allowed), and timestamps on the copy.
    group: Metadata
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: interactive
    flag: -i
    long: --interactive
    label: Prompt before overwriting
    explain: Ask for y/N confirmation before replacing an existing destination file.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: [force]
    danger: null
  - id: force
    flag: -f
    long: --force
    label: Force overwrite destination
    explain: Remove and recreate an existing unwritable destination file during copy.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: [interactive]
    danger: "Deletes and overwrites existing destination files without prompting."
  - id: update
    flag: -u
    long: --update
    label: Copy only newer files
    explain: Copy only when the source is newer than the destination or missing (GNU cp only; unavailable on BSD/macOS).
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: List copied files
    explain: Print each source and destination path as it is copied.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Safe folder copy
    values:
      recursive: true
      interactive: true
      verbose: true
      source: ./src
      destination: ./src-backup
  - label: Archive backup
    values:
      archive: true
      verbose: true
      source: /var/www
      destination: /mnt/backup/
  - label: Copy config preserving mode
    values:
      preserve: true
      interactive: true
      source: config.ini
      destination: config.ini.bak
examples:
  - values:
      recursive: true
      interactive: true
      verbose: true
      source: ./src
      destination: ./src-backup
    expect: "cp -riv ./src ./src-backup"
  - values:
      archive: true
      verbose: true
      source: /var/www
      destination: /mnt/backup/
    expect: "cp -av /var/www /mnt/backup/"
  - values:
      preserve: true
      interactive: true
      source: config.ini
      destination: config.ini.bak
    expect: "cp -pi config.ini config.ini.bak"
---

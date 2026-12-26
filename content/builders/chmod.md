---
command: chmod
base: chmod
style: posix
platforms: [unix]
source: authored
safety: "Avoid running chmod -R 777; grant only the minimum permissions required for the owner or group."
status: draft
arguments:
  - id: mode
    label: Permission mode
    placeholder: "644"
    required: true
    position: 0
    explain: Octal mode (like 644, 755, 600) or symbolic change (like u+x, g-w).
    quote: auto
  - id: target
    label: File or directory
    placeholder: script.sh
    required: true
    position: 1
    repeatable: true
    explain: One or more file or folder paths whose permissions you want to update.
    quote: auto
options:
  - id: recursive
    flag: -R
    long: --recursive
    label: Apply recursively to folders
    explain: Change permissions on the directory and every file and subfolder inside it (GNU and BSD/macOS).
    group: Scope
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Changes permissions across every nested file and directory; double-check the target path first."
  - id: changes
    flag: -c
    long: --changes
    label: Report changed items only
    explain: Print output only when a file's permissions actually change (GNU chmod only; BSD/macOS uses -v).
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [verbose]
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: Show every processed item
    explain: Print a message for every file checked, whether or not its mode changed.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [changes]
    danger: null
  - id: silent
    flag: -f
    long: --silent
    label: Suppress most error messages
    explain: Hide errors such as permission denied on unowned files.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Hides failure warnings so missed files may stay misconfigured silently."
  - id: reference
    flag: null
    long: --reference
    label: Copy mode from reference file
    explain: Apply the exact mode bits of another file (GNU chmod only; macOS/BSD lacks --reference).
    group: Mode
    takesValue: true
    valueType: path
    valueLabel: Reference file
    valuePlaceholder: good.txt
    joiner: equals
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Make script executable
    values:
      changes: true
      mode: u+x
      target: ["deploy.sh"]
  - label: Lock private SSH key
    values:
      verbose: true
      mode: "600"
      target: ["~/.ssh/id_ed25519"]
  - label: Shared web directory
    values:
      recursive: true
      mode: "755"
      target: ["/var/www/site"]
examples:
  - values:
      changes: true
      mode: u+x
      target: ["deploy.sh"]
    expect: "chmod -c u+x deploy.sh"
  - values:
      verbose: true
      mode: "600"
      target: ["~/.ssh/id_ed25519"]
    expect: "chmod -v 600 ~/.ssh/id_ed25519"
  - values:
      recursive: true
      mode: "755"
      target: ["/var/www/site"]
    expect: "chmod -R 755 /var/www/site"
---

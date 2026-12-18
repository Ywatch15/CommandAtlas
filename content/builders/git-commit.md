---
command: git-commit
base: git commit
platforms: [unix]
safety: "Using --amend rewrites the latest commit hash; avoid amending commits already pushed to a shared branch."
status: draft
arguments:
  - id: pathspec
    label: Pathspec
    placeholder: src/
    required: false
    position: 0
    explain: Limit the commit to specific file paths without changing the staging area for other files.
    quote: auto
options:
  - id: all
    flag: -a
    long: --all
    label: stage modified tracked files
    explain: Automatically stage all modified and deleted tracked files before committing (does not add untracked files).
    group: Staging
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: signoff
    flag: -s
    long: --signoff
    label: add Signed-off-by trailer
    explain: Append a Signed-off-by line at the end of the commit message.
    group: Metadata
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: show diff in editor
    explain: Show unified diff of changes at the bottom of the commit message template.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: amend
    flag: null
    long: --amend
    label: replace previous commit
    explain: Rewrite the tip of the current branch by combining staged changes with the previous commit.
    group: History
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Rewrites commit history and changes the commit SHA; never amend commits already shared with teammates."
  - id: no-edit
    flag: null
    long: --no-edit
    label: keep existing commit message
    explain: Reuse the previous commit message without launching an editor (typically with --amend).
    group: Message
    takesValue: false
    requires: [amend]
    conflictsWith: [message]
    danger: null
  - id: no-verify
    flag: null
    long: --no-verify
    label: skip git hooks
    explain: Bypass pre-commit and commit-msg hooks when creating the commit.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Skips pre-commit lint, formatting, and security checks."
  - id: message
    flag: -m
    long: --message
    label: commit message
    explain: Use the given string as the commit message instead of opening an editor.
    group: Message
    takesValue: true
    valueLabel: Message
    valuePlaceholder: "feat: add command builder"
    joiner: space
    requires: []
    conflictsWith: [no-edit]
    danger: null
presets:
  - label: Standard commit with message
    values:
      all: true
      message: "feat: add healthcheck"
  - label: Amend keeping message
    values:
      amend: true
      no-edit: true
  - label: Signed-off commit on path
    values:
      signoff: true
      message: "fix: handle empty string"
      pathspec: src/
examples:
  - values:
      all: true
      message: "feat: add healthcheck"
    expect: "git commit -a -m 'feat: add healthcheck'"
  - values:
      amend: true
      no-edit: true
    expect: "git commit --amend --no-edit"
  - values:
      all: true
      signoff: true
      message: "fix: handle 'quotes' cleanly"
      pathspec: src/
    expect: "git commit -as -m 'fix: handle '\\''quotes'\\'' cleanly' src/"
---

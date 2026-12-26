---
command: git-commit
base: git commit
style: posix
platforms: [unix]
source: authored
safety: "Using --amend rewrites the latest commit hash; avoid amending commits already pushed to a shared branch."
status: draft
arguments:
  - id: pathspec
    label: Pathspec
    placeholder: src/
    required: false
    position: 0
    explain: Limit the commit to specific file paths without unstaging unrelated changes.
    quote: auto
options:
  - id: all
    flag: -a
    long: --all
    label: Stage modified tracked files
    explain: Automatically stage all modified and deleted tracked files before committing (does not add new untracked files).
    group: Staging
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: signoff
    flag: -s
    long: --signoff
    label: Add Signed-off-by line
    explain: Append a Signed-off-by trailer with your Git user name and email to the commit message.
    group: Metadata
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: Show diff in editor
    explain: Display the unified diff of staged changes inside the commit message editor template.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: amend
    flag: null
    long: --amend
    label: Replace previous commit
    explain: Combine staged changes into the previous commit and produce a new commit SHA.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Rewrites the previous commit hash; never amend commits already pushed to a shared branch."
  - id: no-edit
    flag: null
    long: --no-edit
    label: Keep previous commit message
    explain: Reuse the existing commit message without opening an editor when amending.
    group: Message
    takesValue: false
    requires: [amend]
    conflictsWith: [message]
    danger: null
  - id: no-verify
    flag: null
    long: --no-verify
    label: Skip Git hooks
    explain: Bypass pre-commit and commit-msg hooks when creating the commit.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Skips pre-commit lint, formatting, and security checks."
  - id: message
    flag: -m
    long: --message
    label: Commit message
    explain: Supply the commit message inline instead of launching an editor.
    group: Message
    takesValue: true
    valueLabel: Message
    valuePlaceholder: "feat: add command builder"
    joiner: space
    requires: []
    conflictsWith: [no-edit]
    danger: null
presets:
  - label: Commit tracked changes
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
  - values:
      verbose: true
      all: true
      message: "chore: update docs"
    expect: "git commit -av -m 'chore: update docs'"
---

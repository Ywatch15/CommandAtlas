---
slug: how-bad-command
question: 'How do I run a missing command?'
alsoAsked:
  - 'run nonexistent tool'
  - 'broken task fixture one'
  - 'broken task fixture two'
  - 'broken task fixture three'
  - 'broken task fixture four'
category: linux
difficulty: beginner
supportedOS: [linux]
commands: [nonexistent-fake-cli]
relatedTasks: []
status: draft
---

## Short answer

This intentionally broken fixture references a command slug that does not exist.

## Steps

1. Observe stage 03 fail on `R08-task-commands-exist`.

## How it works

Used by `scripts/tests/pipeline-stages.test.js`.

## Variations

None.

## Common mistakes

Referencing non-existent command slugs.

## See also

`how-find-large-files`.

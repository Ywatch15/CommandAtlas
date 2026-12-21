---
id: chmod-u-plus-x
title: Make a Script Executable (chmod u+x)
engine: permission-cube
commands: [chmod]
level: beginner
summary: Add only the owner execute bit with symbolic u+x without touching existing read or write bits.
steps:
  - op: init 644
    caption: A newly saved script starts at 644 (rw-r--r--), missing the execute bit.
    highlight: [owner-r, owner-w]
  - op: chmod u+x
    caption: Symbolic u+x flips on only the owner execute bit, resulting in 744 (rwxr--r--).
    highlight: [owner-x]
status: published
---

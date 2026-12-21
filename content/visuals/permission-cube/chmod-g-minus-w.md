---
id: chmod-g-minus-w
title: Revoke Group Write Access (chmod g-w)
engine: permission-cube
commands: [chmod]
level: intermediate
summary: Remove write permission from the file group with g-w while keeping owner and read access intact.
steps:
  - op: init 664
    caption: Start with 664 (rw-rw-r--) where both owner and group can edit the file.
    highlight: [owner-w, group-w]
  - op: chmod g-w
    caption: Symbolic g-w clears only the group write bit, leaving 644 (rw-r--r--).
    highlight: [group-r]
status: published
---

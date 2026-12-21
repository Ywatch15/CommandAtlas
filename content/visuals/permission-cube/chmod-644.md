---
id: chmod-644
title: Standard Readable File (644)
engine: permission-cube
commands: [chmod]
level: beginner
summary: Understand why 644 is the standard permission mode for regular text, config, and web files.
steps:
  - op: init 755
    caption: Start from an executable 755 file where all execute bits are active.
    highlight: [owner-x, group-x, other-x]
  - op: chmod 644
    caption: Set 6 (rw-) for owner and 4 (r--) for group and others, stripping all execute bits.
    highlight: [owner-r, owner-w, group-r, other-r]
status: published
---

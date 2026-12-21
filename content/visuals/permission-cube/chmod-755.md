---
id: chmod-755
title: Executable Script Permissions (755)
engine: permission-cube
commands: [chmod]
level: beginner
summary: See how octal 755 grants full rwx to the owner while giving group and others read and execute access.
steps:
  - op: init 000
    caption: Start with all nine permission bits cleared (000).
    highlight: []
  - op: chmod 700
    caption: Set the owner digit to 7 (4+2+1) to grant read, write, and execute.
    highlight: [owner-r, owner-w, owner-x]
  - op: chmod 755
    caption: Set group and other digits to 5 (4+1) so everyone can read and run the script.
    highlight: [group-r, group-x, other-r, other-x]
status: published
---

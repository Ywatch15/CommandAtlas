---
id: umask-022
title: Default umask 022 Effect on New Files
engine: permission-cube
commands: [umask, chmod]
level: intermediate
summary: See how umask 022 masks out group and other write bits (666 & ~022 = 644) when creating a file.
steps:
  - op: init 666
    caption: Programs request base mode 666 (rw-rw-rw-) when creating a new regular file.
    highlight: [owner-r, owner-w, group-r, group-w, other-r, other-w]
  - op: umask 022
    caption: Configure umask 022 to block write bits (2) for group and others.
    highlight: []
  - op: create-file 666
    caption: Applying ~022 to 666 produces final mode 644 (rw-r--r--) automatically.
    highlight: [owner-r, owner-w, group-r, other-r]
status: published
---

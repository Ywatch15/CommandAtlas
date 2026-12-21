---
id: chmod-600
title: Private SSH Key & Secret Mode (600)
engine: permission-cube
commands: [chmod]
level: beginner
summary: Lock down private keys and .env secrets to 600 so group and other users have zero access.
steps:
  - op: init 644
    caption: Start with 644 where group and other users can still read the file.
    highlight: [group-r, other-r]
  - op: chmod 600
    caption: Clear group and other bits to 00 so only the owner can read and write.
    highlight: [owner-r, owner-w]
status: published
---

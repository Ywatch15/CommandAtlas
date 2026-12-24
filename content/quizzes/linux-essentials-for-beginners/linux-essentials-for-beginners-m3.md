---
title: Module 3 quiz — Users, permissions, and ownership
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which numeric permission mode gives the owner read/write/execute, and group and others read/execute only?
    options: ["644", "755", "700", "777"]
    answer: 1
    explain: "`7` is `rwx` (`4+2+1`) and `5` is `r-x` (`4+1`), so `755` produces `rwxr-xr-x`. `644` omits execute permission for everyone."
    commandRef: chmod
  - id: q2
    type: mcq
    prompt: You want to make `deploy.sh` executable for your own user without changing group or other permissions. Which command is best?
    options: ["chmod 777 deploy.sh", "chmod u+x deploy.sh", "chmod o+x deploy.sh", "chown +x deploy.sh"]
    answer: 1
    explain: "`chmod u+x` adds only the owner execute bit. `chmod 777` exposes write and execute permissions to every local user unnecessarily."
    commandRef: chmod
  - id: q3
    type: predict
    prompt: With `umask 022`, what permissions does a newly created directory get by default?
    code: "umask 022 && mkdir demo"
    options: ["777 (rwxrwxrwx)", "755 (rwxr-xr-x)", "644 (rw-r--r--)", "600 (rw-------)"]
    answer: 1
    explain: "Directories start from `777`; subtracting `umask 022` removes group and other write bits, leaving `755` (`rwxr-xr-x`). `644` applies to regular files (`666 - 022`)."
    commandRef: umask
  - id: q4
    type: predict
    prompt: With `umask 022`, what permissions does a newly created regular file get by default?
    code: "umask 022 && touch notes.txt"
    options: ["755 (rwxr-xr-x)", "644 (rw-r--r--)", "666 (rw-rw-rw-)", "600 (rw-------)"]
    answer: 1
    explain: "Regular files start from `666` (no execute bits); subtracting `022` leaves `644` (`rw-r--r--`). Files do not receive execute permission automatically."
    commandRef: umask
  - id: q5
    type: mcq
    prompt: Which mode should you use for a private SSH key or secret file that only your user should read and write?
    options: ["644", "600", "755", "666"]
    answer: 1
    explain: "`600` (`rw-------`) restricts both reading and writing to the owner. `644` lets every other local user read the secret."
    commandRef: chmod
  - id: q6
    type: fix
    prompt: Which command is broken if you want to remove group write permission from `shared.txt`?
    options: ["chmod g-w shared.txt", "chmod g+w shared.txt", "chmod 644 shared.txt", "chmod go-w shared.txt"]
    answer: 1
    explain: "`chmod g+w` adds write permission for the group instead of removing it. Use `g-w` (or `go-w`) to take write permission away."
    commandRef: chmod
  - id: q7
    type: multi
    prompt: Which two statements accurately describe `chown` and `chgrp`?
    options:
      - "`chown alice:devs app.log` changes both owner and group"
      - "`chgrp devs app.log` changes only the group ownership"
      - "`chgrp` changes the file's owner user"
      - "`chown` works on any root-owned file without privileges"
    answer: [0, 1]
    explain: "`chown user:group` updates both fields and `chgrp` updates only the group. Changing ownership of files owned by another user generally requires `sudo`/root."
    commandRef: chown
  - id: q8
    type: mcq
    prompt: Why is running one command with `sudo` generally safer than staying inside a root shell opened with `su`?
    options:
      - "`sudo` automatically backs up every file you delete"
      - "`sudo` limits elevated privileges to that single command instead of every command you type afterward"
      - "`sudo` ignores filesystem permissions on read-only mounts"
      - "`su` cannot run administrative tools"
    answer: 1
    explain: "Using `sudo` scopes elevated rights to one command and reduces accidental root mistakes. An open `su` shell keeps full root privileges active until you exit."
    commandRef: sudo
  - id: q9
    type: mcq
    prompt: You accidentally ran a command on a directory and now cannot `cd` into it even though you own it and can read its name with `ls -ld`. Which permission bit is missing?
    options: ["read (r)", "write (w)", "execute (x)", "sticky (t)"]
    answer: 2
    explain: "On directories, the execute (`x`) bit controls traversing/entering the directory with `cd`. Read (`r`) lets you list filenames, not enter the folder."
    commandRef: chmod
  - id: q10
    type: mcq
    prompt: You only want to change the group of `report.csv` to `analytics` without touching its owner user. Which command fits best?
    options: ["chgrp analytics report.csv", "chmod analytics report.csv", "sudo report.csv analytics", "su analytics report.csv"]
    answer: 0
    explain: "`chgrp` updates only the group field cleanly. `chmod` alters permission bits (`rwx`), not ownership names."
    commandRef: chgrp
status: draft
---

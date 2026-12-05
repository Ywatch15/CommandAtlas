---
slug: how-create-nested-folders
question: How do I create a new directory along with any missing parent folders in one command?
alsoAsked:
  - mkdir create parent directories automatically
  - make nested folders in linux terminal
  - mkdir cannot create directory no such file or directory fix
  - create folder tree in one linux command
  - mkdir -p flag explained
  - create multiple subdirectories at once linux
  - make directory without error if it already exists
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ mkdir, ls ]
relatedTasks: [ how-check-current-directory-and-move, how-create-empty-file, how-set-permissions-files-vs-folders ]
status: draft
---

## Short answer
Run `mkdir -p <path/to/nested/dir>` to create the target directory and any missing parent directories along the way without failing if the folder already exists.

```bash
mkdir -p projects/api/src/routes
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Create the nested directory tree and print each created folder:
   ```bash
   mkdir -pv projects/api/src/routes
   ```
   > Creates `projects`, `projects/api`, `projects/api/src`, and `projects/api/src/routes` in order, printing one line per newly created directory.

2. Verify the created path exists:
   ```bash
   ls -ld projects/api/src/routes
   ```
   > Prints the permissions, owner, and timestamp for `projects/api/src/routes`.

#### Variations
- Create several sibling subfolders at once using Bash/Zsh brace expansion: `mkdir -p app/{src,tests,docs,scripts}`
- Create a directory with restricted permissions (owner read/write/execute only): `mkdir -m 700 ~/.ssh/sockets`
- Create a folder whose name contains spaces: `mkdir -p "Client Reports/2026"`

## How it works
Plain `mkdir` expects the immediate parent directory to exist and exits with an error if it does not—or if the target directory already exists. Passing `-p` (`--parents`) walks each segment of the path from left to right, creating missing directories as needed and exiting cleanly (`0`) if the path is already present.

## Common mistakes
- **Linux and macOS:** Adding spaces inside brace expansion (writing `mkdir -p app/{src, tests}` instead of `app/{src,tests}`), which creates literal folders named `{src,` and `tests}`; never put unescaped spaces inside `{...}`.
- **Linux and macOS:** Expecting `mkdir -p -m 700 a/b/c` to apply mode `700` to parent directories `a` and `b`; `-m` only sets permissions on the final directory (`c`), while intermediate parents use your default `umask`.
- **Linux and macOS:** Forgetting `-p` inside automation scripts, causing the script to crash the second time it runs with `File exists`; always use `mkdir -p` for idempotent directory setup.

## See also
- [mkdir](/command/mkdir)
- [How do I see which folder I am in and move to another directory or jump back home?](/how/how-check-current-directory-and-move)
- [How do I create an empty file or update a file's timestamp without opening an editor?](/how/how-create-empty-file)
- [How do I recursively set 755 on directories and 644 on files without breaking folder traversal?](/how/how-set-permissions-files-vs-folders)

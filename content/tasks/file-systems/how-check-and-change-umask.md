---
slug: how-check-and-change-umask
question: How do I check my current umask and set default permissions for newly created files and folders?
alsoAsked:
  - check current umask in linux
  - change default file permissions with umask
  - set umask 022 or 077
  - how umask affects mkdir and touch
  - view and update umask value
category: permissions
difficulty: intermediate
platforms: [ unix ]
commands: [ chmod, ls, mkdir ]
relatedTasks: [ how-check-extended-attributes-and-chattr ]
status: draft
---

## Short answer
Run `umask` to view the current mask, or pass an octal value such as `umask 027` to set default creation permissions in the current shell session.

```bash
umask && umask 027
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check your active umask value in the current shell.

```bash
umask
```
> Prints the current mask (commonly `0022` or `0002` in octal).

2. Set a new umask value for the current shell session.

```bash
umask 027
```
> Updates the shell's creation mask so new files default to `640` (`0660 & ~027`) and new directories default to `750` (`0777 & ~027`), exiting with status `0`.

3. Create a sample file and directory to verify the resulting permissions.

```bash
touch sample_file.txt && mkdir sample_dir && ls -ld sample_file.txt sample_dir
```
> Creates `sample_file.txt` and `sample_dir` and displays their permission bits (`-rw-r-----` and `drwxr-x---`).

#### Variations
- View the mask in symbolic notation (`u=rwx,g=rx,o=`): `umask -S`.
- Persist a session umask for interactive shells by adding `umask 027` to `~/.bashrc` (or `~/.zshrc` on macOS/Zsh).
- Use `umask 077` when creating private files or directories so group and other users have no permissions by default.

## How it works
`umask` masks out (clears) permission bits from the base mode requested when creating files or directories: files start at `0666` (no execute bit by default) and directories start at `0777`, with bits set in the umask removed (`base & ~umask`).

## Common mistakes
- **Linux and macOS:** **Warning:** Setting an overly permissive umask (such as `000`) makes newly created files world-writable by default; use restrictive masks like `022` or `027` for shared or multi-user systems.
- **Linux and macOS:** Expecting `umask` in a subshell or script to change the parent shell's umask after the child process exits.
- **Linux and macOS:** Assuming newly created files get execute bits from `0777`—regular files omit execute bits by default (`0666` base) unless explicitly granted with `chmod`.

## See also
- [command](/command/chmod)
- [command](/command/ls)
- [command](/command/mkdir)
- [task](/how/how-check-extended-attributes-and-chattr)

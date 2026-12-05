---
slug: how-set-default-permissions-for-new-files
question: New files I create are too open (or too restrictive) by default—how do I check and change my default permission mask?
alsoAsked:
- check current umask value linux macos
- change default permissions for newly created files umask
- umask 022 vs 027 vs 077 explained
- how to make new files private 600 by default
- make umask change permanent in bashrc or zshrc
- why are new files created with 644 and folders with 755
- umask symbolic output explained umask -S
category: permissions
difficulty: intermediate
platforms: [unix]
commands: [umask]
relatedTasks: [how-use-symbolic-vs-numeric-permissions, how-allow-group-collaborate-in-shared-folder, how-make-new-files-inherit-acl-rules]
status: draft
---

## Short answer
Inspect your active mask with `umask` (and `umask -S` for readable letters), then set a stricter or team-friendly mask like `umask 027` or `umask 002` in your shell or shell profile.
- **Linux and macOS:** `umask && umask -S`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check your current numeric `umask` and its human-readable symbolic equivalent:
   ```bash
   umask && umask -S
   ```
   > Prints e.g. `0022` and `u=rwx,g=rx,o=rx` (meaning new directories default to `755` and new regular files default to `644`).
2. Test a stricter `umask` for your current shell session (for example, `027` blocks all access for "others", or `077` makes new files strictly owner-only `600`/`700`):
   ```bash
   umask 027 && touch test-file && mkdir test-dir && ls -ld test-file test-dir && rm -r test-file test-dir
   ```
   > Shows `-rw-r-----` (`640`) on `test-file` and `drwxr-x---` (`750`) on `test-dir`, then cleans up the test items.
3. Make the `umask` permanent for future interactive shells by adding it to `~/.bashrc` (Bash) or `~/.zshrc` (Zsh):
   ```bash
   echo 'umask 027' >> ~/.bashrc && source ~/.bashrc
   ```
   > Applies `umask 027` automatically whenever you open a new Bash session (use `~/.zshrc` on macOS Zsh).
#### Variations
- Allow group write on new files for shared team folders (`664` files, `775` folders): `umask 002`
- Make all newly created files strictly private to your user (`600` files, `700` folders): `umask 077`
- Set `umask` temporarily for a single script or subshell without changing your main shell: `(umask 077 && touch secret.key)`
#### Gotchas
- Windows has no per-shell `umask`; newly created files and folders on Windows NTFS automatically inherit their default permissions from the parent folder's ACL (managed via `icacls` or `Set-Acl`).

## How it works
`umask` is a **mask of bits to turn OFF**, not permissions to grant. When a program creates a regular file (base mode `666`, never executable by default) or a directory (base mode `777`), the kernel strips any bits set in `umask` (`base & ~umask`). For example, `umask 022` strips group-write and other-write (`666 -> 644` for files, `777 -> 755` for directories).

## Common mistakes
- **Linux and macOS:** Thinking `umask 644` sets new files to `644`; `umask` is inverted—`umask 022` produces `644` files (`755` folders), whereas `umask 644` would strip owner read/write and create unusable files!
- **Linux and macOS:** Expecting `umask 000` to make newly created text files executable (`777`); regular files start from base `666`, so `umask` can never add execute (`x`) bits to new plain files.
- **Linux:** Changing `umask` in `~/.bashrc` and expecting a `systemd` background service to pick it up; systemd services do not read `~/.bashrc`—set `UMask=0027` inside the unit file instead.

## See also
- [umask](/command/umask)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
- [Multiple people share a project folder, but new files keep getting created with the wrong group—how do I make new files inherit the folder's group?](/how/how-allow-group-collaborate-in-shared-folder)

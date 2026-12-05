---
slug: how-stop-using-chmod-777-safely
question: Someone told me to run chmod 777 to fix a permission error—what safer permissions should I use instead?
alsoAsked:
- why is chmod 777 dangerous
- safe alternative to chmod 777
- what permissions should I use instead of 777
- fix permission denied without chmod 777
- recommended chmod permissions for web folders and private files
- undo chmod 777 on a folder safely
- difference between 755 644 750 600 and 777
category: permissions
difficulty: beginner
platforms: [unix]
commands: [chmod]
relatedTasks: [how-use-symbolic-vs-numeric-permissions, how-set-permissions-on-files-vs-folders, how-change-folder-owner-recursively, how-grant-one-user-folder-access]
status: draft
---

## Short answer
Fix ownership or group membership first, then use `755`/`644` for standard shared files, `750`/`640` for group-only access, or `700`/`600` for private secrets—never `777`.
- **Linux and macOS:** `chmod 755 <dir> && chmod 644 <file>` (or `chmod 700 <dir> && chmod 600 <secret-file>`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check who owns the file or folder and who is trying to access it before changing any permission bits:
   ```bash
   ls -ld ./uploads && id
   ```
   > Most `Permission denied` errors happen because the wrong user or group owns the folder—not because permissions are missing `777`.
2. Apply standard least-privilege permissions for normal readable directories and files:
   ```bash
   chmod 755 ./public-dir && chmod 644 ./public-dir/index.html
   ```
   > Allows the owner to write and everyone else to read/traverse without letting arbitrary users overwrite or execute files.
3. For private data, API keys or `.env` files, restrict access to the owner only:
   ```bash
   chmod 700 ./private-dir && chmod 600 ./private-dir/.env
   ```
   > Blocks both group members and other local users from reading or writing sensitive files.
4. If a second specific user or service (like `www-data`) also needs write access, grant it cleanly via group ownership (`775`/`664` or `770`/`660`) or POSIX ACLs (`setfacl`) instead of `777`:
   ```bash
   chmod 770 ./team-uploads
   ```
   > Grants read/write/traverse to owner and group while keeping others (`o`) completely locked out.
#### Variations
- Undo an accidental `chmod -R 777 ./app` safely: `find ./app -type d -exec chmod 755 {} + && find ./app -type f -exec chmod 644 {} +` (then re-add `chmod u+x` only to actual scripts)
#### Gotchas
- Windows has no `chmod 777`; the Windows equivalent anti-pattern to avoid is granting `Everyone:(OI)(CI)F` with `icacls`—always grant access only to the specific user or group that needs it.

## How it works
`777` (`rwxrwxrwx`) gives every user account and every background service on the computer permission to overwrite, delete or execute the file. If any low-privilege process is compromised, world-writable files and scripts become an immediate entry point for tampering or privilege escalation—and tools like `ssh` actively refuse to run with overly open permissions.

## Common mistakes
- **Linux and macOS:** Running `chmod -R 777 /var/www/app` to let a web server write to an `uploads/` folder; instead, give the web server ownership or group write access *only* on `uploads/` (`775` or `755` owned by `www-data`) while keeping code files read-only to the web server (`644`).
- **Linux and macOS:** Fixing a `sudo`-created file with `chmod 777` instead of reclaiming ownership with `sudo chown "$USER":"$(id -gn)" <file>`.

## See also
- [chmod](/command/chmod)
- [What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?](/how/how-use-symbolic-vs-numeric-permissions)
- [How do I set read/write permissions on files and traversal permissions on folders recursively without breaking folder access?](/how/how-set-permissions-on-files-vs-folders)
- [How do I give one specific user read and write access to a folder without changing its owner or group?](/how/how-grant-one-user-folder-access)

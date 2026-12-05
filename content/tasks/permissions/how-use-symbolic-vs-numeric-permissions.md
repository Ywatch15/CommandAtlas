---
slug: how-use-symbolic-vs-numeric-permissions
question: What do numbers like 755 and 644 mean, and how do I change permissions with letters like u+w instead of memorizing numbers?
alsoAsked:
- chmod 755 vs 644 explained simply
- symbolic vs octal numeric permissions in chmod
- what does rwxr-xr-x mean in ls -l
- how to use u g o a with chmod
- chmod u+x g-w o=r examples
- why symbolic chmod is safer than numeric chmod
- understand unix file permission numbers 4 2 1
category: permissions
difficulty: beginner
platforms: [unix]
commands: [chmod]
relatedTasks: [how-make-script-executable, how-stop-using-chmod-777-safely, how-set-permissions-on-files-vs-folders]
status: draft
---

## Short answer
Each digit in `755` or `644` sums `4` (read `r`) + `2` (write `w`) + `1` (execute `x`) for **user**, **group**, and **others**—or skip numbers entirely with symbolic syntax like `chmod u+w,go-w <file>`.
- **Linux and macOS:** `chmod u+rw,go+r,go-w config.yaml` (equivalent to `644`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Read the three permission triplets in `ls -l` (owner `u`, group `g`, others `o`):
   ```bash
   ls -l script.sh config.yaml
   ```
   > Shows strings like `-rwxr-xr-x` (`u=rwx` `7`, `g=r-x` `5`, `o=r-x` `5` -> `755`) and `-rw-r--r--` (`u=rw-` `6`, `g=r--` `4`, `o=r--` `4` -> `644`).
2. Add or remove a single permission without disturbing any other bits using symbolic mode (`+` add, `-` remove, `=` set exact):
   ```bash
   chmod g+w,o-rwx shared.txt
   ```
   > Grants write to the group and strips all permissions from others while leaving owner permissions untouched.
3. Set all three triplets explicitly in numeric (octal) mode when you want a clean known state:
   ```bash
   chmod 644 config.yaml && chmod 755 script.sh
   ```
   > Sets `rw-r--r--` on `config.yaml` and `rwxr-xr-x` on `script.sh`.
#### Variations
- Apply the same change to everyone (`a` = user + group + others): `chmod a+r README.md`
- Set exact permissions symbolically (clearer to read in scripts): `chmod u=rw,g=r,o= secret.env` (equivalent to `640`)
#### Gotchas
- Windows does not use Unix `rwx` octal modes (`755`/`644`); Windows NTFS permissions use named Access Control Lists managed with `icacls` or PowerShell's `Get-Acl`/`Set-Acl`.

## How it works
Unix stores 9 standard permission bits as three 3-bit groups: owner (`u`), group (`g`) and others (`o`). Each bit represents read (`4`), write (`2`) or execute (`1`), so adding the active bits in each group gives an octal digit from `0` (`---`) to `7` (`rwx`). Symbolic mode lets you modify only the bits you name instead of overwriting all 9 bits at once.

## Common mistakes
- **Linux and macOS:** Running `chmod +x file` thinking it always sets `a+x`; without `a`, `+x` respects your `umask` (for example, skipping `o+x` if your `umask` is `027`), whereas `chmod a+x` explicitly sets all three.
- **Linux and macOS:** Using numeric `chmod 644` on a directory and accidentally stripping its execute (`x`) traversal bit; directories need `x` (`755` or `700`) so you can enter them.

## See also
- [chmod](/command/chmod)
- [My computer says "Permission denied" when I try to run my script—how do I make it executable?](/how/how-make-script-executable)
- [Someone told me to run chmod 777 to fix a permission error—what safer permissions should I use instead?](/how/how-stop-using-chmod-777-safely)
- [How do I set read/write permissions on files and traversal permissions on folders recursively without breaking folder access?](/how/how-set-permissions-on-files-vs-folders)

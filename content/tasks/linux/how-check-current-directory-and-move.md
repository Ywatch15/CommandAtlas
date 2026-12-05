---
slug: how-check-current-directory-and-move
question: How do I see which folder I am in and move to another directory or jump back home?
alsoAsked:
  - show current working directory linux
  - how to change directory in terminal
  - go up one folder in linux command line
  - jump back to previous directory cd minus
  - return to home directory linux
  - cd into folder with spaces in name
  - pwd and cd basics linux
category: bash
difficulty: beginner
platforms: [ unix ]
commands: [ pwd, cd, ls ]
relatedTasks: [ how-list-files-including-hidden, how-create-nested-folders, how-create-symbolic-link ]
status: draft
---

## Short answer
Run `pwd` to print your current directory path, and `cd <path>` to move into another folder (or plain `cd` to return to your home directory).

```bash
pwd && cd /var/log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Print the full path of your current working directory:
   ```bash
   pwd
   ```
   > Outputs an absolute path such as `/home/alex/projects`.

2. Move into a subfolder or an absolute directory path:
   ```bash
   cd /var/log
   ```
   > Changes your shell's working directory to `/var/log` and prints no output on success.

3. Move up one parent level:
   ```bash
   cd ..
   ```
   > Moves from `/var/log` to `/var`.

4. Toggle directly back to the previous directory you came from:
   ```bash
   cd -
   ```
   > Switches back to `/var/log` and prints the destination path to confirm.

#### Variations
- Jump straight to your home directory from anywhere: `cd` or `cd ~`
- Move into a directory whose name contains spaces: `cd "My Documents"`
- Print the real physical path with all symbolic links resolved: `pwd -P`
- Move up two directory levels at once: `cd ../..`

## How it works
Every running shell tracks a current working directory (`PWD`) and the previous directory (`OLDPWD`) in its environment. Both `cd` and `pwd` are shell builtins—`cd` must run inside the shell process itself because a child process cannot change its parent shell's working directory.

## Common mistakes
- **Linux and macOS:** Typing `cd My Documents` without quotes or escaping, which fails with `too many arguments` (or tries to enter `My`); always quote paths with spaces (`cd "My Documents"`).
- **Linux and macOS:** Confusing a relative path (`cd var/log`) with an absolute path (`cd /var/log`); forgetting the leading `/` tells the shell to look inside your current directory and fails with `No such file or directory`.
- **Linux and macOS:** Running `cd /some/dir` inside a shell script and expecting your interactive terminal to stay in `/some/dir` afterward; scripts run in a subshell unless invoked with `source script.sh`.

## See also
- [pwd](/command/pwd)
- [cd](/command/cd)
- [How do I list all files in a folder, including hidden dotfiles and human-readable file sizes?](/how/how-list-files-including-hidden)
- [How do I create a new directory along with any missing parent folders in one command?](/how/how-create-nested-folders)

---
slug: compare-and-patch-config-files
title: Compare and Patch Config Files
category: unix
difficulty: intermediate
tags: [diff, patch, configuration, backup, unix]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: cp
    note: Back up the live configuration file with original permissions before applying any change.
  - command: diff
    note: Generate a unified patch file capturing the exact line-by-line changes between versions.
  - command: patch
    note: Dry-run the patch first to confirm it applies cleanly, then apply it to the target file.
relatedWorkflows: [replace-text-across-many-files, lock-down-sensitive-files, investigate-service-failure]
status: draft
---

## Overview
Hand-editing production configuration files across multiple servers invites typos and drift, while overwriting an entire file can wipe out host-specific settings. This workflow backs up the target config first, generates a clean unified patch with `diff`, dry-runs it to catch conflicts, and applies only the exact intended lines with `patch`. Targets Linux and macOS shells; requires `diff`, `patch`, and `sudo` when modifying system configs under `/etc`.

## Workflow Execution

### Step 1: Back up the existing configuration with `cp`
```bash
sudo cp -a /etc/myapp/app.conf /etc/myapp/app.conf.bak.$(date +%F)
```
Creates a dated backup copy preserving exact permissions, ownership, and timestamps (`-a`).

Always take a timestamped backup before patching a live config file—if the service fails its config test afterward, you can restore the exact original file and permissions in one command.

### Step 2: Inspect differences and generate a patch file with `diff`
```bash
diff -u /etc/myapp/app.conf ./app.conf.new > /tmp/app.conf.patch && cat /tmp/app.conf.patch
```
Compares the current `/etc/myapp/app.conf` against your prepared `./app.conf.new` in unified diff format (`-u`), writes the delta to `/tmp/app.conf.patch`, and prints it for review. Lines starting with `-` will be removed and lines starting with `+` will be added.

Generating and reading a unified patch lets you audit every changed line—and reuse that exact same `.patch` file safely on sibling servers without clobbering unrelated lines in their configs.

### Step 3: Dry-run and apply the changes with `patch`
```bash
sudo patch --dry-run /etc/myapp/app.conf < /tmp/app.conf.patch
sudo patch /etc/myapp/app.conf < /tmp/app.conf.patch
```
First tests the patch in read-only mode (`--dry-run`) to confirm every hunk matches cleanly (`checking file /etc/myapp/app.conf`) without modifying the file. Only after the dry run succeeds with zero rejected hunks do you run the second line to apply the change (to reverse the patch later, pass `-R`: `sudo patch -R /etc/myapp/app.conf < /tmp/app.conf.patch`).

Running `--dry-run` first prevents partially applied patches (`*.rej` files) from leaving a production configuration in a broken half-updated state. Finish by running your service's own syntax validator (such as `nginx -t` or `sshd -t`) before reloading.

## References
- [cp command reference](/command/cp)
- [diff command reference](/command/diff)
- [patch command reference](/command/patch)

---
slug: update-and-clean-up-software
title: Update and Clean Up Software
category: package-managers
difficulty: beginner
tags: [packages, updates, cleanup, maintenance, linux, macos]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: apt
    note: Refresh package lists, upgrade installed software, and remove orphaned dependencies on Debian and Ubuntu.
  - command: dnf
    note: Check for updates, upgrade packages, and prune unused dependencies on Fedora, RHEL, and Rocky Linux.
  - command: pacman
    note: Synchronize and upgrade packages cleanly, then review orphaned packages on Arch Linux.
  - command: brew
    note: Update Homebrew formulas, upgrade outdated tools, and clear old cached versions on macOS or Linux.
relatedWorkflows: [free-up-disk-space, investigate-service-failure, troubleshoot-slow-server]
status: draft
---

## Overview
Leaving operating system packages and developer tools unpatched exposes known security vulnerabilities, while years of upgrades leave behind gigabytes of cached archives and unused dependencies. Run the single step below that matches your operating system's package manager to refresh metadata, apply updates safely, and reclaim wasted disk space. Targets Debian/Ubuntu (`apt`), Fedora/RHEL/Rocky (`dnf`), Arch Linux (`pacman`), and macOS/Linux (`brew`); requires `sudo` for system package managers (`apt`, `dnf`, `pacman`).

## Workflow Execution

### Step 1: Update and clean up Debian or Ubuntu with `apt`
```bash
sudo apt update && apt list --upgradable
sudo apt upgrade && sudo apt autoremove && sudo apt autoclean
```
Refreshes the local package index (`update`), previews every upgradable package (`list --upgradable`), installs available upgrades after your confirmation, removes orphaned libraries no longer required by any package (`autoremove`), and clears obsolete `.deb` files from `/var/cache/apt/archives` (`autoclean`).

Running `apt update` before `apt upgrade` ensures you pull the latest security patches, and running `autoremove` afterward keeps old kernels and libraries from filling `/boot` or `/`.

### Step 2: Update and clean up Fedora, RHEL, or Rocky Linux with `dnf`
```bash
sudo dnf check-update
sudo dnf upgrade && sudo dnf autoremove && sudo dnf clean packages
```
Lists available updates (`check-update` exits with code `100` when updates exist, which is normal), upgrades packages after confirmation, removes unused dependencies (`autoremove`), and clears downloaded RPM caches (`clean packages`).

Previewing with `dnf check-update` first lets you spot kernel or database upgrades that may require a planned service restart or reboot before applying them.

### Step 3: Update and audit orphans on Arch Linux with `pacman`
```bash
sudo pacman -Syu
pacman -Qdtq
```
Synchronizes repository databases and performs a full system upgrade (`-Syu`) in one atomic transaction—never run partial upgrades (`-Sy <pkg>`) on Arch. Then `pacman -Qdtq` lists orphaned dependencies (read-only) so you can inspect them before removing any with `sudo pacman -Rns $(pacman -Qdtq)`.

**Warning:** Review every package printed by `pacman -Qdtq` before passing it to `pacman -Rns` so you do not remove an optional dependency you still use directly.

### Step 4: Update and clean up Homebrew on macOS or Linux with `brew`
```bash
brew update && brew outdated
brew upgrade && brew autoremove && brew cleanup --prune=all
```
Fetches the latest Homebrew formulas (`update`), lists outdated packages (`outdated`), upgrades them, removes unused formula dependencies (`autoremove`), and deletes old cached bottles and downloads (`cleanup --prune=all`).

Running `brew cleanup` regularly reclaims gigabytes of old tool versions that Homebrew otherwise keeps in its cache directory by default.

## References
- [apt command reference](/command/apt)
- [dnf command reference](/command/dnf)
- [pacman command reference](/command/pacman)
- [brew command reference](/command/brew)

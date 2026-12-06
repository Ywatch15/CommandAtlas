---
slug: spin-up-a-dev-vm-with-vagrant
title: Spin Up a Disposable Dev VM
category: devops-utilities
difficulty: beginner
tags: [vagrant, vm, ssh, local-dev, virtualization]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: vagrant
    note: Initialize a Vagrantfile for a base Linux image and boot the virtual machine.
  - command: ssh
    note: Export the VM's SSH config and connect directly over standard SSH to work inside it.
  - command: vagrant
    note: Suspend or destroy the disposable VM cleanly when you finish testing.
relatedWorkflows: [run-a-local-stack-with-compose, set-up-passwordless-ssh, provision-infrastructure-with-terraform]
status: draft
---

## Overview
Testing OS upgrades, firewall rules, or systemd services directly on your workstation or a shared staging server risks breaking your environment. This workflow spins up an isolated Linux virtual machine in a project folder, connects to it over standard SSH, and tears it down cleanly afterward. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Vagrant and a supported hypervisor provider (such as VirtualBox, libvirt, or VMware) installed.

## Workflow Execution

### Step 1: Initialize and boot the VM with `vagrant`
```bash
mkdir -p ~/dev-vm && cd ~/dev-vm
vagrant init generic/ubuntu2204 && vagrant up
```
Generates a `Vagrantfile` configured for `generic/ubuntu2204`, downloads the base box on first run, boots the VM, configures a private SSH key, and mounts your current folder at `/vagrant` inside the guest. Check VM state anytime with `vagrant status`.

Keeping each VM in its own dedicated directory isolates its `Vagrantfile` and `.vagrant/` state metadata so multiple test machines never collide.

### Step 2: Connect to the running VM with `ssh`
```bash
vagrant ssh-config > .vagrant-ssh && ssh -F .vagrant-ssh default
```
Exports the VM's local forwarded port, username, and generated identity key into `.vagrant-ssh`, then opens an interactive shell inside the VM using your regular `ssh` client (you can also use the shortcut `vagrant ssh`). Type `exit` when done.

Using `vagrant ssh-config` with standard `ssh` lets you reuse normal SSH tools like `scp`, `sftp`, or IDE remote-SSH extensions against the VM seamlessly.

### Step 3: Halt or destroy the VM cleanly with `vagrant`
```bash
vagrant status
vagrant halt
```
Checks the VM's state first, then powers it off cleanly (`vagrant halt`) while preserving its disk so you can resume later with `vagrant up`. When you are completely done with the experiment, permanently delete the VM and reclaim its disk space with `vagrant destroy`.

**Warning:** `vagrant destroy` permanently erases the VM's virtual disk (files outside the synced `/vagrant` folder are lost). Verify `vagrant status` and copy out any needed artifacts before confirming `y` at the destroy prompt.

## References
- [vagrant command reference](/command/vagrant)
- [ssh command reference](/command/ssh)

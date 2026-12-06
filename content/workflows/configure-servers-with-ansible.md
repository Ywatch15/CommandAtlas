---
slug: configure-servers-with-ansible
title: Configure Servers With Ansible
category: devops-utilities
difficulty: intermediate
tags: [ansible, automation, configuration-management, ssh, devops]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: ansible
    note: Test SSH connectivity and Python availability across your inventory hosts first.
  - command: ansible-galaxy
    note: Install required community roles or collections from a requirements file.
  - command: ansible-vault
    note: Encrypt sensitive variables like API keys or database passwords before committing them.
  - command: ansible-playbook
    note: Dry-run the playbook in check mode first, then apply configuration idempotently across all hosts.
relatedWorkflows: [set-up-passwordless-ssh, provision-infrastructure-with-terraform, secure-ssh-server]
status: draft
---

## Overview
Running the same setup commands manually over SSH across five or fifty servers leads to missed steps and configuration drift. This workflow verifies host reachability first, installs shared roles, encrypts secrets safely, and applies an idempotent playbook after a dry run. Targets Linux and macOS control nodes (or WSL on Windows); requires Ansible installed, an `inventory.ini` file, and working SSH key access to your managed Linux hosts.

## Workflow Execution

### Step 1: Verify inventory reachability with `ansible`
```bash
ansible -i inventory.ini webservers -m ping
```
Connects over SSH to every host in the `webservers` group, verifies Python is available on each target, and prints `SUCCESS => {"ping": "pong"}` per host.

Running an ad-hoc `ping` module check first isolates SSH key, firewall, or hostname typos immediately before you run a multi-task playbook.

### Step 2: Install external roles and collections with `ansible-galaxy`
```bash
ansible-galaxy install -r requirements.yml
```
Downloads the pinned roles and collections listed in `requirements.yml` into your local Ansible paths so playbooks can reference them reliably.

Installing dependencies from a version-pinned `requirements.yml` before running playbooks guarantees every teammate and CI runner uses identical role versions.

### Step 3: Encrypt secret variables with `ansible-vault`
```bash
ansible-vault create group_vars/webservers/vault.yml
```
Prompts for a vault password and opens your editor so you can store sensitive variables (such as `vault_db_password`) encrypted with AES-256 on disk. Use `ansible-vault edit group_vars/webservers/vault.yml` later to update secrets safely.

Encrypting secrets with `ansible-vault` before running or committing lets you keep all server configuration in Git without exposing plaintext credentials.

### Step 4: Dry-run and apply the playbook with `ansible-playbook`
```bash
ansible-playbook -i inventory.ini site.yml --ask-vault-pass --check --diff
ansible-playbook -i inventory.ini site.yml --ask-vault-pass
```
First executes `site.yml` in check mode (`--check --diff`), showing every file change and package update Ansible *would* make without modifying the servers. Once the diff looks clean, run the second command to apply changes and review the `PLAY RECAP` (`ok`, `changed`, `failed=0`).

Running `--check --diff` before applying catches unintended template overwrites or service restarts across your fleet while keeping production untouched.

## References
- [ansible command reference](/command/ansible)
- [ansible-galaxy command reference](/command/ansible-galaxy)
- [ansible-vault command reference](/command/ansible-vault)
- [ansible-playbook command reference](/command/ansible-playbook)

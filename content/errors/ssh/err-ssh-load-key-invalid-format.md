---
slug: err-ssh-load-key-invalid-format
title: "Load key \"<x>\": invalid format"
tool: ssh
category: ssh
platforms: [any]
difficulty: intermediate
signatures:
- "Load key \"<x>\": invalid format"
- "Load key \"<x>\": error in libcrypto"
- "Error loading key \"<x>\": invalid format"
alsoSeenAs:
- ssh load key invalid format
- ssh-add error loading key invalid format
- ssh load key error in libcrypto
- putty ppk key invalid format in ssh
- copied ssh private key from clipboard invalid format
commands: [ssh, ssh-keygen, ssh-add]
relatedTasks: [how-set-up-passwordless-ssh-login]
relatedErrors: [err-ssh-permission-denied-publickey, err-ssh-unprotected-private-key-file, err-ssh-identity-file-not-accessible]
status: draft
---

## What it means
OpenSSH opened the key file you pointed to, but could not parse it as a valid private key. The file is either in the wrong format (such as a `.pub` public key or PuTTY `.ppk` file), truncated, or corrupted by bad line endings or missing newlines.

## Likely causes
1. You passed the `.pub` public key file (for example, `id_ed25519.pub`) instead of the private key file to `ssh -i` or `ssh-add`.
2. The key is in PuTTY `.ppk` format rather than OpenSSH/PEM format.
3. The private key was copy-pasted from a secret manager, CI variable, or Windows editor and is missing its trailing newline, has Windows `CRLF` (`\r\n`) line endings, or has a truncated `-----BEGIN/END ...-----` header.
4. The file is saved as UTF-16 or UTF-8 with BOM (common when created via PowerShell `Out-File` or Notepad).

## How to fix it

### 1. Inspect the key's header, footer, and file encoding
```bash
head -n 1 ~/.ssh/mykey && tail -n 1 ~/.ssh/mykey && file ~/.ssh/mykey
```
> A valid OpenSSH private key begins with `-----BEGIN OPENSSH PRIVATE KEY-----` (or `-----BEGIN RSA PRIVATE KEY-----`), ends with the matching `-----END ...-----` line, and `file` reports ASCII text (not `CRLF` or `UTF-16`). If the first line starts with `ssh-ed25519` or `ssh-rsa`, you pointed at the `.pub` file—switch to the matching private key without `.pub`.

### 2. Strip Windows CRLF line endings and ensure a trailing newline
```bash
cp -p ~/.ssh/mykey ~/.ssh/mykey.bak && sed -i 's/\r$//' ~/.ssh/mykey && printf '\n' >> ~/.ssh/mykey
```
> Creates a backup first, removes `\r` carriage returns (on macOS/BSD, use `sed -i '' $'s/\r$//' ~/.ssh/mykey`), and ensures the file ends with a newline.

### 3. Convert a PuTTY .ppk key to OpenSSH format if needed
```bash
puttygen mykey.ppk -O private-openssh -o ~/.ssh/mykey && chmod 600 ~/.ssh/mykey
```
> Converts a `.ppk` key into a standard OpenSSH private key and locks its permissions to `600`. (On Windows, open the `.ppk` in PuTTYgen and choose Conversions > Export OpenSSH key.)

### 4. Validate the repaired private key with ssh-keygen
```bash
ssh-keygen -y -f ~/.ssh/mykey
```
> Prompts for your passphrase (if set) and prints the derived public key (`ssh-ed25519 AAAAC3...`). Clean output confirms OpenSSH can now parse and load the key.

## Platform notes
- **macOS (BSD sed):** `sed -i` requires an explicit empty backup suffix (`sed -i '' $'s/\r$//' ~/.ssh/mykey`) instead of GNU `sed -i`.
- **PowerShell:** Never save a private key using `Out-File` in Windows PowerShell 5.1 (it defaults to UTF-16LE with BOM, which causes `invalid format`). Write keys as ASCII/UTF-8 without BOM using `[System.IO.File]::WriteAllText($path, $content.Replace("`r`n", "`n"))` and lock ACLs with `icacls`.

## Prevent it
- Generate keys directly with `ssh-keygen -t ed25519` instead of copy-pasting private key blocks through chat tools or word processors.
- When storing keys in CI/CD secrets, base64-encode the file (`base64 -w 0`) and decode it on the runner so line endings and trailing newlines stay intact.

## See also
- [ssh](/command/ssh)
- [ssh-keygen](/command/ssh-keygen)
- [ssh-add](/command/ssh-add)
- [How do I set up passwordless SSH login?](/how/how-set-up-passwordless-ssh-login)

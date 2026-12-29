---
slug: err-bash-cannot-execute-binary-file
title: "bash: <x>: cannot execute binary file: Exec format error"
tool: bash
category: bash
platforms: [unix]
difficulty: intermediate
signatures:
- "bash: <x>: cannot execute binary file: Exec format error"
- "bash: <x>: cannot execute binary file"
alsoSeenAs:
- bash cannot execute binary file exec format error
- downloaded linux binary fails on macos or arm64
- arm64 vs amd64 binary cannot execute binary file
- bash tries to run binary as shell script
commands: [bash, which, type, exec]
relatedTasks: [how-find-which-binary-runs, how-create-command-alias]
relatedErrors: [err-bash-bad-interpreter, err-command-not-found]
status: draft
---

## What it means
You tried to run a compiled binary that your operating system or CPU architecture cannot execute—most often a Linux binary on macOS, an `x86_64` (`amd64`) binary on an `arm64` (`aarch64`) machine (or vice versa), or you accidentally passed a compiled binary to `bash <binary>` as if it were a shell script.

## Likely causes
1. You downloaded the wrong CPU architecture release (for example, `linux-amd64` on a Raspberry Pi / AWS Graviton / Apple Silicon `arm64` machine, or `arm64` on an `x86_64` server).
2. You downloaded a Linux ELF binary onto macOS (which requires Mach-O), or a macOS Mach-O binary into a Linux container.
3. You ran `bash ./mytool` or `source ./mytool` on a compiled executable instead of running `./mytool` directly.
4. The download was corrupted or saved an HTML error page/tarball with executable permissions instead of the extracted binary.

## How to fix it

### 1. Compare the binary's format and architecture against your host
```bash
uname -sm && file "$(which mytool 2>/dev/null || echo ./mytool)"
```
> Prints your OS and CPU (`Linux x86_64`, `Linux aarch64`, or `Darwin arm64`) alongside the binary's actual format (`ELF 64-bit LSB executable, x86-64`, `Mach-O 64-bit executable arm64`, or `gzip compressed data` / `HTML document`).

### 2. Run compiled binaries directly, not via bash
```bash
# Bad:  bash ./mytool
# Good:
chmod +x ./mytool && ./mytool --version
```
> Executes the binary directly through the kernel instead of asking Bash to parse machine code as shell text.

### 3. Download the release matching both your OS and CPU architecture
```bash
uname -sm
```
> Match `Linux x86_64` to `linux-amd64`, `Linux aarch64` to `linux-arm64`, `Darwin arm64` to `darwin-arm64` (Apple Silicon), and `Darwin x86_64` to `darwin-amd64` (Intel Mac). Re-download and verify with `file ./mytool`.

## Platform notes
- **macOS (Apple Silicon):** Intel macOS binaries (`Mach-O x86_64`) can run if Rosetta 2 is installed (`softwareupdate --install-rosetta`), whereas Linux `ELF` binaries will always fail with `Exec format error` on macOS.
- **WSL 1 vs WSL 2:** Running a 32-bit x86 Linux binary on 64-bit WSL 1 fails with `Exec format error` because WSL 1 lacks 32-bit ELF support; upgrade the distro to WSL 2 or use a 64-bit binary.

## Prevent it
- Detect architecture dynamically in install scripts using `uname -s` and `uname -m` instead of hardcoding `amd64` download URLs.
- Verify downloaded release artifacts with `file` and SHA-256 checksums before moving them into `/usr/local/bin/`.

## See also
- [bash](/command/bash)
- [which](/command/which)
- [type](/command/type)
- [exec](/command/exec)

---
slug: err-docker-exec-format-error
title: "exec <x>: exec format error"
tool: docker
category: docker
platforms: [any]
difficulty: intermediate
signatures:
- "exec <x>: exec format error"
- "standard_init_linux.go:<x>: exec user process caused: exec format error"
alsoSeenAs:
- docker container exits with exec format error
- apple silicon m1 m2 m3 docker image fails on linux server
- arm64 image deployed to amd64 cloud server exec format error
- shell script entrypoint missing shebang exec format error
commands: [docker-run, docker-build, docker-inspect, docker-logs]
relatedTasks: [how-build-multi-platform-image-arm-amd64, how-check-container-healthcheck-status, how-debug-distroless-or-minimal-container]
relatedErrors: [err-docker-executable-file-not-found-in-path, err-docker-manifest-unknown, err-docker-container-not-running]
status: draft
---

## What it means
The Linux kernel inside the container tried to execute the entrypoint binary or script, but the file format does not match the host CPU architecture (most commonly an `arm64` image running on an `amd64`/`x86_64` server, or vice versa)—or an entrypoint script is missing a valid `#!` shebang line.

## Likely causes
1. You built an image on an Apple Silicon Mac (`linux/arm64`) and deployed it to an `x86_64` (`linux/amd64`) Linux server or cloud VM.
2. You ran an `amd64`-only image on an `arm64` host without QEMU emulation enabled.
3. A custom entrypoint shell script lacks a `#!/bin/sh` or `#!/usr/bin/env bash` first line (or has a UTF-8 BOM before `#!`).

## How to fix it

### 1. Compare the image architecture against the host architecture
```bash
uname -m && docker inspect --format '{{.Os}}/{{.Architecture}}' myapp:1.0
```
> Prints the host CPU (`x86_64` = `amd64`, `aarch64`/`arm64` = `arm64`) alongside the image's compiled architecture. A mismatch confirms an architecture error.

### 2. Build explicitly for the target server architecture
```bash
docker buildx build --platform linux/amd64 -t myapp:1.0 --load .
```
> Builds an `amd64` image ready for standard x86_64 cloud servers (or pass `--platform linux/amd64,linux/arm64 --push` to publish a multi-architecture image to your registry).

### 3. Run with --platform locally if testing an alternate architecture
```bash
docker run --rm --platform linux/amd64 myapp:1.0
```
> Runs the `amd64` variant via emulation on Docker Desktop (macOS/Windows) or a Linux host with `binfmt`/QEMU installed.

### 4. Verify your entrypoint script has a valid shebang
```bash
head -n 1 docker-entrypoint.sh
```
> Confirms line 1 begins cleanly with `#!/bin/sh` or `#!/usr/bin/env bash` with no leading whitespace or BOM characters.

## Platform notes
- **macOS (Apple Silicon):** `docker build` defaults to `linux/arm64`. Always specify `--platform linux/amd64` (or build multi-arch with `docker buildx`) before pushing images to `x86_64` cloud servers.
- **Linux, PowerShell, and cmd:** `docker buildx build --platform ...` works identically across modern Docker CLI installations.

## Prevent it
- Build and push multi-architecture images (`--platform linux/amd64,linux/arm64`) in CI/CD so laptops and production servers always pull the matching native binary.
- Start every entrypoint script with `#!/bin/sh` (or `#!/usr/bin/env bash`) saved as UTF-8 without BOM and `LF` line endings.

## See also
- [docker-build](/command/docker-build)
- [docker-run](/command/docker-run)
- [docker-inspect](/command/docker-inspect)
- [docker-logs](/command/docker-logs)

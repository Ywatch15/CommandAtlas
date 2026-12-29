---
slug: err-docker-invalid-reference-format
title: "docker: invalid reference format."
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
- "docker: invalid reference format."
- "docker: invalid reference format: repository name (<x>) must be lowercase."
- "invalid reference format"
alsoSeenAs:
- docker run invalid reference format
- docker build invalid reference format uppercase
- docker volume mount path with spaces invalid reference format
- powershell pwd variable breaks docker run
commands: [docker-run, docker-build, docker-tag, docker-pull]
relatedTasks: [how-limit-container-memory-and-cpu, how-set-container-restart-policy, how-backup-and-restore-docker-volume]
relatedErrors: [err-docker-pull-access-denied, err-docker-manifest-unknown]
status: draft
---

## What it means
Docker could not parse the image name (reference) you passed—either the image name itself violates Docker naming rules (such as uppercase letters), or an unquoted space or bad flag earlier in the command shifted another argument into the image-name slot.

## Likely causes
1. A bind-mount path (`-v $(pwd):/app`) contains spaces and was not wrapped in double quotes, causing Docker to treat the second half of the path as the image name.
2. The image name contains uppercase letters (for example, `MyApp:1.0`) or illegal characters.
3. You put options (like `-p 8080:80`) *after* the image name, or used a smart/em-dash (`–p`) copied from a web page instead of `-p`.
4. An unset shell variable inside `-v "$MY_DIR":/app` or `-t "$IMAGE_NAME"` expanded to an empty string.

## How to fix it

### 1. Quote volume paths and put all flags before the image name
```bash
docker run --rm -v "$(pwd):/app" -p 127.0.0.1:8080:8080 myapp:1.0
```
> Keeps paths with spaces intact inside `-v` and ensures `myapp:1.0` is parsed cleanly as the image reference.

### 2. Use strictly lowercase letters in image repository names
```bash
docker build -t myapp:1.0 .
```
> Docker repository names may only contain lowercase letters, digits, `.`, `_`, and `-`.

### 3. Print the expanded command if using environment variables
```bash
echo docker run --rm -v "$PWD:/app" "$IMAGE_NAME"
```
> Shows the exact string passed to Docker so empty variables or stray spaces stand out immediately.

## Platform notes
- **PowerShell:** Use `${PWD}` inside double quotes (`-v "${PWD}:/app"`) instead of `$(pwd)`—in PowerShell, `$(pwd)` can expand unexpectedly or fail when the path contains spaces.
- **cmd:** Use `%cd%` inside double quotes (`-v "%cd%:/app"`). `$(pwd)` does not work in `cmd.exe`.

## Prevent it
- Always quote `-v` paths, keep image names lowercase, and place all `docker run` flags before the image name.

## See also
- [docker-run](/command/docker-run)
- [docker-build](/command/docker-build)
- [docker-tag](/command/docker-tag)
- [docker-pull](/command/docker-pull)

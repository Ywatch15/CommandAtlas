---
slug: debug-a-crashing-container
title: Debug a Crashing Container
category: docker
difficulty: intermediate
tags: [docker, troubleshooting, logs, containers, debugging]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: docker-ps
    note: List stopped and restarting containers to read the exact exit code and crash status.
  - command: docker-logs
    note: Read the container's stdout and stderr output leading up to the crash.
  - command: docker-inspect
    note: Check structured state metadata for OOM kills, environment variables, and mount paths.
  - command: docker-exec
    note: Open an interactive shell inside a running container to inspect files, env vars, and network reachability.
relatedWorkflows: [containerize-and-run-an-app, run-a-local-stack-with-compose, troubleshoot-a-failing-pod]
status: draft
---

## Overview
When a Docker container exits immediately or gets stuck in a restart loop, plain `docker ps` hides it and guessing at `Dockerfile` changes wastes time. This workflow checks the exit code first, pulls crash logs, inspects OOM and configuration metadata, and opens a shell when you need to test the live environment. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Docker Engine or Docker Desktop running.

## Workflow Execution

### Step 1: Find the stopped container and exit code with `docker-ps`
```bash
docker ps -a --filter "name=myapp"
```
Lists all containers including stopped ones (`-a`) and shows `STATUS` such as `Exited (1) 2 minutes ago`, `Exited (137) 10 seconds ago`, or `Restarting (1)`.

Reading the exit code first narrows the cause immediately: `1` or `2` points to an application or config error, `127` means a missing binary in the image, and `137` signals a `SIGKILL` (most commonly an Out-Of-Memory kill).

### Step 2: Read the crash output with `docker-logs`
```bash
docker logs --tail 100 --timestamps myapp
```
Displays the final 100 stdout and stderr lines with timestamps from the exited or restarting container. Look for missing environment variables, permission errors, or database connection failures right before exit.

Checking `docker logs` works even on stopped containers as long as they have not been removed, and resolves the majority of startup crashes in seconds.

### Step 3: Check OOM status and runtime config with `docker-inspect`
```bash
docker inspect --format 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} error={{.State.Error}}' myapp
```
Prints the container's exact kernel exit metadata, revealing `oom=true` when the container hit its memory limit and died without logging an application stack trace. Run `docker inspect myapp` without `--format` when you also need to verify `Mounts`, `Env`, `Cmd`, or `Entrypoint`.

Inspecting container metadata catches silent failures—like OOM kills or mis-mounted host config paths—that never appear in `docker logs`.

### Step 4: Open a live shell inside the container with `docker-exec`
```bash
docker exec -it myapp sh
```
Opens an interactive shell inside a *running* container (`sh` works in minimal Alpine and Debian images where `bash` may not be installed) so you can verify file permissions, environment variables (`env`), and connectivity to dependent services. If `myapp` crashes too fast to attach `docker exec`, start a one-off debug shell from the same image overriding its entrypoint: `docker run --rm -it --entrypoint sh myapp:1.0`.

Using `docker exec` last lets you test hypotheses directly inside the container's exact filesystem and network namespace before rebuilding the image.

## References
- [docker-ps command reference](/command/docker-ps)
- [docker-logs command reference](/command/docker-logs)
- [docker-inspect command reference](/command/docker-inspect)
- [docker-exec command reference](/command/docker-exec)

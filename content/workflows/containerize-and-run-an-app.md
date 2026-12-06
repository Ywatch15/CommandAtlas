---
slug: containerize-and-run-an-app
title: Containerize and Run an App
category: docker
difficulty: beginner
tags: [docker, containers, dockerfile, deployment]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: docker-build
    note: Build a tagged container image from your project's Dockerfile.
  - command: docker-run
    note: Start a named detached container with explicit port mapping to localhost.
  - command: docker-ps
    note: Verify the container stayed up and confirm its published port binding.
  - command: docker-logs
    note: Check startup output and live request logs inside the running container.
relatedWorkflows: [debug-a-crashing-container, run-a-local-stack-with-compose, clean-up-docker-disk-space]
status: draft
---

## Overview
Packaging an application with its runtime and dependencies into a Docker image eliminates "works on my machine" drift between laptops and servers. This workflow builds a version-tagged image, starts it safely with localhost port binding, confirms it stays running, and checks its startup logs. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Docker Engine or Docker Desktop running and a valid `Dockerfile` in your current project directory.

## Workflow Execution

### Step 1: Build a tagged image with `docker-build`
```bash
docker build -t myapp:1.0 .
```
Reads `./Dockerfile`, executes each build layer using `.` as the build context (make sure a `.dockerignore` excludes `node_modules`, `.git`, and `.env`), and tags the resulting image `myapp:1.0`. Expect step-by-step layer output ending with `naming to docker.io/library/myapp:1.0`.

Tagging with an explicit version (`1.0`) rather than relying only on `latest` makes it clear which build you are testing and lets you roll back to a previous local image easily.

### Step 2: Start the container with `docker-run`
```bash
docker run -d --name myapp -p 127.0.0.1:8080:8080 myapp:1.0
```
Starts `myapp:1.0` in detached background mode (`-d`), assigns the readable name `myapp`, and maps host `127.0.0.1:8080` to container port `8080`, printing the new container ID.

Binding explicitly to `127.0.0.1:8080:8080` instead of `-p 8080:8080` keeps your local dev container private to your computer rather than exposing it on your local Wi-Fi or LAN (and avoids bypassing host firewalls like `ufw` on Linux).

### Step 3: Verify container state and ports with `docker-ps`
```bash
docker ps --filter "name=myapp"
```
Lists running containers matching `myapp`, showing `STATUS` (for example, `Up 12 seconds`) and `PORTS` (`127.0.0.1:8080->8080/tcp`).

Checking `docker ps` immediately confirms the application did not crash 1 second after startup. If the output is empty, the container exited—switch to `docker ps -a` and the crashing-container debugging workflow.

### Step 4: Inspect startup output with `docker-logs`
```bash
docker logs -f --tail 50 myapp
```
Prints the last 50 lines written to stdout and stderr by the container's main process and streams new lines live as you send test requests to http://127.0.0.1:8080 (press `Ctrl+C` to stop following without stopping the container).

Checking `docker logs` confirms the app bound to `0.0.0.0:8080` inside the container, loaded its configuration cleanly, and is serving requests without runtime warnings.

## References
- [docker-build command reference](/command/docker-build)
- [docker-run command reference](/command/docker-run)
- [docker-ps command reference](/command/docker-ps)
- [docker-logs command reference](/command/docker-logs)

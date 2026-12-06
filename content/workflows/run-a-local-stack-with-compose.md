---
slug: run-a-local-stack-with-compose
title: Run a Local Stack With Docker Compose
category: docker
difficulty: intermediate
tags: [docker, docker-compose, local-dev, containers, stacks]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: docker-compose
    note: Validate your Compose file, build local images, and start the entire multi-container stack.
  - command: docker-logs
    note: Stream and inspect service logs to confirm database initialization and app startup.
  - command: docker-ps
    note: Verify every container in the stack stays healthy and check published host ports.
relatedWorkflows: [containerize-and-run-an-app, debug-a-crashing-container, clean-up-docker-disk-space]
status: draft
---

## Overview
Running a web API, database, and cache with separate `docker run` commands requires juggling manual networks, volume flags, and startup order every day. This workflow validates your `compose.yaml` file, launches the full local stack with one command, verifies startup logs, and checks container health and port bindings. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Docker Compose v2 (`docker compose`) and a `compose.yaml` (or `docker-compose.yml`) in your project folder.

## Workflow Execution

### Step 1: Validate and start the stack with `docker-compose`
```bash
docker compose config --quiet && docker compose up -d --build
```
Validates `compose.yaml` syntax and variable interpolation first (`config --quiet` exits `0` silently on valid YAML), then builds any updated local Dockerfiles (`--build`), creates the shared private network and named volumes, and starts all services in detached mode (`-d`).

Validating with `docker compose config --quiet` before `up` catches indentation typos or missing `.env` variables immediately before partially creating containers. When finished for the day, stop and remove containers cleanly with `docker compose down` (omit `-v` unless you deliberately want to wipe database volumes).

### Step 2: Check startup and inter-service logs with `docker-logs`
```bash
docker compose logs -f --tail 50 api db
```
Streams the last 50 log lines from the `api` and `db` services prefixed with color-coded service names (you can also inspect a single container directly with `docker logs -f --tail 50 <container-name>`). Press `Ctrl+C` to stop following logs without stopping the stack.

Checking logs right after `up -d` catches database migration errors, wrong connection hostnames (services talk to each other by Compose service name like `db`, not `localhost`), or port-binding issues immediately.

### Step 3: Verify running state and port mappings with `docker-ps`
```bash
docker compose ps && docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```
Displays every service in your Compose project alongside its container state (`Up (healthy)` vs `Restarting`) and exact host-to-container port mappings.

Confirming container status after reading startup logs proves that every service remained stable once initialization finished and shows the exact local URLs and ports ready for testing.

## References
- [docker-compose command reference](/command/docker-compose)
- [docker-logs command reference](/command/docker-logs)
- [docker-ps command reference](/command/docker-ps)

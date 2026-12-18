---
slug: err-docker-daemon-not-running
title: "Cannot connect to the Docker daemon"
tool: docker
category: docker
platforms: [any]
difficulty: beginner
signatures:
  - "Cannot connect to the Docker daemon at <x>. Is the docker daemon running?"
  - "error during connect: Get <x>: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified."
  - "permission denied while trying to connect to the Docker daemon socket at <x>"
alsoSeenAs:
  - "docker daemon is not running"
  - "cannot connect to docker.sock"
  - "docker desktop linux engine pipe not found on windows"
  - "docker ps fails because docker service is stopped"
commands: [docker-ps, docker-run, systemctl]
relatedErrors: [err-permission-denied]
status: draft
---

## What it means
The `docker` CLI could not open a connection to the background Docker Engine (`dockerd`) socket or Windows named pipe—either because the daemon is stopped, or because your user lacks permission to access `/var/run/docker.sock`.

## Likely causes
1. Docker Desktop (macOS/Windows) has not been launched yet or is still starting up.
2. On Linux, the `docker.service` systemd unit is stopped or not enabled on boot.
3. On Linux, your user is not in the `docker` group (`permission denied while trying to connect to the Docker daemon socket`).
4. `DOCKER_HOST` or `docker context` points to a stale socket or unreachable remote engine.

## How to fix it
1. Check whether the `docker` service is active on Linux:
   ```bash
   systemctl is-active docker || sudo systemctl start docker
   ```
   > Prints `active` (or starts the Docker daemon immediately).
2. If you see `permission denied` on `/var/run/docker.sock`, add your user to the `docker` group and refresh your session:
   ```bash
   sudo usermod -aG docker "$USER" && newgrp docker
   ```
   > Grants your user access to the Docker socket without needing `sudo` on every `docker` command.
3. Verify the CLI can talk to the engine and check your active context:
   ```bash
   docker context ls && docker ps
   ```
   > Lists active contexts and prints running containers without connection errors.

## Platform notes
- **macOS & Windows:** Start **Docker Desktop** and wait for the engine icon to stop animating; on Windows WSL2, enable WSL integration in Docker Desktop settings.

## See also
- [docker-ps](/command/docker-ps)
- [systemctl](/command/systemctl)

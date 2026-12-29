---
slug: err-docker-permission-denied-sock
title: "permission denied while trying to connect to the Docker daemon socket"
tool: docker
category: docker
platforms: [unix]
difficulty: beginner
signatures:
- "permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: <x>"
- "Got permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: <x>"
alsoSeenAs:
- docker ps permission denied var run docker sock
- docker requires sudo on linux
- got permission denied trying to connect to docker daemon
- cannot run docker without sudo on ubuntu or wsl
commands: [docker-ps, docker-run]
relatedTasks: [how-check-container-port-mappings, how-check-docker-version-and-daemon-info, how-debug-distroless-or-minimal-container]
relatedErrors: [err-docker-daemon-not-running]
status: draft
---

## What it means
The Docker daemon is running, but your current Linux user account does not have read/write permission on the Unix socket `/var/run/docker.sock` (which is owned by `root:docker`).

## Likely causes
1. Your user account has not been added to the `docker` group after installing Docker Engine on Linux.
2. You added yourself to the `docker` group, but have not logged out and back in (or started a new shell session) to refresh your group membership.
3. A container or CI runner mounted `/var/run/docker.sock` with a non-root UID that does not match the host `docker` group GID.

## How to fix it

### 1. Check socket ownership and your current groups
```bash
ls -l /var/run/docker.sock && id
```
> Confirms `/var/run/docker.sock` is owned by `root docker` (`srw-rw----`) and shows whether `docker` is missing from your `groups=` list.

### 2. Add your user to the docker group
```bash
sudo usermod -aG docker "$USER"
```
> Appends (`-aG`) your account to the `docker` group without removing existing group memberships. Note that `docker` group membership grants root-equivalent privileges on the host—only add trusted users.

### 3. Refresh your shell session and verify
```bash
newgrp docker
docker ps
```
> Activates the `docker` group in your current terminal immediately (log out and back in so all desktop terminals and IDEs inherit it). `docker ps` now prints the container table without `sudo`.

## Platform notes
- **Linux (rootless alternative):** If you do not want to grant root-equivalent `docker` group access on a shared machine, install Docker in Rootless mode instead of adding users to `docker`.
- **macOS and Windows:** Docker Desktop manages socket permissions automatically; this error mainly occurs on native Linux installs or Docker Engine installed directly inside WSL 2.

## Prevent it
- Never fix this with `sudo chmod 666 /var/run/docker.sock`, which lets any local process take over the host as root. Always use the `docker` group or Rootless Docker.

## See also
- [docker-ps](/command/docker-ps)
- [docker-run](/command/docker-run)

---
slug: how-check-changed-files-inside-container
question: How do I see which files were added, modified, or deleted inside a running container's filesystem?
alsoAsked:
  - see changed files inside docker container
  - docker diff command A C D meaning
  - audit filesystem changes in running container
  - check what a container modified on disk
  - inspect container writable layer changes
  - find unexpected files written inside container
  - docker diff before docker commit
category: docker
difficulty: intermediate
supportedOS: [linux, macos, windows]
commands: [docker-ps, docker-cp, docker-commit]
relatedTasks:
  [
    how-create-image-from-modified-container,
    how-run-container-with-read-only-filesystem,
    how-view-running-containers,
  ]
status: draft
---

## Short answer
Run `docker diff <container>` to list every file or directory Added (`A`), Changed (`C`), or Deleted (`D`) in the container's writable layer compared to its base image.

```bash
docker diff my-app
```

## Steps
1. Identify the container you want to audit (works on both running and stopped containers):
   ```bash
   docker ps -a --format "table {{.ID}}\t{{.Names}}\t{{.Status}}"
   ```
   > Lists container names and statuses.

2. Inspect all filesystem modifications inside the container's writable layer:
   ```bash
   docker diff my-app
   ```
   > Prints lines prefixed with `A` (added), `C` (changed), or `D` (deleted)—for example, `C /etc` and `A /tmp/debug.log`.

3. Copy any newly created or modified file out to your host for inspection:
   ```bash
   docker cp my-app:/tmp/debug.log ./debug.log
   ```
   > Extracts `/tmp/debug.log` from `my-app` to `./debug.log` on your host without modifying the container.

## How it works
Every container runs on top of read-only image layers plus one thin read-write overlay layer (`overlay2`). `docker diff` inspects that upper writable layer and compares it against the underlying image layers, reporting every path that was created, altered, or hidden by a whiteout (`D`). Changes written to mounted volumes (`-v`) or `--tmpfs` mounts bypass the container layer and are excluded from `docker diff`.

## Variations
- Filter `docker diff` output for strictly newly added files (`A`): `docker diff my-app | grep '^A '`
- Check `docker diff` before running `docker commit` so you know exactly what changes will be baked into the snapshot image.
- Enforce zero filesystem mutations in production by running with `--read-only`.

## Common mistakes
- Expecting `docker diff` to show files written inside a mounted volume (`-v`) or bind mount; `docker diff` inspects only the container's internal writable layer, not external mounts.
- Seeing `C /etc` or `C /var` and assuming every file inside `/etc` changed; overlay filesystems mark parent directories `C` when a child file inside them changes.
- Ignoring unexpected `A` writes in `/tmp` or `/app` on a container you plan to harden with `--read-only`; use `docker diff` during staging tests to identify which paths legitimately need `--tmpfs` or volume mounts.

## See also
- [docker-cp](/command/docker-cp)
- [docker-commit](/command/docker-commit)
- [How do I snapshot a manually modified container into a new image for debugging or forensics?](/how/how-create-image-from-modified-container)
- [How do I harden a container with a read-only root filesystem while still allowing temporary writes to /tmp?](/how/how-run-container-with-read-only-filesystem)

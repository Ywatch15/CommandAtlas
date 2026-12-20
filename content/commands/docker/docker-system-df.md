---
slug: docker-system-df
name: docker system df
category: docker
difficulty: beginner
supportedOS: [linux, macos, windows]
platforms: [unix, powershell, cmd]
tags: [docker, disk, storage, cleanup, troubleshooting]
aliases: []
relatedCommands: [docker-system-prune, docker-images, docker-ps, docker-volume]
alternatives: []
status: draft
---

## What is it?
`docker system df` reports how much disk space Docker currently consumes across four storage categories—Images, Containers, Local Volumes, and Build Cache—and shows how much space is reclaimable.

## Why does it exist?
Docker artifacts (unused layers, stopped containers, dangling volumes, and BuildKit cache) accumulate silently until a host runs out of disk space. `docker system df` gives a quick breakdown before you run `docker system prune`.

## Syntax
```bash
docker system df [OPTIONS]
```

## Flags
| Flag | Long | Type | Description |
| --- | --- | --- | --- |
| `-v` | `--verbose` | boolean | Show detailed space usage for every image, container, volume, and build cache entry |
| | `--format` | string | Format output using a Go template (for example, `table {{.Type}}\t{{.Size}}\t{{.Reclaimable}}`) |

## Examples
1. View a summary of Docker disk usage:
   ```bash
   docker system df
   ```
   > Prints a table with `TYPE`, `TOTAL`, `ACTIVE`, `SIZE`, and `RECLAIMABLE` columns for Images, Containers, Local Volumes, and Build Cache.

2. Show per-item disk breakdown:
   ```bash
   docker system df -v
   ```
   > Lists every individual image, container, volume, and build cache entry with its exact size and reference count so you can see which specific artifact consumes the most space.

3. Format output for scripts or quick checks:
   ```bash
   docker system df --format "table {{.Type}}\t{{.Size}}\t{{.Reclaimable}}"
   ```
   > Prints only the storage type, total size, and reclaimable space in a compact table.

## Real-World Scenarios
- **Diagnosing a full CI runner or dev machine:** Run `docker system df` to see whether build cache, dangling images, or unreferenced volumes are filling the disk before pruning.
- **Auditing large images:** Run `docker system df -v` to spot oversized base images or old tagged builds that are no longer used by any running container.

## When should it NOT be used?
- Do not use `docker system df` to inspect space inside a running container's mounted filesystem—use `df -h` inside the container instead.
- Do not assume `RECLAIMABLE` space will shrink the host virtual disk file (`Docker.raw` or WSL 2 `ext4.vhdx`) immediately on macOS/Windows without compacting.

## Alternatives
- `ncdu /var/lib/docker` or `du -sh /var/lib/docker/*` on Linux to inspect raw host directory sizes.

## How it works internally
`docker system df` queries the Docker daemon's image, container, volume, and BuildKit cache stores over the Docker Engine API (`GET /system/df`) and aggregates active vs. unreferenced sizes.

## Performance Notes
`docker system df -v` can take a few seconds on hosts with hundreds of images or large BuildKit caches because the daemon calculates per-item layer and cache sizes.

## Security Notes
`docker system df` is read-only and requires access to the Docker daemon socket (or root/docker group membership on Linux).

## Common Mistakes
- Expecting `docker system df` to free space on its own—it is strictly a read-only report; use `docker system prune` or `docker builder prune` to reclaim space.
- Forgetting `-v` when trying to find *which* specific image or volume is consuming gigabytes.

## Best Practices
- Run `docker system df` before and after `docker system prune` to confirm how much space was actually reclaimed.
- Pair with `--format` in monitoring scripts to alert when `Reclaimable` or `Size` crosses a threshold.

## Interview Questions
1. **Q:** What four storage categories does `docker system df` report?
   **A:** Images, Containers, Local Volumes, and Build Cache.
2. **Q:** How do you see which specific image or volume is taking up the most space?
   **A:** Pass `-v` (`--verbose`): `docker system df -v`.

## Practice Problems
1. Print a compact table showing only the storage `Type`, `Size`, and `Reclaimable` columns using `--format`.

## References
- [Docker Docs: docker system df](https://docs.docker.com/reference/cli/docker/system/df/)
- [docker-system-prune](/command/docker-system-prune)
- [docker-images](/command/docker-images)
- [docker-ps](/command/docker-ps)
- [docker-volume](/command/docker-volume)

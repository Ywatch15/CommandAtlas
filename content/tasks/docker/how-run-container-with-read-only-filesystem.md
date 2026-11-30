---
slug: how-run-container-with-read-only-filesystem
question: How do I harden a container with a read-only root filesystem while still allowing temporary writes to /tmp?
alsoAsked:
  - docker run --read-only root filesystem
  - read only container with writable /tmp tmpfs
  - harden docker container immutable filesystem
  - fix read-only file system error inside container /tmp
  - docker run --read-only --tmpfs /tmp size limit
  - drop capabilities and read-only rootfs docker
  - immutable container rootfs with writable cache volume
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-run, docker-inspect]
relatedTasks:
  [
    how-check-changed-files-inside-container,
    how-limit-container-memory-and-cpu,
    how-run-command-as-root-inside-container,
  ]
status: draft
---

## Short answer
Launch the container with `--read-only` and attach an in-memory `--tmpfs /tmp` mount (with `noexec,nosuid` and a size cap) so the container's OS and app files remain immutable while temporary runtime files still work.

```bash
docker run -d --name api --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m my-api:latest
```

## Steps
1. First run your app briefly in staging and inspect `docker diff` to discover every path it legitimately writes to (such as `/tmp`, `/var/run`, or `/app/cache`):
   ```bash
   docker diff my-api-staging
   ```
   > Lists paths modified in the writable layer so you know which directories need `--tmpfs` or a volume mount.

2. Start the hardened container with `--read-only` plus an in-memory `--tmpfs` mount for `/tmp`:
   ```bash
   docker run -d --name api --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m my-api:latest
   ```
   > Mounts the container root filesystem read-only while providing a 64 MiB non-executable RAM disk at `/tmp`.

3. Verify the read-only setting and test that writes outside `/tmp` are blocked:
   ```bash
   docker inspect --format '{{.HostConfig.ReadonlyRootfs}}' api && docker exec api sh -c 'touch /etc/test 2>&1 || true'
   ```
   > Prints `true` and confirms creating `/etc/test` fails with `Read-only file system`.

## How it works
`--read-only` instructs Docker to mount the container's root overlay filesystem with the kernel `MS_RDONLY` flag, preventing any process (even `root` inside the container) from modifying binaries, configs, or libraries on disk. Layering `--tmpfs /tmp:rw,noexec,nosuid,size=64m` overlays an isolated in-memory `tmpfs` strictly on `/tmp` that vanishes automatically when the container stops.

## Variations
- Mount multiple writable runtime directories (for example, Nginx PID and cache paths): `docker run -d --read-only --tmpfs /var/cache/nginx:rw,noexec,nosuid,size=64m --tmpfs /var/run:rw,noexec,nosuid,size=16m nginx:alpine`
- Combine `--read-only` with `--cap-drop=ALL --security-opt=no-new-privileges:true` for defense-in-depth hardening.
- Configure the same setup in Docker Compose: set `read_only: true` and `tmpfs: ["/tmp:rw,noexec,nosuid,size=64m"]` on the service.

## Common mistakes
- Enabling `--read-only` without `--tmpfs /tmp` on Node.js, Python, Java, or Nginx containers, causing immediate crashes on startup when libraries try to create lockfiles, sockets, or temp files in `/tmp` or `/var/run`.
- Omitting `size=64m` on `--tmpfs`, which lets a container allocate up to 50% of host RAM in `/tmp` (counted against `--memory`) and trigger an OOM kill.
- Omitting `noexec,nosuid` on `--tmpfs /tmp`, allowing an attacker who writes a payload to `/tmp` to execute it directly from `/tmp`.

## See also
- [docker-run](/command/docker-run)
- [docker-inspect](/command/docker-inspect)
- [How do I see which files were added, modified, or deleted inside a running container's filesystem?](/how/how-check-changed-files-inside-container)
- [How do I cap how much RAM and CPU a container is allowed to consume?](/how/how-limit-container-memory-and-cpu)

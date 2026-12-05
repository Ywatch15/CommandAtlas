---
slug: how-create-image-from-modified-container
question: How do I snapshot a manually modified container into a new image for debugging or forensics?
alsoAsked:
  - docker commit container to new image
  - save changes made inside running container as image
  - snapshot crashed container filesystem for debugging
  - docker commit pause vs no-pause
  - inspect docker diff before docker commit
  - turn modified container into reproducible dockerfile
  - debug stopped container by committing it to image
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-commit, docker-images, docker-run ]
relatedTasks: [ how-check-changed-files-inside-container, how-override-container-entrypoint-for-debugging, how-inspect-image-layers-and-size ]
status: draft
---

## Short answer
Inspect the container's modified files first with `docker diff <container>`, then snapshot its writable layer into a new local image with `docker commit <container> <new-image:tag>`.

```bash
docker commit -m "Debug snapshot" my-app my-app:debug-snapshot
```

## Platforms

### Any shell

#### Steps
1. Audit what changed inside the container before snapshotting (and ensure no secrets were written into `/tmp` or `/app`):
   ```bash
   docker diff my-app
   ```
   > Lists all Added (`A`), Changed (`C`), and Deleted (`D`) paths inside the container's writable layer.

2. Snapshot the container into a tagged debug image:
   ```bash
   docker commit -m "Snapshot before restart" my-app my-app:debug-2026-11-30
   ```
   > Pauses `my-app` briefly (by default) for filesystem consistency, saves its writable layer as a new image layer, and prints the new `sha256:...` image ID.

3. Launch a shell from the snapshot image (overriding entrypoint if needed) to investigate offline while leaving production untouched:
   ```bash
   docker run --rm -it --entrypoint sh my-app:debug-2026-11-30
   ```
   > Opens an interactive shell inside an identical copy of the snapshotted filesystem.

#### Variations
- Commit a *crashed/stopped* container whose entrypoint failed, then inspect its state with `--entrypoint sh`.
- Override `CMD` or `ENV` while committing with `--change`: `docker commit --change='CMD ["sh"]' my-app my-app:debug`
- Avoid pausing a latency-sensitive live container during forensics (only for read-only inspection): `docker commit --pause=false my-app my-app:live-snap`

## How it works
`docker commit` freezes the container's upper `overlay2` read-write layer into a new read-only OCI image layer stacked on top of the container's base image, preserving `ENV`, `WORKDIR`, and `ENTRYPOINT` metadata. By default it pauses the container momentarily during the snapshot unless `--pause=false` is passed.

## Common mistakes
- Using `docker commit` as a substitute for a `Dockerfile` in production—**warning:** committed images are opaque, unrepeatable "snowflake" builds with no source history and can accidentally bake in temporary secrets, caches, or `root` debug tools. Use `docker commit` strictly for debugging/forensics and codify permanent changes in your `Dockerfile`.
- Expecting `docker commit` to capture data inside mounted volumes (`-v pg_data:/var/lib/postgresql/data`); volumes live outside the container's writable layer and are **excluded** from `docker commit` snapshots.
- Pushing a `docker commit` forensic snapshot to a public registry before checking `docker diff` for `.env` files, tokens, or core dumps.

## See also
- [docker-commit](/command/docker-commit)
- [docker-images](/command/docker-images)
- [docker-run](/command/docker-run)
- [How do I see which files were added, modified, or deleted inside a running container's filesystem?](/how/how-check-changed-files-inside-container)
- [A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?](/how/how-override-container-entrypoint-for-debugging)

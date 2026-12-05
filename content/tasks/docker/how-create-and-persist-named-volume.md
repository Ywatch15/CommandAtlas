---
slug: how-create-and-persist-named-volume
question: How do I create a named Docker volume so database data survives container deletion?
alsoAsked:
  - persist database data across container restarts and removal docker
  - create named docker volume docker volume create
  - mount named volume in docker run -v or --mount
  - list and inspect docker volumes
  - why use named volume instead of bind mount for database
  - keep postgres or mysql data when container is removed
  - inspect where docker named volume is stored on host
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-volume, docker-run ]
relatedTasks: [ how-backup-and-restore-docker-volume, how-find-and-remove-orphaned-volumes, how-mount-local-folder-into-container, how-stop-and-remove-container ]
status: draft
---

## Short answer
Create a named volume with `docker volume create <name>` and mount it to the container's data directory (`--mount type=volume,src=<name>,dst=<container-path>`) so your data persists even when containers are stopped or removed.

```bash
docker volume create pgdata && docker run -d --name db --mount type=volume,src=pgdata,dst=/var/lib/postgresql/data -e POSTGRES_PASSWORD=secret postgres:16-alpine
```

## Platforms

### Any shell

#### Steps
1. Create a named Docker volume:
   ```bash
   docker volume create pgdata
   ```
   > Creates a Docker-managed volume named `pgdata` and prints `pgdata`.

2. Attach the volume to your container's data path and start the container:
   ```bash
   docker run -d --name db --mount type=volume,src=pgdata,dst=/var/lib/postgresql/data -e POSTGRES_PASSWORD=secret postgres:16-alpine
   ```
   > Mounts `pgdata` into `/var/lib/postgresql/data` (and automatically seeds any initial files from the image if the volume was empty).

3. Stop and remove the container, then start a new container pointing to the same `pgdata` volume to verify persistence:
   ```bash
   docker stop db && docker rm db && docker run -d --name db-v2 --mount type=volume,src=pgdata,dst=/var/lib/postgresql/data -e POSTGRES_PASSWORD=secret postgres:16-alpine
   ```
   > Confirms existing database data stored in `pgdata` survives container replacement intact.

4. List existing volumes and inspect `pgdata`'s mountpoint and metadata:
   ```bash
   docker volume ls && docker volume inspect pgdata
   ```
   > Shows `pgdata` in the volume list and prints its JSON details (`Name`, `Driver`, `Mountpoint`, `Labels`).

#### Variations
- Equivalent `-v` syntax when running a container: `docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=secret postgres:16-alpine`
- Create a volume automatically on `docker run` without a separate `docker volume create` step: `docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=secret postgres:16-alpine`
- Attach metadata labels to a volume for easier tracking and cleanup: `docker volume create --label project=commandatlas ca-data`

## How it works
Named volumes are managed directly by the Docker daemon under its storage area rather than tied to a single container's lifecycle or an arbitrary host path. When a named volume is mounted onto an empty target directory inside a container for the first time, Docker copies pre-existing files from that image directory into the volume automatically; removing the container never deletes the volume unless you explicitly remove it.

## Common mistakes
- Storing database data inside a container's writable layer (without a volume or bind mount) and losing all data when the container is recreated or removed; always mount a named volume on the database's data directory.
- Using a host bind mount for high-write databases on Docker Desktop (macOS/Windows) or across differing host/container UIDs when a named volume is simpler and avoids host path/permission friction; named volumes are generally preferred for database and state storage managed by Docker.
- Running `docker compose down -v` or `docker volume rm pgdata` without a backup—**warning:** removing a volume permanently erases all data stored inside it. Back up important volumes first before removing them.

## See also
- [docker-volume](/command/docker-volume)
- [docker-run](/command/docker-run)
- [How do I back up a named Docker volume to a .tar.gz file and restore it later?](/how/how-backup-and-restore-docker-volume)
- [How do I find unused dangling Docker volumes safely and remove them without deleting active database volumes?](/how/how-find-and-remove-orphaned-volumes)
- [How do I mount a local directory into a container so code changes sync live?](/how/how-mount-local-folder-into-container)

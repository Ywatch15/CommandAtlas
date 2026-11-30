---
slug: how-find-and-remove-orphaned-volumes
question: How do I find unused dangling Docker volumes safely and remove them without deleting active database volumes?
alsoAsked:
  - find dangling unused docker volumes
  - docker volume prune vs named volumes
  - delete orphaned anonymous docker volumes safely
  - check which container uses a docker volume
  - free disk space from unused docker volumes
  - prevent docker volume prune from deleting postgres data
  - difference between anonymous and named volumes docker
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-volume, docker-system-prune]
relatedTasks:
  [
    how-backup-and-restore-docker-volume,
    how-remove-all-stopped-containers,
    how-remove-dangling-none-images,
  ]
status: draft
---

## Short answer
List unattached volumes first with `docker volume ls -f dangling=true`, inspect any named volume you might need later, and clean up strictly *anonymous* unattached volumes with `docker volume prune` (which skips named volumes by default in Docker 23+).

```bash
docker volume ls -f dangling=true
```

## Steps
1. List all volumes not currently attached to any running or stopped container (`dangling=true`):
   ```bash
   docker volume ls -f "dangling=true"
   ```
   > Displays unattached anonymous volumes (64-character hex IDs) and any unattached *named* volumes (such as `pg_data` if its container was removed).

2. Inspect a volume's creation time, labels, and mountpoint before deleting it:
   ```bash
   docker volume inspect my_old_vol
   ```
   > Prints `CreatedAt`, `Labels` (showing Compose project/service names), and `Mountpoint` so you never delete a database volume by mistake.

3. Remove unused anonymous volumes safely (prompts for confirmation; in Docker 23+, named volumes are preserved unless `-a` is passed):
   ```bash
   docker volume prune
   ```
   > Prompts `[y/N]` and deletes unattached anonymous volumes while keeping named volumes safe.

## How it works
Docker volumes persist data outside container lifecycles. An *anonymous* volume (created without a name via `VOLUME` in a `Dockerfile`) gets a random 64-char hex ID and is easy to orphan when containers are recreated; a *named* volume (`pg_data:/var/lib/postgresql/data`) has an explicit human-readable name. In Docker 23+, `docker volume prune` deletes only anonymous unattached volumes unless `--all` (`-a`) is passed.

## Variations
- Back up a named volume to `.tar.gz` before removing it manually with `docker volume rm <name>`.
- Remove *all* unattached volumes including unattached *named* volumes (use with extreme care—check `docker volume ls -f dangling=true` first!): `docker volume prune -a`
- Check which containers (running or stopped) currently reference a specific volume: `docker ps -a --filter "volume=pg_data"`

## Common mistakes
- Running `docker volume prune -a` or `docker system prune --volumes` when your database container is temporarily stopped/removed via `docker compose down`—**warning:** if no container currently references `pg_data`, `-a` or `--volumes` permanently wipes your entire database! Always inspect `docker volume ls -f dangling=true` and back up named volumes first.
- Running `docker volume prune` on older Docker (< 23) expecting it to spare unattached named volumes; before Docker 23, `docker volume prune` deleted *all* unattached volumes (anonymous and named alike).
- Deleting volumes inside `/var/lib/docker/volumes/` manually with `rm -rf` instead of `docker volume rm`, corrupting Docker's internal volume metadata.

## See also
- [docker-volume](/command/docker-volume)
- [docker-system-prune](/command/docker-system-prune)
- [How do I back up a named Docker volume to a .tar.gz file and restore it later?](/how/how-backup-and-restore-docker-volume)
- [How do I preview and delete all exited containers at once without touching running ones?](/how/how-remove-all-stopped-containers)

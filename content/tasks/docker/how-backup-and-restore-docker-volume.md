---
slug: how-backup-and-restore-docker-volume
question: How do I back up a named Docker volume to a .tar.gz file and restore it later?
alsoAsked:
  - backup docker named volume to tar.gz
  - restore docker volume from tar backup
  - export and import docker volume data
  - copy docker volume to another server
  - tar named volume using alpine container
  - migrate docker postgres volume to new host
  - archive docker volume safely
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-run, docker-volume ]
relatedTasks: [ how-find-and-remove-orphaned-volumes, how-export-and-load-image-offline ]
status: draft
---

## Short answer
Mount the named volume and your current host directory into a temporary Alpine container to archive it with `tar -czf`, and extract the tarball back into a target volume the same way.

```bash
docker run --rm -v pg_data:/source:ro -v "$(pwd)":/backup alpine tar -czf /backup/pg_data.tar.gz -C /source .
```

## Platforms

### Any shell

#### Steps
1. Verify the exact named volume exists (and stop any database container writing to it if you need a consistent snapshot):
   ```bash
   docker volume ls
   ```
   > Lists all named Docker volumes on the host so you copy the exact volume name.

2. Back up the volume into `pg_data.tar.gz` in your current working directory (`:ro` mounts the volume read-only for safety):
   ```bash
   docker run --rm -v pg_data:/source:ro -v "$(pwd)":/backup alpine tar -czf /backup/pg_data.tar.gz -C /source .
   ```
   > Archives all files and hidden dotfiles from `pg_data` into `./pg_data.tar.gz` and deletes the temporary Alpine container automatically.

3. Restore the backup into a fresh or target named volume:
   ```bash
   docker volume create pg_data_restored && docker run --rm -v pg_data_restored:/target -v "$(pwd)":/backup alpine sh -c "tar -xzf /backup/pg_data.tar.gz -C /target"
   ```
   > Creates `pg_data_restored` and extracts the archive contents directly into the volume root.

#### Variations
- Preview the contents of a volume backup archive before restoring: `tar -tzf pg_data.tar.gz | head -n 20`
- On Windows PowerShell, use `${PWD}` instead of `$(pwd)`: `docker run --rm -v pg_data:/source:ro -v "${PWD}":/backup alpine tar -czf /backup/pg_data.tar.gz -C /source .`
- Use database-native logical dumps (`pg_dump`, `mysqldump`) for live databases you cannot stop during backup.

## How it works
Named Docker volumes live inside Docker's managed storage area (`/var/lib/docker/volumes/`), which is awkward or restricted to access directly on macOS, Windows, or rootless Linux. Mounting the volume alongside a host bind mount inside a minimal `alpine` container lets standard `tar` read and write permissions, ownership, and dotfiles cleanly across all platforms.

## Common mistakes
- Backing up a live database volume (PostgreSQL/MySQL/Redis) while the container is actively writing—**warning:** copying raw data files mid-write can produce a corrupted or unbootable database backup. Stop the database container briefly (or use `pg_dump`) before archiving the volume.
- Using `-C /source *` instead of `-C /source .`; `*` skips hidden dotfiles inside the volume, whereas `.` archives everything cleanly.
- Restoring into a non-empty volume without clearing or creating a fresh volume first, leaving stale files mixed with restored files.

## See also
- [docker-run](/command/docker-run)
- [docker-volume](/command/docker-volume)
- [How do I find unused dangling Docker volumes safely and remove them without deleting active database volumes?](/how/how-find-and-remove-orphaned-volumes)
- [How do I save a Docker image to a tarball and load it on an air-gapped server without a registry?](/how/how-export-and-load-image-offline)

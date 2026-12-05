---
slug: how-start-multi-container-app-with-compose
question: How do I start, stop, and rebuild a multi-container app defined in compose.yaml?
alsoAsked:
  - start and stop docker compose stack
  - docker compose up -d --build and down explained
  - run multi container app with docker compose
  - tear down docker compose containers and network
  - docker compose vs docker-compose command
  - start compose stack from custom file name -f
  - remove compose volumes when stopping down -v
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-compose ]
relatedTasks: [ how-view-compose-service-logs, how-recreate-single-compose-service, how-run-one-off-command-in-compose-service, how-rebuild-image-without-cache ]
status: draft
---

## Short answer
Run `docker compose up -d --build` in your project folder to build images and start all services in the background, and `docker compose down` to stop and remove the containers and network.

```bash
docker compose up -d --build
```

## Platforms

### Any shell

#### Steps
1. Build any local service images and start the entire multi-container stack detached in the background:
   ```bash
   docker compose up -d --build
   ```
   > Creates the project's default network, builds images for services with a `build:` directive, starts containers in dependency order, and prints their status.

2. Check the status and health of every service in the Compose stack:
   ```bash
   docker compose ps
   ```
   > Lists each service's container name, image, current status (`Up` or `healthy`), and published ports.

3. Stop and remove the stack's containers and network cleanly (preserving named volumes by default):
   ```bash
   docker compose down
   ```
   > Stops running containers gracefully, removes the containers and network created by Compose, and keeps named volumes intact.

#### Variations
- Specify a custom Compose file path or project name: `docker compose -f compose.prod.yaml -p prod-stack up -d`
- Stop and remove named volumes as well (destructive—deletes persisted volume data such as database files): `docker compose down -v`
- Pull updated base/registry images before starting services: `docker compose pull && docker compose up -d`

## How it works
`docker compose` reads your Compose file (`compose.yaml`, `compose.yml`, `docker-compose.yaml`, or `docker-compose.yml` in the current directory) and orchestrates containers, networks, and volumes grouped under a single project name (derived from the directory name unless overridden with `-p`). Modern Docker uses the `docker compose` subcommand rather than the legacy standalone `docker-compose` binary.

## Common mistakes
- Running `docker compose down -v` on a stateful stack without realizing `-v` wipes named volumes—**warning:** `-v` permanently deletes data stored in Compose-managed named volumes (such as PostgreSQL or Redis data). Always verify whether you want to keep data and use plain `docker compose down` when you only want to stop and remove containers and networks.
- Running `docker compose up -d` after changing code in a `Dockerfile` without `--build`, leaving the stack running an older cached image; pass `--build` whenever local `Dockerfile` build inputs change.
- Running `docker compose` from the wrong directory and accidentally creating a second duplicate set of containers with a different project name; run from your project root or pass `-f /path/to/compose.yaml`.

## See also
- [docker-compose](/command/docker-compose)
- [How do I view and follow logs for one specific service in a Docker Compose stack?](/how/how-view-compose-service-logs)
- [How do I rebuild and restart just one service in Docker Compose without restarting the database?](/how/how-recreate-single-compose-service)
- [How do I run a database migration or test command inside a Docker Compose service?](/how/how-run-one-off-command-in-compose-service)

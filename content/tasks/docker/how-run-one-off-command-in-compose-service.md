---
slug: how-run-one-off-command-in-compose-service
question: How do I run a database migration or test command inside a Docker Compose service?
alsoAsked:
  - run migration inside docker compose container
  - docker compose run vs exec difference
  - run npm test or pytest in docker compose service
  - docker compose run --rm one off command
  - execute command in already running compose service
  - clean up exited run containers in docker compose
  - run artisan or rails db:migrate with docker compose
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-compose, docker-exec ]
relatedTasks: [ how-recreate-single-compose-service, how-remove-all-stopped-containers, how-debug-container-dns-and-networking ]
status: draft
---

## Short answer
Use `docker compose exec <service> <cmd>` to run a command inside an *already running* service container, or `docker compose run --rm <service> <cmd>` to launch a fresh ephemeral container that cleans up automatically when done.

```bash
docker compose run --rm api npm run migrate
```

## Platforms

### Any shell

#### Steps
1. Option A (Service is already running and you want zero startup overhead): Execute inside the live container:
   ```bash
   docker compose exec api npm run migrate
   ```
   > Runs `npm run migrate` inside the existing `api` container using its active environment, volumes, and network.

2. Option B (Service is stopped or you want an isolated one-off container): Start a temporary container that deletes itself on exit:
   ```bash
   docker compose run --rm api npm test
   ```
   > Starts any `depends_on` services (such as `db`), runs `npm test` in a fresh `api` container without binding conflicting host ports, and removes the container on exit (`--rm`).

3. For non-interactive CI scripts, pass `-T` to disable TTY allocation cleanly:
   ```bash
   docker compose exec -T api npm run migrate
   ```
   > Prevents `the input device is not a TTY` errors in CI pipelines or piped commands.

#### Variations
- Skip starting `depends_on` services when running a purely standalone command (like a linter): `docker compose run --rm --no-deps api npm run lint`
- Open an interactive database shell inside a running `db` service: `docker compose exec db psql -U postgres`
- Override the service entrypoint when running a one-off debug command: `docker compose run --rm --entrypoint sh api`

## How it works
`docker compose exec` attaches to a currently running service container (like `docker exec`), whereas `docker compose run` provisions a brand-new container from that service's image, environment, and volume config with its `ports:` mapping disabled by default so it does not collide with the running service. Passing `--rm` ensures the ephemeral container is removed as soon as the command exits.

## Common mistakes
- Running `docker compose run api ...` *without* `--rm`, which leaves behind a new stopped container (`project-api-run-...`) on every migration or test run; always include `--rm`.
- Using `docker compose run` for `npm test` when `ports:` is needed and wondering why localhost ports aren't exposed; `run` skips port bindings unless `--service-ports` is passed (to avoid colliding with an already-running instance).
- Running `docker compose exec` in GitHub Actions or cron without `-T`, causing TTY allocation errors.

## See also
- [docker-compose](/command/docker-compose)
- [docker-exec](/command/docker-exec)
- [How do I rebuild and restart just one service in Docker Compose without restarting the database?](/how/how-recreate-single-compose-service)
- [How do I preview and delete all exited containers at once without touching running ones?](/how/how-remove-all-stopped-containers)

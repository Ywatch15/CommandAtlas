---
slug: how-recreate-single-compose-service
question: How do I rebuild and restart just one service in Docker Compose without restarting the database?
alsoAsked:
  - restart only one service in docker compose
  - rebuild single service without restarting db docker compose
  - docker compose up --no-deps --build explained
  - recreate one container in compose stack
  - apply code changes to one compose service fast
  - docker compose up -d --force-recreate single service
  - stop compose from recreating postgres when restarting web
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-compose, docker-ps ]
relatedTasks: [ how-run-one-off-command-in-compose-service, how-view-running-containers, how-check-container-healthcheck-status ]
status: draft
---

## Short answer
Run `docker compose up -d --no-deps --build <service>` to rebuild and recreate only the specified service while leaving `depends_on` services like your database untouched.

```bash
docker compose up -d --no-deps --build api
```

## Platforms

### Any shell

#### Steps
1. Check your Compose service names and current container uptimes:
   ```bash
   docker compose ps
   ```
   > Lists each service name (such as `api`, `web`, `db`) and its current status.

2. Rebuild and recreate only the target service without touching its dependencies:
   ```bash
   docker compose up -d --no-deps --build api
   ```
   > Rebuilds `api`'s image, stops and replaces only the `api` container, and leaves `db` running uninterrupted.

3. Confirm `api` restarted cleanly while `db` kept its original uptime:
   ```bash
   docker compose ps
   ```
   > Shows `api` with a fresh `Up` timestamp while `db` remains untouched.

#### Variations
- Force-recreate one service without rebuilding its image (for example, after editing `.env` variables): `docker compose up -d --no-deps --force-recreate api`
- Rebuild with `--no-cache` when troubleshooting stale dependency layers, then recreate only that service: `docker compose build --no-cache api && docker compose up -d --no-deps api`
- Stream logs for just the restarted service right away: `docker compose logs -f api`

## How it works
By default, `docker compose up <service>` also inspects and potentially recreates services listed under `depends_on` if their configuration changed. Passing `--no-deps` isolates the operation strictly to `<service>`, and `--build` ensures any `Dockerfile` or source changes are compiled into a new image before recreating the container.

## Common mistakes
- Running `docker compose restart api` after editing `Dockerfile`, `package.json`, or `.env`—`restart` only stops and starts the *existing* container without reading new env vars or rebuilding the image. Use `docker compose up -d --no-deps --build api` instead.
- Passing `docker compose down` before rebuilding one service, which tears down the entire stack including your database and networks.
- Omitting `--no-deps` when `db` is declared in `depends_on` and its healthcheck or env config was edited, causing Compose to recreate `db` too.

## See also
- [docker-compose](/command/docker-compose)
- [docker-ps](/command/docker-ps)
- [How do I run a database migration or test command inside a Docker Compose service?](/how/how-run-one-off-command-in-compose-service)
- [How do I inspect why a container is marked unhealthy and view its recent healthcheck output?](/how/how-check-container-healthcheck-status)

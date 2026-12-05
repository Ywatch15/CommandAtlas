---
slug: how-check-container-healthcheck-status
question: How do I inspect why a container is marked unhealthy and view its recent healthcheck output?
alsoAsked:
  - docker container unhealthy how to see why
  - inspect docker healthcheck logs and exit code
  - docker inspect State.Health.Log
  - check healthcheck command configured in docker container
  - debug failing healthcheck in docker compose
  - difference between starting healthy and unhealthy docker
  - view last 5 healthcheck outputs docker
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-inspect, docker-ps, docker-logs ]
relatedTasks: [ how-watch-real-time-docker-daemon-events, how-recreate-single-compose-service, how-view-running-containers ]
status: draft
---

## Short answer
Run `docker inspect --format '{{json .State.Health}}' <container>` to inspect the container's current health status, failing streak count, and the exact stdout/stderr and exit codes of its last 5 healthchecks.

```bash
docker inspect --format '{{json .State.Health}}' my-app
```

## Platforms

### Any shell

#### Steps
1. Check which containers are currently `starting` or `unhealthy`:
   ```bash
   docker ps --format "table {{.Names}}\t{{.Status}}"
   ```
   > Shows statuses such as `Up 3 minutes (unhealthy)` or `Up 12 seconds (health: starting)`.

2. Inspect the full `.State.Health` JSON (status, failing streak, and recent probe outputs):
   ```bash
   docker inspect --format '{{json .State.Health}}' my-app | python3 -m json.tool
   ```
   > Prints `Status`, `FailingStreak`, and the `Log` array containing each probe's `Start`, `End`, `ExitCode`, and `Output` (use `jq` instead of `python3 -m json.tool` if preferred).

3. Inspect the exact healthcheck command, interval, timeout, and `start_period` configured on the container:
   ```bash
   docker inspect --format '{{json .Config.Healthcheck}}' my-app
   ```
   > Shows the test command (such as `["CMD-SHELL","curl -f http://localhost:8080/health || exit 1"]`), timeout, and retries.

#### Variations
- Print only the latest healthcheck exit code and output line without needing `jq` or Python: `docker inspect --format '{{(index .State.Health.Log 0).ExitCode}}: {{(index .State.Health.Log 0).Output}}' my-app` (or loop over all 5 entries with `{{range .State.Health.Log}}{{.ExitCode}} {{.Output}}{{end}}`).
- Check the container's main application logs right alongside healthcheck failures: `docker logs --tail 50 my-app`
- Watch real-time health state transitions across all containers: `docker events --filter event=health_status`

## How it works
When an image or Compose file defines a `HEALTHCHECK`, the Docker daemon periodically runs that probe command inside the container and stores the last 5 results (`ExitCode` + `Output`) in `.State.Health.Log`. Exit `0` marks the container `healthy`, while `retries` consecutive non-zero exits (after `start_period` elapses) flip it to `unhealthy`.

## Common mistakes
- Checking `docker logs my-app` expecting to see why the healthcheck failed—healthcheck stdout/stderr goes to `docker inspect .State.Health.Log`, not the container's main log stream!
- Using `curl` or `wget` in a `HEALTHCHECK` on a minimal/distroless image that does not have `curl` installed, causing every probe to fail with `exit code 127` (command not found).
- Setting a `start_period` that is shorter than the app's warm-up or database-migration time, causing `depends_on: condition: service_healthy` to abort early.

## See also
- [docker-inspect](/command/docker-inspect)
- [docker-ps](/command/docker-ps)
- [docker-logs](/command/docker-logs)
- [How do I stream live container lifecycle events (start, die, oom, health_status) for troubleshooting?](/how/how-watch-real-time-docker-daemon-events)
- [How do I rebuild and restart just one service in Docker Compose without restarting the database?](/how/how-recreate-single-compose-service)

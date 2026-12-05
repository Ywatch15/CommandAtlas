---
slug: how-view-compose-service-logs
question: How do I view and follow logs for one specific service in a Docker Compose stack?
alsoAsked:
  - docker compose logs for single service
  - follow live logs of one compose container -f
  - filter docker compose logs by service name and time
  - show timestamps in docker compose logs
  - tail last 100 lines of compose service logs
  - view logs of crashed service in docker compose
  - docker compose logs no color for grep
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-compose ]
relatedTasks: [ how-start-multi-container-app-with-compose, how-view-and-follow-container-logs, how-recreate-single-compose-service ]
status: draft
---

## Short answer
Run `docker compose logs -f --tail 100 <service-name>` from your Compose project directory to inspect recent logs and follow live output for a single service.

```bash
docker compose logs -f --tail 100 api
```

## Platforms

### Any shell

#### Steps
1. Print the last 100 log lines for a single service (`api`) and follow new entries live:
   ```bash
   docker compose logs -f --tail 100 api
   ```
   > Displays the most recent 100 log lines from the `api` service container(s) and streams new lines until you press `Ctrl+C`.

2. Add timestamps (`-t`) and time filtering (`--since`) to narrow down an error window:
   ```bash
   docker compose logs -t --since 30m api
   ```
   > Shows timestamped log lines produced by `api` during the last 30 minutes and exits immediately without following.

3. Disable ANSI colors (`--no-color`) when piping logs into text search or log files:
   ```bash
   docker compose logs --no-color api 2>&1 | grep -i "error"
   ```
   > Strips color escape codes so pattern matching and saved logs stay clean.

#### Variations
- Follow logs across two specific services together (such as `api` and `worker`) while ignoring `db`: `docker compose logs -f --tail 50 api worker`
- Include timestamps along with the container ID/name in output: `docker compose logs -f -t --tail 50 api`
- Target a Compose file outside the current directory: `docker compose -f ./infra/compose.yaml logs -f --tail 100 api`

## How it works
`docker compose logs` queries the underlying container logs for each container belonging to the specified service name(s) in your Compose project, prefixes lines with the service name (helpful when following multiple services at once), and streams them to your terminal.

## Common mistakes
- Passing the *container* name (such as `my-project-api-1`) instead of the *service* name (`api`) when a Compose project has multiple replicas or custom naming; use the service key defined under `services:` in `compose.yaml`.
- Running `docker compose logs` without `--tail` or `--since` on a long-running stack with huge log history, flooding your terminal; start with `--tail 100` or `--since 15m`.
- Worrying that `Ctrl+C` during `docker compose logs -f` stopped your stack; `Ctrl+C` only stops log streaming—your services keep running.

## See also
- [docker-compose](/command/docker-compose)
- [How do I start, stop, and rebuild a multi-container app defined in compose.yaml?](/how/how-start-multi-container-app-with-compose)
- [How do I check a container's logs and watch new output in real time?](/how/how-view-and-follow-container-logs)

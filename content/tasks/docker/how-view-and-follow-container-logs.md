---
slug: how-view-and-follow-container-logs
question: How do I check a container's logs and watch new output in real time?
alsoAsked:
  - view docker container logs live
  - docker logs -f --tail 100 explained
  - show timestamps in docker logs
  - filter docker logs for errors with grep
  - check logs of a stopped or crashed container docker
  - docker logs since 30m or specific timestamp
  - why are docker logs empty for my app
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-logs ]
relatedTasks: [ how-run-container-in-background, how-list-running-and-stopped-containers, how-open-shell-inside-running-container ]
status: draft
---

## Short answer
Run `docker logs -f --tail 100 <container>` to print the last 100 log lines and stream new output live in your terminal (`Ctrl+C` exits the log viewer without stopping the container).

```bash
docker logs -f --tail 100 web-server
```

## Platforms

### Any shell

#### Steps
1. Print the most recent 100 log lines from the container:
   ```bash
   docker logs --tail 100 web-server
   ```
   > Outputs the last 100 lines written by the container's main process to `stdout` and `stderr` (works on both running and stopped containers).

2. Follow new log lines in real time with timestamps:
   ```bash
   docker logs -f --tail 50 -t web-server
   ```
   > Shows the last 50 lines prefixed with timestamps and keeps streaming new lines until you press `Ctrl+C`.

3. Filter recent logs for errors (combining `stderr` and `stdout` with `2>&1` so error lines are not missed):
   ```bash
   docker logs --since 1h web-server 2>&1 | grep -iE "error|exception|fatal"
   ```
   > Prints matching error lines from the past hour.

#### Variations
- View logs from a specific time window (relative duration or ISO timestamp): `docker logs --since 30m web-server` or `docker logs --since "2026-11-30T10:00:00Z" --until "2026-11-30T10:15:00Z" web-server`
- Combine `docker logs` with `tail` or `awk` for custom log slicing and formatting: `docker logs --tail 200 web-server | awk '{print $1,$NF}'`
- In Windows PowerShell, combine standard error and output before filtering if needed (in POSIX shells use `2>&1 | grep ...`).

## How it works
By default (under the `json-file` or `local` logging driver), Docker captures whatever the container's main process writes to standard output (`stdout`) and standard error (`stderr`) and serves that stream through `docker logs`. Any logs written solely to an internal file inside the container (such as `/var/log/app.log`) without being forwarded to `stdout`/`stderr` will not appear in `docker logs`.

## Common mistakes
- Pressing `Ctrl+C` while running `docker logs -f` and worrying it stopped the container; `Ctrl+C` only detaches your log stream—the container keeps running.
- Seeing empty `docker logs` even though your app is writing to a log file inside the container; configure your app to log to `stdout`/`stderr` (or symlink its log file to `/dev/stdout` and `/dev/stderr`).
- Running unfiltered `docker logs <container>` on a chatty service with gigabytes of logs; start with `--tail 100` or `--since 15m` to stay focused on the relevant window.

## See also
- [docker-logs](/command/docker-logs)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
- [How do I see all currently running containers as well as stopped ones?](/how/how-list-running-and-stopped-containers)
- [How do I open an interactive bash or sh shell inside a running container?](/how/how-open-shell-inside-running-container)

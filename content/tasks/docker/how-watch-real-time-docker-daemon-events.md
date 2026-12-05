---
slug: how-watch-real-time-docker-daemon-events
question: How do I stream live container lifecycle events (start, die, oom, health_status) for troubleshooting?
alsoAsked:
  - stream live docker events terminal
  - docker events filter by container or event type
  - watch container crash die and oom events in real time
  - inspect past docker events with --since and --until
  - monitor docker healthcheck status changes live
  - docker events format json for scripting
  - troubleshoot restart loops with docker events
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-ps, docker-logs, docker-inspect ]
relatedTasks: [ how-diagnose-container-oom-killed-exit-137, how-check-container-healthcheck-status, how-view-running-containers ]
status: draft
---

## Short answer
Run `docker events` to stream real-time daemon events, or filter for crashes and OOM kills across the last hour with `docker events --since 1h --filter event=die --filter event=oom`.

```bash
docker events --filter "event=die" --filter "event=oom" --filter "event=health_status"
```

## Platforms

### Any shell

#### Steps
1. Stream live lifecycle events for crashes, OOM kills, and healthcheck transitions:
   ```bash
   docker events --filter "event=die" --filter "event=oom" --filter "event=health_status"
   ```
   > Keeps a live feed open printing timestamped container events (`die exitCode=1`, `oom`, `health_status: unhealthy`) until you press `Ctrl+C`.

2. Filter events to a single noisy container:
   ```bash
   docker events --filter "container=my-app"
   ```
   > Shows every `create`, `start`, `exec_create`, `die`, or `kill` event strictly for `my-app`.

3. Query historical events from the past 30 minutes and exit immediately (useful in scripts or post-mortem checks):
   ```bash
   docker events --since 30m --until 0s --format '{{.Time}} {{.Type}} {{.Action}} {{.Actor.Attributes.name}}'
   ```
   > Prints a clean summary of recent daemon events from the last 30 minutes up to now and returns to your prompt.

#### Variations
- Stream events as raw JSON lines for piping into `jq`: `docker events --format '{{json .}}'`
- Watch all events across a Compose project using label filters: `docker events --filter "label=com.docker.compose.project=myapp"`
- Check container logs and inspect exit code immediately after seeing a `die` event: `docker logs --tail 50 my-app && docker inspect --format '{{.State.ExitCode}} {{.State.OOMKilled}}' my-app`

## How it works
The Docker daemon maintains an in-memory event stream (`GET /events`) emitting structured notifications whenever containers, images, volumes, or networks change state. Filtering with `--filter` (`container=`, `event=`, `type=`) lets you isolate crash loops or OOM events without tailing every container's stdout.

## Common mistakes
- Running `docker events --since 1h` without `--until 0s` inside a script and wondering why the command hangs forever; without `--until`, `docker events` stays attached in live-streaming mode.
- Expecting `docker events --since 7d` to return last week's events; Docker's in-memory event ring buffer is bounded (typically holding recent events since daemon start, not multi-day persistent logs).
- Confusing `kill` events (a stop signal was sent) with `die` events (the container actually exited with an `exitCode`).

## See also
- [docker-ps](/command/docker-ps)
- [docker-logs](/command/docker-logs)
- [docker-inspect](/command/docker-inspect)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
- [How do I inspect why a container is marked unhealthy and view its recent healthcheck output?](/how/how-check-container-healthcheck-status)

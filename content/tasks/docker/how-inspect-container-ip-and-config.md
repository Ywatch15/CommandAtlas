---
slug: how-inspect-container-ip-and-config
question: How do I find a container's internal IP address, mounts, and full JSON configuration?
alsoAsked:
  - get IP address of running docker container
  - docker inspect format IP address and mounts
  - view full JSON details of docker container or image
  - check mounted volumes and bind mounts of container
  - inspect container restart policy and env vars docker
  - check container exit code and error reason in docker inspect
  - filter docker inspect output with go template
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-inspect ]
relatedTasks: [ how-check-container-port-mappings, how-diagnose-container-oom-killed-exit-137, how-check-container-healthcheck-status, how-debug-container-dns-and-networking ]
status: draft
---

## Short answer
Run `docker inspect <container>` for the full JSON object, or pass `--format` (such as `range .NetworkSettings.Networks`) to extract specific fields like internal IP addresses and mounts cleanly.

```bash
docker inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' web-server
```

## Platforms

### Any shell

#### Steps
1. Get the container's internal IP address(es) across its attached networks:
   ```bash
   docker inspect --format '{{range $net,$cfg := .NetworkSettings.Networks}}{{$net}}: {{$cfg.IPAddress}} {{end}}' web-server
   ```
   > Prints each attached network name and its assigned container IP address (for example, `bridge: 172.17.0.2`).

2. List all volume and bind mounts attached to the container (`Type`, `Source`, `Destination`, and `Mode`):
   ```bash
   docker inspect --format '{{range .Mounts}}{{.Type}}: {{.Source}} -> {{.Destination}} ({{.Mode}}){{"\n"}}{{end}}' web-server
   ```
   > Prints one line per mount so you can verify exact host/volume sources and container target paths.

3. Check exit status, OOM flag, and restart count (especially useful after a container stops or crashes):
   ```bash
   docker inspect --format 'Status={{.State.Status}} ExitCode={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} Restarts={{.RestartCount}}' web-server
   ```
   > Displays the container's live or final state along with whether the Linux OOM killer terminated it.

4. View the complete raw JSON when searching for any field name:
   ```bash
   docker inspect web-server | less
   ```
   > Outputs the full JSON metadata object (press `/` in `less` to search keys like `Mounts`, `Env`, or `Health`, and `q` to quit).

#### Variations
- Output compact JSON for a specific nested section (such as `.State` or `.HostConfig.RestartPolicy`): `docker inspect --format '{{json .State}}' web-server`
- Inspect an image or named volume instead of a container using the same command: `docker inspect nginx:alpine` or `docker inspect my-data-volume`
- In Windows PowerShell, wrap `--format` expressions in double quotes (`"{{...}}"`) so PowerShell does not treat braces `{}` specially.

## How it works
`docker inspect` queries the Docker daemon for the full low-level state and configuration record of a container, image, volume, or network and returns it as JSON. Passing `--format` evaluates a Go template directly against that JSON structure so you can pull out exact fields without writing external parsers.

## Common mistakes
- Reading `.NetworkSettings.IPAddress` at the top level instead of looping over `.NetworkSettings.Networks` on user-defined bridge networks; top-level `IPAddress` can be empty when a container is attached to a custom network—always iterate `.NetworkSettings.Networks`.
- Relying on a container's internal IP address (`172.17.0.x`) from your host machine on Docker Desktop (macOS/Windows), where container IPs live inside the Docker VM network rather than your host's network namespace; connect via published `-p` ports (`localhost:<host-port>`) instead.
- Passing an invalid Go template field name and getting `<no value>` silently; verify exact key names in `docker inspect <container>` first.

## See also
- [docker-inspect](/command/docker-inspect)
- [How do I see which host ports are mapped to a running container?](/how/how-check-container-port-mappings)
- [My container exited with code 137—how do I confirm whether it was OOM-killed and inspect its memory limit?](/how/how-diagnose-container-oom-killed-exit-137)
- [How do I inspect why a container is marked unhealthy and view its recent healthcheck output?](/how/how-check-container-healthcheck-status)

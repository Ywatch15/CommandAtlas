---
slug: how-open-shell-inside-running-container
question: How do I open an interactive bash or sh shell inside a running container?
alsoAsked:
  - enter running docker container bash or sh
  - docker exec -it sh vs bash explained
  - run command inside running container terminal
  - bash not found inside alpine docker container fix
  - exit container shell without stopping container
  - ssh into running docker container
  - check files and env vars inside running container
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-exec ]
relatedTasks: [ how-run-container-in-background, how-run-command-as-root-inside-container, how-override-container-entrypoint-for-debugging, how-view-and-follow-container-logs ]
status: draft
---

## Short answer
Run `docker exec -it <container> sh` (or `bash` if installed) to open an interactive shell inside a running container; type `exit` to leave the shell while keeping the container running.

```bash
docker exec -it web-server sh
```

## Platforms

### Any shell

#### Steps
1. Open an interactive shell inside a running container (`sh` is available on almost all images including Alpine, whereas `bash` is common on Debian/Ubuntu images):
   ```bash
   docker exec -it web-server sh
   ```
   > Allocates a pseudo-TTY and keeps `stdin` open (`-it`), giving you an interactive prompt inside `web-server`.

2. Inspect files, environment variables, or running tools inside the container:
   ```bash
   pwd && ls -la && env | sort
   ```
   > Shows your current working directory, directory contents, and exported environment variables inside the container.

3. Exit the shell session cleanly:
   ```bash
   exit
   ```
   > Closes only your `exec` shell session; the container's main process continues running uninterrupted.

#### Variations
- Use `bash` when the image includes it: `docker exec -it api-service bash`
- Run a single non-interactive command inside a running container without opening a shell: `docker exec web-server nginx -t`
- Start inside a specific subdirectory inside the container: `docker exec -it -w /app web-server sh`

## How it works
`docker exec` attaches a new process into the existing namespaces (PID, mount, network, IPC) of a *running* container via the Docker daemon. Passing `-i` (`--interactive`) keeps `stdin` open and `-t` (`--tty`) allocates a virtual terminal so interactive prompts, tab completion, and line editing behave naturally.

## Common mistakes
- Getting `OCI runtime exec failed: ... executable file not found in $PATH: unknown` when running `docker exec -it <container> bash` on an Alpine or slim image; fall back to `sh` (`docker exec -it <container> sh`)—and if even `sh` is missing (distroless/scratch images), see how to debug from a sidecar container instead.
- Running `docker exec -it` without `-t` on interactive commands or without `-i` when piping input; keep `-it` together for interactive terminal shells.
- Trying to `docker exec` into a *stopped* container; `docker exec` only works on running containers—use `docker logs` for stopped containers or `docker run --rm -it --entrypoint sh <image>` to inspect an image that will not start.

## See also
- [docker-exec](/command/docker-exec)
- [My container runs as a non-root user—how do I exec in as root to debug or install a tool?](/how/how-run-command-as-root-inside-container)
- [A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?](/how/how-override-container-entrypoint-for-debugging)
- [How do I check a container's logs and watch new output in real time?](/how/how-view-and-follow-container-logs)

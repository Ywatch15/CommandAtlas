---
slug: how-run-container-in-background
question: How do I start a Docker container in the background with a custom name and port mapping?
alsoAsked:
  - run docker container detached with name and port
  - docker run -d --name -p explained
  - start container in background linux macos windows
  - map host port 8080 to container port 80 docker
  - run nginx or redis container detached
  - why did docker run exit immediately in background
  - bind container port only to localhost 127.0.0.1
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-run ]
relatedTasks: [ how-list-running-and-stopped-containers, how-stop-and-remove-container, how-view-and-follow-container-logs ]
status: draft
---

## Short answer
Run `docker run -d --name <name> -p <host-port>:<container-port> <image>` to start a container detached in the background with a readable name and published port.

```bash
docker run -d --name web-server -p 8080:80 nginx:alpine
```

## Platforms

### Any shell

#### Steps
1. Start the container detached (`-d`) with a custom name (`--name`) and port mapping (`-p hostPort:containerPort`):
   ```bash
   docker run -d --name web-server -p 8080:80 nginx:alpine
   ```
   > Pulls the image if needed, creates the container, and prints its 64-character container ID while returning immediately to your shell prompt.

2. Verify the container is running and check its port mapping:
   ```bash
   docker ps --filter "name=web-server"
   ```
   > Displays `web-server` with status `Up ...` and `0.0.0.0:8080->80/tcp` (or `[::]:8080->80/tcp`) under `PORTS`.

3. Test the published port from your host machine:
   ```bash
   curl -I http://localhost:8080
   ```
   > Returns an HTTP response (`HTTP/1.1 200 OK`) from the container's web server.

#### Variations
- Bind the port strictly to `127.0.0.1` so it is not exposed on other network interfaces: `docker run -d --name local-db -p 127.0.0.1:5432:5432 postgres:16-alpine`
- Let Docker assign a random free high host port automatically: `docker run -d --name web-preview -p 80 nginx:alpine`
- In Windows PowerShell, use backticks (`` ` ``) instead of backslashes (`\`) if breaking a long `docker run` command across multiple lines.

## How it works
`docker run` creates a new writable container layer from an image and starts its main process (`ENTRYPOINT`/`CMD`). Passing `-d` detaches the Docker CLI from the container's standard I/O streams after startup, `-p` configures NAT port-forwarding rules so traffic hitting `<host-port>` reaches `<container-port>` inside the container network namespace, and `--name` assigns a human-friendly identifier instead of a random name.

## Common mistakes
- Putting `docker run` options (`--name`, `-p`, `-d`) *after* the image name (`docker run nginx:alpine --name web-server -p 8080:80`); Docker treats everything after the image name as arguments to the container's startup command, so options must always precede the image name.
- Running a short-lived or non-daemon command with `-d` (such as `alpine sleep 5` or a script that exits immediately); `-d` detaches from output, it does not keep a finished process alive—if the main container process exits, the container enters `Exited` state.
- Binding `-p 8080:80` on a shared or public server without realizing `0.0.0.0` exposes port `8080` externally (bypassing UFW on many Linux setups unless bound to `127.0.0.1:8080:80` or filtered by firewall rules).

## See also
- [docker-run](/command/docker-run)
- [How do I see all currently running containers as well as stopped ones?](/how/how-list-running-and-stopped-containers)
- [How do I gracefully stop a running container and delete it afterward?](/how/how-stop-and-remove-container)
- [How do I check a container's logs and watch new output in real time?](/how/how-view-and-follow-container-logs)

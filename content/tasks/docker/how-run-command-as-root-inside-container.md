---
slug: how-run-command-as-root-inside-container
question: My container runs as a non-root user—how do I exec in as root to debug or install a tool?
alsoAsked:
  - docker exec as root user -u 0
  - permission denied inside docker container how to become root
  - run command as root inside running container docker
  - docker exec -u root sh or bash
  - check current user inside docker container id
  - install package inside running container as root
  - switch back to non-root user in docker exec
category: docker
difficulty: intermediate
platforms: [ any ]
commands: [ docker-exec ]
relatedTasks: [ how-open-shell-inside-running-container, how-override-container-entrypoint-for-debugging, how-run-container-in-background ]
status: draft
---

## Short answer
Pass `-u 0` (or `-u root`) to `docker exec` (`docker exec -it -u 0 <container> sh`) to open an interactive shell or run a diagnostic command as `root` inside a running container.

```bash
docker exec -it -u 0 api-service sh
```

## Platforms

### Any shell

#### Steps
1. Open a shell inside the running container as `root` (`UID 0`):
   ```bash
   docker exec -it -u 0 api-service sh
   ```
   > Starts an interactive `sh` session with root privileges inside `api-service` (`id` inside the prompt will report `uid=0(root)`).

2. Run a single root-level inspection or diagnostic command without opening a shell:
   ```bash
   docker exec -u 0 api-service id && docker exec -u 0 api-service ls -la /root
   ```
   > Executes the commands as `root` and exits immediately.

3. Exit the root shell when done:
   ```bash
   exit
   ```
   > Closes the `exec` session while keeping the container and its normal non-root application process running.

#### Variations
- Run a command as a specific numeric UID and GID instead (useful for matching host or volume ownership): `docker exec -u 1000:1000 api-service id`
- Use `bash` instead of `sh` when available in the image: `docker exec -it -u 0 api-service bash`

## How it works
By default, `docker exec` runs processes using the user (`USER` / `UID:GID`) configured on the container (unless overridden). Passing `-u 0` (or `-u root`) sets the new `exec` process's user ID to `0` (`root`) inside the container's namespaces—assuming the container is not running in a restricted user-namespace mapping or read-only rootfs where writes fail.

## Common mistakes
- Installing packages or editing files as `root` inside a running container (`apt-get install` or `apk add`) and expecting them to survive container recreation or appear in your image; changes inside a container are temporary—add packages to your `Dockerfile` instead.
- Running the *main application* itself as `root` in production because it is convenient; running container workloads as a non-root user (`USER`) limits the blast radius if an application process is compromised.
- Trying `docker exec -u 0` on a *stopped* container; `docker exec` only attaches to running containers.

## See also
- [docker-exec](/command/docker-exec)
- [How do I open an interactive bash or sh shell inside a running container?](/how/how-open-shell-inside-running-container)
- [A container crashes immediately on startup—how do I override its entrypoint to open a shell and debug it?](/how/how-override-container-entrypoint-for-debugging)

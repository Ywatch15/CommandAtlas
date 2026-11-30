---
slug: how-debug-distroless-or-minimal-container
question: My container has no bash, sh, or curl installed—how do I debug its network or filesystem from another container?
alsoAsked:
  - debug distroless docker container with no shell
  - attach ephemeral debug container to running container network
  - docker run --net=container debug with curl or busybox
  - inspect filesystem of scratch or distroless container
  - share pid and network namespace with debug container
  - docker exec failed no sh or bash in container
  - troubleshoot minimal docker container without modifying image
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-run, docker-ps, docker-logs]
relatedTasks:
  [
    how-run-command-as-root-inside-container,
    how-override-container-entrypoint-for-debugging,
    how-check-container-processes-from-host,
    how-debug-container-dns-and-networking,
  ]
status: draft
---

## Short answer
Launch an ephemeral toolbox container (`nicolaka/netshoot` or `alpine`) attached directly to the target container's network namespace with `docker run --rm -it --network container:<target> nicolaka/netshoot` so you can run `curl`, `ss`, `dig`, or `tcpdump` against it without modifying the minimal image.

```bash
docker run --rm -it --network container:my-app nicolaka/netshoot
```

## Steps
1. Verify the target container is running and note its name or ID:
   ```bash
   docker ps --format "table {{.ID}}\t{{.Names}}\t{{.Status}}"
   ```
   > Confirms `my-app` is running and shows its exposed/internal ports.

2. Attach a temporary network debugging container directly into `my-app`'s network stack:
   ```bash
   docker run --rm -it --network container:my-app nicolaka/netshoot
   ```
   > Opens a shell sharing `my-app`'s exact IP address, `localhost` loopback, DNS config, and network interfaces—so `curl http://127.0.0.1:8080/health` and `ss -tulpn` inspect `my-app` directly.

3. To inspect or copy files from a distroless container's filesystem without a shell inside it, use `docker cp` or `docker diff` from the host:
   ```bash
   docker diff my-app && docker cp my-app:/etc/ssl/certs/ca-certificates.crt ./check-ca.crt
   ```
   > Audits changed files and extracts files straight from `my-app` without needing `sh` inside the container.

## How it works
Linux namespaces isolate network interfaces, processes, and mounts per container—and Docker allows a second container to join an existing container's namespaces via `--network container:<name>` and `--pid container:<name>`. Your distroless image stays tiny and hardened in production while your ephemeral sidecar brings full diagnostics (`curl`, `dig`, `tcpdump`, `strace`) only when needed.

## Variations
- Share *both* network and PID namespaces (lets you inspect processes via `ps` or `strace` on Linux hosts): `docker run --rm -it --network container:my-app --pid container:my-app --cap-add SYS_PTRACE nicolaka/netshoot`
- Use Docker Desktop / Docker CLI's built-in `docker debug` (if available in your Docker version) to attach an isolated Nix-powered toolbox shell to running or stopped containers: `docker debug my-app`
- Check stdout/stderr and container processes from the host first without launching any sidecar: `docker logs --tail 100 my-app && docker top my-app`

## Common mistakes
- Running `docker run --rm -it alpine` *without* `--network container:my-app` and testing `localhost:8080`, which tests the `alpine` container's own empty loopback instead of `my-app`.
- Expecting `--network container:my-app` to also share `my-app`'s filesystem mounts; `--network` shares networking only—use `docker cp` or `--volumes-from my-app` to inspect shared volumes.
- Installing `curl` or `bash` permanently into your production `Dockerfile` "just in case", increasing attack surface and CVE count instead of using an ephemeral debug sidecar.

## See also
- [docker-run](/command/docker-run)
- [docker-ps](/command/docker-ps)
- [docker-logs](/command/docker-logs)
- [My container runs as a non-root user—how do I exec in as root to debug or install a tool?](/how/how-run-command-as-root-inside-container)
- [How do I see the processes running inside a container directly from the host without execing in?](/how/how-check-container-processes-from-host)

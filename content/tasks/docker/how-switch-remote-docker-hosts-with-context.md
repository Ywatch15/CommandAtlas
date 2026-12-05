---
slug: how-switch-remote-docker-hosts-with-context
question: How do I manage a remote server's Docker daemon over SSH from my local terminal using contexts?
alsoAsked:
  - manage remote docker host over ssh docker context
  - docker context create ssh example
  - switch between local and production docker with context
  - run docker ps and compose against remote server safely
  - check which docker context is currently active
  - docker context vs DOCKER_HOST env variable
  - connect local docker cli to remote VPS over ssh
category: docker
difficulty: advanced
platforms: [ any ]
commands: [ docker-ps, docker-inspect ]
relatedTasks: [ how-view-running-containers, how-watch-real-time-docker-daemon-events ]
status: draft
---

## Short answer
Create an SSH-backed context once with `docker context create prod --docker "host=ssh://user@host"`, switch to it with `docker context use prod` (or pass `--context prod` for one command), and switch back with `docker context use default`.

```bash
docker context create prod --docker "host=ssh://deploy@203.0.113.10" && docker --context prod ps
```

## Platforms

### Any shell

#### Steps
1. Verify key-based SSH access to the remote server works first (contexts rely on non-interactive SSH):
   ```bash
   ssh deploy@203.0.113.10 "docker version --format '{{.Server.Version}}'"
   ```
   > Confirms SSH authentication succeeds and the remote `deploy` user can talk to the remote Docker socket.

2. Create a named Docker context pointing to the remote host over SSH:
   ```bash
   docker context create prod --docker "host=ssh://deploy@203.0.113.10"
   ```
   > Registers `prod` locally in `~/.docker/contexts/` without modifying anything on the remote server.

3. Run a single command safely against `prod` without switching your global default context, or switch interactively:
   ```bash
   docker --context prod ps && docker context ls
   ```
   > Lists containers running on `prod` and shows all local contexts with `*` beside your currently active context.

#### Variations
- Specify a custom SSH port in the context URL: `docker context create staging --docker "host=ssh://deploy@203.0.113.10:2222"`
- Switch all commands in your terminal session to `prod`, then switch back to local `default`: `docker context use prod` and later `docker context use default`
- Target a remote context temporarily for a single `docker compose` command: `docker --context prod compose ps`
- Remove a saved context you no longer need: `docker context rm prod`

## How it works
A Docker context stores connection endpoints (local Unix socket, Docker Desktop socket, or `ssh://` URL) in `~/.docker/contexts/`. For `ssh://` contexts, your local `docker` CLI spawns `ssh` in the background to tunnel Docker API requests over an encrypted SSH channel—avoiding the security risk of exposing an unencrypted TCP Docker port (`2375`).

## Common mistakes
- Switching globally with `docker context use prod` and forgetting you are still pointed at production when running `docker system prune` or `docker compose down`—**warning:** destructive commands run directly on the active context! Prefer per-command `docker --context prod ...` for production servers and check `docker context show` before destructive actions.
- Having `DOCKER_HOST` exported in your shell environment, which silently overrides `docker context use`; run `unset DOCKER_HOST` if contexts appear to be ignored.
- Using password-only SSH auth without an `ssh-agent` key; repeated CLI calls will prompt for your SSH password on every command until you configure SSH keys.

## See also
- [docker-ps](/command/docker-ps)
- [docker-inspect](/command/docker-inspect)
- [How do I view running containers and check their status?](/how/how-view-running-containers)
- [How do I stream live container lifecycle events (start, die, oom, health_status) for troubleshooting?](/how/how-watch-real-time-docker-daemon-events)

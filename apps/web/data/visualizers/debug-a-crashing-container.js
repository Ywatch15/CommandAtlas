export const debugACrashingContainer = {
  engine: 'decision-tree',
  slug: 'debug-a-crashing-container',
  title: 'Debug a Crashing Container',
  subtitle: 'Decode Docker exit codes to separate app errors, OOM kills, and broken entrypoints.',
  category: 'docker',
  nodes: [
    {
      id: 'docker-ps-all',
      level: 0,
      label: 'Read Stopped Status & Exit Code',
      sublabel: 'docker ps -a',
      risk: 'safe',
      command: 'docker ps -a --filter "name=myapp"',
      output:
        'CONTAINER ID   IMAGE       COMMAND                  CREATED         STATUS                        PORTS     NAMES\n9f1c2b3a4d5e   myapp:1.0   "docker-entrypoint.s…"   2 minutes ago   Exited (137) 14 seconds ago             myapp',
      explanation:
        'Plain docker ps hides stopped containers. The numeric exit code in STATUS immediately tells you which failure class occurred.',
      whatToLookFor:
        'Exit 1/2 = app or config exception; Exit 126/127 = non-executable or missing entrypoint binary; Exit 137 = SIGKILL (almost always OOM); Exit 139 = segfault.',
    },
    {
      id: 'docker-logs-tail',
      level: 1,
      parentId: 'docker-ps-all',
      branchCondition: 'Exit Code 1 or 2',
      label: 'Pull Crash Logs',
      sublabel: 'docker logs --tail 100',
      risk: 'safe',
      command: 'docker logs --tail 100 --timestamps myapp',
      output:
        "2026-12-06T16:21:59.410Z Starting API server on 0.0.0.0:8080\n2026-12-06T16:22:01.004Z Error: EACCES: permission denied, open '/data/state.json'\n2026-12-06T16:22:01.005Z     at Object.openSync (node:fs:581:18)",
      explanation:
        'Container stdout/stderr remains readable even after exit as long as the container has not been removed.',
      whatToLookFor:
        'Watch for EACCES (non-root container UID cannot write to a root-owned host bind mount), ECONNREFUSED (wrong Compose service hostname), or missing env vars.',
    },
    {
      id: 'docker-inspect-oom',
      level: 1,
      parentId: 'docker-ps-all',
      branchCondition: 'Exit Code 137 / Empty Logs',
      label: 'Check OOMKilled & Mounts',
      sublabel: 'docker inspect --format',
      risk: 'safe',
      command:
        "docker inspect --format 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} err={{.State.Error}}' myapp",
      output:
        'status=exited exit=137 oom=true err=\n(Run `docker inspect --format "{{json .Mounts}}" myapp` to verify host bind paths)',
      explanation:
        'Reads structured kernel state metadata from the Docker daemon to catch silent kills and volume mount errors that never reach app logs.',
      whatToLookFor:
        'oom=true confirms the container exceeded its --memory limit (raise mem_limit or fix leak); non-empty err= points to an OCI runtime or bind-mount failure.',
    },
    {
      id: 'docker-exec-shell',
      level: 2,
      parentId: 'docker-logs-tail',
      branchCondition: 'Container Still Running',
      label: 'Inspect Live Container Shell',
      sublabel: 'docker exec -it myapp sh',
      risk: 'caution',
      command: 'docker exec -it myapp sh',
      output:
        '/app $ id\nuid=1000(node) gid=1000(node) groups=1000(node)\n/app $ ls -ld /data\ndrwxr-xr-x 2 root root 4096 Dec  6 16:00 /data\n/app $ env | grep -i db',
      explanation:
        'Opens a shell inside the running container (sh works on Alpine/Debian images without bash) to inspect permissions, env vars, and network DNS.',
      whatToLookFor:
        'Compare `id` (uid=1000) against `ls -ld /data` (owned by root:root)—that mismatch explains EACCES on bind mounts immediately.',
    },
    {
      id: 'docker-override-entrypoint',
      level: 2,
      parentId: 'docker-inspect-oom',
      branchCondition: 'Crashes Instantly on Start',
      label: 'Boot Debug Shell From Image',
      sublabel: 'docker run --entrypoint sh',
      risk: 'caution',
      command: 'docker run --rm -it --entrypoint sh myapp:1.0',
      output:
        '/app $ ls -la /app/dist\n-rw-r--r-- 1 node node 4812 Dec  6 15:58 server.js\n/app $ file /app/docker-entrypoint.sh\n/app/docker-entrypoint.sh: Bourne-Again shell script, ASCII text, with CRLF line terminators',
      explanation:
        'When a container exits too fast for docker exec, boot a disposable container from the same image overriding its entrypoint to inspect files directly.',
      whatToLookFor:
        'Check missing build artifacts, missing execute bit (+x) on entrypoint scripts, or Windows CRLF line endings causing "no such file or directory".',
    },
  ],
};

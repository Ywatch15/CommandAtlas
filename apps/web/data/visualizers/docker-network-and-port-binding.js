export const dockerNetworkAndPortBinding = {
  engine: 'topology',
  slug: 'docker-network-and-port-binding',
  title: 'Docker Networking & Port Binding',
  subtitle:
    'See how localhost binding, 0.0.0.0 publishing, and user-defined bridge DNS isolate containers.',
  category: 'docker',
  zones: [
    { id: 'host', title: 'Host Machine (Your OS)' },
    { id: 'bridge', title: 'Docker User-Defined Bridge (app-net)' },
    { id: 'containers', title: 'Isolated Containers' },
  ],
  nodes: [
    {
      id: 'host-loopback',
      zoneId: 'host',
      label: 'Host Localhost Binding',
      port: '127.0.0.1:8080 -> 8080',
      risk: 'safe',
      command:
        'docker run -d --name api --network app-net -p 127.0.0.1:8080:8080 myapp:1.0 && ss -tlnp | grep 8080',
      output:
        'a4b8c9d0e1f234567890abcdef1234567890abcdef1234567890abcdef123456\nLISTEN 0  4096  127.0.0.1:8080  0.0.0.0:*  users:(("docker-proxy",pid=4210,fd=4))',
      explanation:
        'Prefixing `127.0.0.1` binds the published port strictly to host loopback so only your local machine (or a local reverse proxy like Nginx) can reach it.',
      whatToLookFor:
        'Confirm `ss -tlnp` shows `127.0.0.1:8080` rather than `0.0.0.0:8080` or `*:8080`—this also prevents Docker iptables rules from bypassing host UFW firewalls on Linux.',
    },
    {
      id: 'host-wildcard',
      zoneId: 'host',
      label: 'Host All-Interfaces Binding',
      port: '0.0.0.0:8080 (LAN Exposed)',
      risk: 'caution',
      command: 'docker ps --format "table {{.Names}}\\t{{.Status}}\\t{{.Ports}}"',
      output:
        'NAMES   STATUS          PORTS\napi     Up 2 minutes    127.0.0.1:8080->8080/tcp\ndb      Up 2 minutes    5432/tcp',
      explanation:
        'Omitting `127.0.0.1` (`-p 8080:8080`) publishes on `0.0.0.0` across all host interfaces. Notice `db` shows plain `5432/tcp` with no `->` arrow, meaning it is strictly internal.',
      whatToLookFor:
        'Scan the `PORTS` column for `0.0.0.0:5432->5432/tcp` or `[::]:6379->6379/tcp`—any database or cache showing `0.0.0.0:` is exposed outside localhost.',
      warning:
        'On Linux, Docker inserts iptables DNAT rules ahead of UFW for `-p 8080:8080`. Always bind `127.0.0.1:8080:8080` unless you intentionally want LAN/internet exposure.',
    },
    {
      id: 'bridge-dns',
      zoneId: 'bridge',
      label: 'Embedded Docker DNS',
      port: '127.0.0.11:53',
      risk: 'safe',
      command:
        'docker network create app-net && docker network inspect app-net --format "{{range .Containers}}{{.Name}}={{.IPv4Address}} {{end}}"',
      output:
        '7e9a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a\napi=172.20.0.2/16 db=172.20.0.3/16',
      explanation:
        'User-defined bridge networks run an embedded DNS server (`127.0.0.11`) so containers resolve each other automatically by name (`db`, `redis`) without hardcoded IPs.',
      whatToLookFor:
        'If container name resolution fails with `ENOTFOUND db`, verify both containers appear inside the same user-defined network (the default `bridge` network does NOT provide automatic name DNS).',
    },
    {
      id: 'api-container',
      zoneId: 'containers',
      label: 'API Container (api)',
      port: '0.0.0.0:8080 (internal)',
      risk: 'safe',
      command: 'docker exec api nc -vz -w 2 db 5432 && docker exec api cat /etc/resolv.conf',
      output: 'db (172.20.0.3:5432) open\nnameserver 127.0.0.11\noptions ndots:0',
      explanation:
        'Inside the container, your application server must bind `0.0.0.0:8080` (not `127.0.0.1`) so host-forwarded traffic crossing the bridge can reach it.',
      whatToLookFor:
        'If `curl http://127.0.0.1:8080` from the host returns `Empty reply from server` or `Connection reset by peer`, your app inside the container is likely bound to `127.0.0.1` instead of `0.0.0.0`.',
    },
    {
      id: 'db-container',
      zoneId: 'containers',
      label: 'Postgres Container (db)',
      port: '5432/tcp (Internal Only)',
      risk: 'safe',
      command: 'docker run -d --name db --network app-net -e POSTGRES_PASSWORD=dev postgres:16',
      output: '8c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d',
      explanation:
        'Omitting `-p` keeps Postgres completely isolated from the host LAN while remaining directly reachable by `api` on `db:5432` over `app-net`.',
      whatToLookFor:
        'Use `docker exec -it db psql -U postgres` for admin queries instead of opening a host port on a production database container.',
    },
  ],
  flows: [
    {
      id: 'flow-host-api',
      from: 'Host 127.0.0.1:8080',
      to: 'api:8080',
      protocol: 'DNAT Port Map',
      label: 'Host Browser -> API Container',
      risk: 'safe',
      command: 'curl -i -sS http://127.0.0.1:8080/health',
      output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status":"ok","db":"connected"}',
      explanation:
        'Traffic hits host loopback port 8080 and forwards cleanly into the `api` container namespace on port 8080.',
      whatToLookFor:
        'A `200 OK` response proves both the host port mapping (`-p`) and the in-container `0.0.0.0:8080` bind are working together.',
    },
    {
      id: 'flow-api-db',
      from: 'api (172.20.0.2)',
      to: 'db:5432 (172.20.0.3)',
      protocol: 'Private Bridge DNS',
      label: 'Container-to-Container Service Call',
      risk: 'safe',
      command: 'docker exec api getent hosts db',
      output: '172.20.0.3      db',
      explanation:
        'Containers on the same user-defined bridge resolve each other by container/service name over private RFC1918 bridge IPs.',
      whatToLookFor:
        'Always configure your app with `DATABASE_URL=postgres://...@db:5432/mydb`—never `localhost:5432`, which points back to the `api` container itself.',
    },
  ],
};

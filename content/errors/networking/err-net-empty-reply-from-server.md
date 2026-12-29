---
slug: err-net-empty-reply-from-server
title: "curl: (52) Empty reply from server"
tool: curl
category: networking
platforms: [any]
difficulty: intermediate
signatures:
- "curl: (52) Empty reply from server"
alsoSeenAs:
- curl 52 empty reply from server
- http request gets empty reply from server
- sent http request to https port empty reply
- backend server closed connection without sending headers
commands: [curl, nc, tcpdump, ss]
relatedTasks: [how-test-if-specific-tcp-port-is-open, how-test-network-and-port-connectivity, how-capture-live-network-packets-on-port]
relatedErrors: [err-net-reset-by-peer, err-net-connection-refused, err-net-connection-timed-out]
status: draft
---

## What it means
The TCP connection succeeded and `curl` sent your HTTP request, but the server closed the connection without sending back even a single byte of an HTTP response.

## Likely causes
1. You sent plain `http://` to an HTTPS-only port (for example, `curl http://example.com:443` or a service expecting TLS), so the server dropped the non-TLS handshake.
2. You sent an HTTP request to a non-HTTP TCP service (such as Redis, PostgreSQL, or a custom binary socket).
3. The backend app process crashed, panicked, or closed the socket mid-request before writing response headers.
4. A Docker container publishes a port whose internal server is listening on `127.0.0.1` inside the container instead of `0.0.0.0`, causing Docker's proxy to accept the TCP handshake and immediately close it with zero bytes.

## How to fix it

### 1. Inspect the exact request and close sequence with curl -v
```bash
curl -v http://localhost:8080/
```
> Confirms whether `curl` connected, sent `GET / HTTP/1.1`, and immediately received `Empty reply from server` without any TLS or HTTP status line.

### 2. Retry with https:// if the port may expect TLS
```bash
curl -v https://localhost:8080/
```
> If the server responds with a TLS handshake or valid HTTP status, the port requires HTTPS rather than plain HTTP.

### 3. Check container or service logs for crashes or loopback binding
```bash
sudo ss -tulpn 'sport = :8080'
```
> Confirms which process owns port `8080`. If the service runs inside Docker, verify the app inside the container binds to `0.0.0.0:8080` (not `127.0.0.1:8080`) and check container logs for uncaught exceptions on incoming requests.

### 4. Capture packets on the interface if the cause is still unclear
```bash
sudo tcpdump -i any -nn port 8080 -c 20
```
> Shows whether the remote side sends an immediate `FIN` or `RST` right after your request payload arrives.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `curl -v` behaves identically across all platforms. Use `curl.exe -v` in Windows PowerShell so PowerShell does not invoke its `Invoke-WebRequest` alias.

## Prevent it
- Always match URL scheme (`http://` vs `https://`) to the server's configured port, and configure containerized web servers to listen on `0.0.0.0`.

## See also
- [curl](/command/curl)
- [nc](/command/nc)
- [tcpdump](/command/tcpdump)
- [ss](/command/ss)

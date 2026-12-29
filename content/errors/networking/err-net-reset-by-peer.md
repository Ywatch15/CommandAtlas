---
slug: err-net-reset-by-peer
title: "curl: (56) Recv failure: Connection reset by peer"
tool: curl
category: networking
platforms: [any]
difficulty: intermediate
signatures:
- "curl: (56) Recv failure: Connection reset by peer"
- "read: Connection reset by peer"
- "Connection reset by peer"
alsoSeenAs:
- curl 56 recv failure connection reset by peer
- tcp connection reset by peer docker port
- proxy or firewall resets https connection
- api drops request with connection reset by peer
commands: [curl, nc, tcpdump, iptables]
relatedTasks: [how-test-if-specific-tcp-port-is-open, how-test-network-and-port-connectivity, how-capture-live-network-packets-on-port]
relatedErrors: [err-net-empty-reply-from-server, err-net-connection-refused, err-net-connection-timed-out]
status: draft
---

## What it means
An established TCP connection was abruptly terminated with a TCP `RST` packet by the remote server or an intermediate firewall, proxy, or load balancer before the full response finished arriving.

## Likely causes
1. The remote application crashed, ran out of memory, or exceeded a worker timeout while handling your request.
2. A firewall, NAT gateway, reverse proxy, or DPI/IPS middlebox forcibly reset the connection (common with rate limiting, geo-blocking, or mismatched TLS SNI).
3. Inside Docker, the host port is mapped to a container whose process listens only on `127.0.0.1` instead of `0.0.0.0`, or the container exited right after accepting the socket.
4. A keep-alive connection was closed by the server at the exact moment the client reused it.

## How to fix it

### 1. Inspect the exact phase where the reset occurs with curl -v
```bash
curl -v https://example.com/api/health
```
> Shows whether the reset happens during the TLS handshake (middlebox, TLS version mismatch, or SNI block), immediately after sending the request (server crash or loopback bind), or mid-response body (worker timeout or OOM kill).

### 2. Test raw TCP connectivity to isolate app vs network
```bash
nc -zv example.com 443
```
> Confirms basic TCP handshakes succeed. If raw TCP works cleanly while HTTP/TLS resets, check server logs or TLS settings.

### 3. Capture packets on the affected port to see which side sent RST
```bash
sudo tcpdump -i any -nn 'port 8080 and tcp[tcpflags] & tcp-rst != 0' -c 10
```
> Prints packets containing the `RST` flag so you can verify the source IP sending the reset (the backend server itself vs an intermediate firewall/gateway).

### 4. Check iptables rules or server logs if you control the target
```bash
sudo iptables -L -n -v | grep -i reject
```
> Reveals any `REJECT --reject-with tcp-reset` rules terminating traffic immediately. Check application and proxy logs (Nginx/Envoy/container logs) at the same timestamp for crashes or worker limits.

## Platform notes
- **PowerShell:** Run `curl.exe -v` instead of `curl -v` so PowerShell calls the real `curl` binary rather than its `Invoke-WebRequest` alias.
- **macOS:** `tcpdump -i en0 -nn` can be used if `-i any` behaves differently across macOS virtual interfaces.

## Prevent it
- Bind containerized web servers to `0.0.0.0` rather than `127.0.0.1`.
- Configure graceful shutdown and sensible HTTP client retry logic with exponential backoff for idempotent requests that hit transient resets.

## See also
- [curl](/command/curl)
- [nc](/command/nc)
- [tcpdump](/command/tcpdump)
- [iptables](/command/iptables)

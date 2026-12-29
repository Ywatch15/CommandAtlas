---
slug: err-net-ssl-certificate-problem
title: "curl: (60) SSL certificate problem: unable to get local issuer certificate"
tool: curl
category: networking
platforms: [any]
difficulty: intermediate
signatures:
- "curl: (60) SSL certificate problem: unable to get local issuer certificate"
- "curl: (60) SSL certificate problem: self-signed certificate"
- "curl: (60) SSL certificate problem: certificate has expired"
alsoSeenAs:
- curl 60 ssl certificate problem unable to get local issuer certificate
- self-signed certificate error in curl or wget
- corporate proxy ssl certificate problem
- missing intermediate certificate chain https error
commands: [curl, openssl, wget]
relatedTasks: [how-download-file-from-url, how-check-local-and-public-ip-address, how-check-ssl-certificate-expiry]
relatedErrors: [err-net-ssl-cert-name-mismatch, err-net-connection-refused]
status: draft
---

## What it means
`curl` connected over HTTPS, but could not validate the server's TLS certificate against your system's trusted Certificate Authority (CA) bundle. Either the server uses a self-signed/internal certificate, forgot to send an intermediate CA certificate, or a corporate TLS-inspecting proxy is re-signing traffic.

## Likely causes
1. The server is using a self-signed certificate or a private internal/corporate CA not installed in your local trust store.
2. The server's TLS configuration omits an intermediate CA certificate (browsers sometimes cache intermediates, while `curl` rejects incomplete chains).
3. A corporate VPN or web proxy is intercepting HTTPS and presenting its own root CA.
4. The certificate has expired, or your system clock is skewed.

## How to fix it

### 1. Inspect the full certificate chain and exact verify error
```bash
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null
```
> Read `issuer=`, `notAfter`, and `Verify return code:` at the bottom of the output to see whether the failure is an untrusted root, a missing intermediate, or an expired certificate.

### 2. Pass the trusted CA certificate file explicitly to curl
```bash
curl --cacert /path/to/ca-bundle.pem https://internal.example.com/
```
> Trusts that specific root/intermediate CA cleanly for the request without disabling TLS verification.

### 3. Verify your system clock and CA certificates package
```bash
date -u
```
> Compare against current UTC time. On minimal Linux/Docker containers (especially Alpine), install missing root CAs (`sudo apt-get update && sudo apt-get install -y ca-certificates`, or `apk add --no-cache ca-certificates`).

### 4. Fix incomplete certificate chains on servers you manage
```bash
# Serve the fullchain file (leaf + intermediates), not only the leaf cert.pem
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | grep -E 'Verify return code|depth='
```
> On Nginx/Apache/Caddy, configure the full-chain file (such as `fullchain.pem`) so `depth=0`, `depth=1`, and `Verify return code: 0 (ok)` all verify cleanly.

## Platform notes
- **Security note:** Avoid using `curl -k` (`--insecure`) in scripts or production—it disables certificate verification completely and exposes credentials to interception. Always fix the CA bundle (`--cacert` or OS trust store) instead.
- **PowerShell:** On Windows, install corporate root CAs into the Windows Trusted Root Certification Authorities store, or pass `--cacert C:\path\to\ca.pem` to `curl.exe`.

## Prevent it
- Always configure servers to send the complete certificate chain (`fullchain.pem`), automate certificate renewals (e.g., Let's Encrypt / ACME), and install internal root CAs into container images and CI runners.

## See also
- [curl](/command/curl)
- [openssl](/command/openssl)
- [wget](/command/wget)

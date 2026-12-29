---
slug: err-net-ssl-cert-name-mismatch
title: "curl: (60) SSL: no alternative certificate subject name matches target host name '<x>'"
tool: curl
category: networking
platforms: [any]
difficulty: intermediate
signatures:
- "curl: (60) SSL: no alternative certificate subject name matches target host name '<x>'"
- "SSL: certificate subject name '<x>' does not match target host name '<x>'"
alsoSeenAs:
- curl 60 ssl no alternative certificate subject name matches
- https certificate domain mismatch error
- wildcard ssl certificate does not match subdomain
- accessing https server by ip address fails ssl verification
commands: [curl, openssl, dig, nslookup]
relatedTasks: [how-lookup-dns-records, how-lookup-dns-records-for-domain, how-check-local-and-public-ip-address]
relatedErrors: [err-net-ssl-certificate-problem, err-net-dns-nxdomain]
status: draft
---

## What it means
The server's TLS certificate is signed by a trusted CA, but the hostname or IP address you connected to is **not** listed in the certificate's Subject Alternative Name (`SAN`) extension.

## Likely causes
1. You connected using an IP address (`https://203.0.113.10/`) or `www.example.com` when the certificate only covers `example.com`.
2. A wildcard certificate (`*.example.com`) was used on a multi-level subdomain (`api.staging.example.com`)—wildcards only match a single subdomain level.
3. DNS points the domain to the wrong server, load balancer, or default virtual host serving another site's certificate.
4. A reverse proxy (Nginx/Caddy/Traefik) is missing the `server_name` block or SNI routing rule for that hostname.

## How to fix it

### 1. Inspect the exact hostnames listed in the server's certificate SAN
```bash
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -ext subjectAltName
```
> Prints every `DNS:` and `IP Address:` entry covered by the certificate so you can compare it directly against the URL you requested.

### 2. Verify DNS points to the intended server IP
```bash
dig +short example.com
```
> Confirms the hostname resolves to the right load balancer or host (use `nslookup example.com` if `dig` is not installed).

### 3. Request the exact matching hostname (or use curl --resolve for testing)
```bash
curl --resolve api.example.com:443:203.0.113.10 https://api.example.com/health
```
> Connects directly to IP `203.0.113.10` while sending the proper hostname `api.example.com` for both SNI and HTTP `Host` verification—no `-k` required.

### 4. Reissue or expand the certificate to cover the missing hostname
```bash
curl -vI https://api.example.com/ 2>&1 | grep -iE 'subject:|subjectAltName|SSL certificate'
```
> After adding the missing domain to your TLS certificate (`certbot`, ACME, or internal CA) and reloading your reverse proxy, confirms the SAN list matches cleanly.

## Platform notes
- **PowerShell:** Run `curl.exe --resolve ...` and pipe `"" | openssl s_client ...` in place of `</dev/null`.
- **Security note:** Avoid using `curl -k` (`--insecure`) as a permanent workaround; fix the hostname or certificate SAN instead.

## Prevent it
- Include both apex (`example.com`) and `www` (or required subdomains) on issued certificates, and remember that `*.example.com` does not cover `a.b.example.com` or the bare apex domain.

## See also
- [curl](/command/curl)
- [openssl](/command/openssl)
- [dig](/command/dig)
- [nslookup](/command/nslookup)

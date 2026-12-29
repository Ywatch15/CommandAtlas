---
slug: err-net-wget-404-not-found
title: "ERROR 404: Not Found."
tool: wget
category: networking
platforms: [any]
difficulty: beginner
signatures:
- "ERROR 404: Not Found."
- "HTTP request sent, awaiting response... 404 Not Found"
alsoSeenAs:
- wget error 404 not found
- wget download link returns 404 not found
- curl or wget release url 404 not found
- broken url or moved file in wget script
commands: [wget, curl, dig]
relatedTasks: [how-download-file-from-url, how-check-local-and-public-ip-address, how-check-ssl-certificate-expiry]
relatedErrors: [err-net-could-not-resolve-host, err-net-connection-refused, err-net-ssl-certificate-problem]
status: draft
---

## What it means
`wget` resolved the domain, connected to the server, and received a valid HTTP response—but the server returned status `404 Not Found`, meaning no file or route exists at that exact URL path.

## Likely causes
1. There is a typo, extra trailing character, or wrong letter case in the URL path (web servers on Linux are usually case-sensitive).
2. A release artifact, package version, or filename was moved, renamed, or deleted on the remote server.
3. The URL contains `&`, `?`, or spaces and was left unquoted in the shell, causing Bash or PowerShell to truncate the URL at `&`.
4. The resource is private or requires an authentication header/token, and the host (such as GitHub releases or S3) returns `404` instead of `403` to hide private paths.

## How to fix it

### 1. Always wrap the URL in single quotes when downloading
```bash
wget 'https://example.com/releases/app-1.2.3.tar.gz?token=abc&v=2'
```
> Prevents the shell from splitting the URL at `&` or expanding special characters like `?` and `*`.

### 2. Inspect HTTP response headers and redirects without downloading the body
```bash
curl -ILs 'https://example.com/releases/app-1.2.3.tar.gz' | head -n 25
```
> Follows redirects (`-L`), prints only headers (`-I`), and shows whether a redirect hopped to a missing path or whether a server header reveals a renamed asset.

### 3. Verify the target domain resolves to the expected server
```bash
dig +short example.com
```
> Confirms DNS is not pointing to an outdated host or staging server that lacks the file.

### 4. Check authentication headers for private files
```bash
wget --header="Authorization: Bearer $TOKEN" 'https://example.com/private/file.tar.gz'
```
> Supplies the required bearer token if the server masks unauthorized private URLs as `404 Not Found`.

## Platform notes
- **PowerShell:** `wget` is an alias for `Invoke-WebRequest` in Windows PowerShell 5.1; use `wget.exe` (if installed) or `curl.exe -fLO 'https://...'` for consistent behavior.
- **cmd:** Wrap URLs in double quotes (`"..."`) because `cmd.exe` does not treat single quotes as string delimiters.

## Prevent it
- Quote every URL passed to `wget` or `curl` in scripts and Dockerfiles.
- Pin immutable release URLs or checksum-verified mirrors in CI/CD so upstream renames do not silently break builds.

## See also
- [wget](/command/wget)
- [curl](/command/curl)
- [dig](/command/dig)

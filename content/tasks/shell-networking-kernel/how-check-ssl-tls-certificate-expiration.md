---
slug: how-check-ssl-tls-certificate-expiration
question: How do I inspect a website's SSL/TLS certificate, subject names, and expiration date from the terminal?
alsoAsked:
- check ssl certificate expiration date openssl
- view website tls certificate subject and expiry
- openssl s_client check cert expiration
- inspect https certificate from command line
- when does ssl cert expire for domain
category: shell-networking-kernel
difficulty: intermediate
platforms: [any]
commands: [openssl]
relatedTasks: [how-inspect-http-response-headers-and-redirects]
status: draft
---

## Short answer
Connect with `openssl s_client -servername <host> -connect <host>:443` and pipe the peer certificate into `openssl x509 -noout -subject -dates` to view subject names and validity dates.
- **Any shell:** `openssl s_client -servername example.com -connect example.com:443 </dev/null 2>/dev/null | openssl x509 -noout -subject -dates`

## Platforms

### Any shell
#### Steps
1. Retrieve the server's leaf certificate and display its subject and `notBefore` / `notAfter` expiration dates:
   ```bash
   openssl s_client -servername example.com -connect example.com:443 </dev/null 2>/dev/null | openssl x509 -noout -subject -dates
   ```
   > Prints `subject=...`, `notBefore=...`, and `notAfter=...` (the expiration date) and exits cleanly.
2. Inspect Subject Alternative Names (SANs) and issuer details as well:
   ```bash
   openssl s_client -servername example.com -connect example.com:443 </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -ext subjectAltName
   ```
   > Prints subject, issuing CA, and `X509v3 Subject Alternative Name` entries (`DNS:...`).
#### Variations
- Check certificate chain verification status by removing `2>/dev/null` and looking at the `Verify return code` line in `s_client` output.
- Test a non-standard TLS port (such as `8443`) by replacing `:443` with `:8443`.
#### Shell differences
- `</dev/null` is POSIX shell redirection; in PowerShell, pipe empty input (`"" | openssl s_client ...`) or use `NUL` redirection in `cmd.exe` if `< /dev/null` is not supported.
- Ensure `openssl` is installed and in your `PATH` (included on most Linux/macOS systems and available on Windows via Git/OpenSSL distributions).

## How it works
`openssl s_client` performs a TLS handshake with `<host>:443` and sends the Server Name Indication (`-servername`) extension so virtual-hosted servers return the matching certificate. `openssl x509 -noout` parses the X.509 certificate PEM block and prints requested fields without dumping the full certificate.

## Common mistakes
- **Any shell:** Omitting `-servername <host>` when connecting to a server hosting multiple TLS domains on one IP, which can return a default fallback certificate instead of the domain's certificate.
- **Any shell:** Looking only at `CN` (`subject`) instead of `subjectAltName` (SANs), since modern TLS clients validate domain names against SAN entries.

## See also
- [openssl](/command/openssl)
- [How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?](/how/how-inspect-http-response-headers-and-redirects)

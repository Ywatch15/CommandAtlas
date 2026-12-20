---
slug: openssl
name: openssl
category: networking
difficulty: intermediate
supportedOS: [linux, macos, windows]
aliases: []
tags: [tls, ssl, certificates, cryptography, networking]
relatedCommands: [curl, wget, nc, dig]
alternatives: [curl]
status: draft
---

## What is it?
`openssl` is a cryptography and TLS/SSL command-line toolkit used to inspect remote certificate chains, test encrypted handshakes, and examine local PEM/DER certificates.

## Why does it exist?
Browsers hide low-level TLS handshake details behind generic warning pages. `openssl s_client` and `openssl x509` expose exact SNI negotiation, intermediate certificates, expiration dates, and verification return codes directly in the terminal.

## Syntax
```bash
openssl <subcommand> [options]
```

## Flags
| Flag | Description |
|------|-------------|
| `-connect <host:port>` | Target host and TCP port for `s_client` |
| `-servername <host>` | Send SNI hostname during TLS handshake |
| `-showcerts` | Print the full certificate chain sent by the server |
| `-CAfile <path>` | Custom CA bundle file for certificate verification |
| `-in <file>` | Input certificate file for `x509` |
| `-noout` | Suppress encoded PEM output |
| `-subject -issuer -dates` | Print certificate subject, issuer, and validity dates |

## Examples
```bash
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null
```
> Tests a live TLS handshake with SNI and prints the full certificate chain and `Verify return code`.

```bash
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```
> Extracts subject, issuer, validity dates, and Subject Alternative Names (SANs).

## Real-World Scenarios
- Debugging `curl: (60) SSL certificate problem: unable to get local issuer certificate` by checking whether an intermediate CA is missing from the server chain.
- Testing a private corporate CA bundle with `-CAfile /path/to/corporate-ca.pem` before configuring CI runners or containers.

## When should it NOT be used?
Do not use `openssl s_client` as an HTTP client for scripting API responses; use `curl` or `wget` for HTTP requests.

## Alternatives
- `curl -vI https://example.com` — quick HTTP + TLS summary without raw ASN.1/PEM output.

## How it works internally
`s_client` opens a TCP socket, initiates a TLS `ClientHello` with optional SNI (`-servername`), validates the server's certificate chain against the system or `-CAfile` trust store, and reports the OpenSSL `Verify return code`.

## Performance Notes
`s_client` waits for stdin EOF unless `</dev/null` (or `"" |` in PowerShell) is provided, which is the most common reason it appears to hang in scripts.

## Security Notes
Always verify `Verify return code: 0 (ok)` before trusting a connection; never ignore certificate validation errors in production automation.

## Common Mistakes
- Omitting `-servername <host>` on virtual-hosted servers, which causes the server to return the wrong default certificate.
- Forgetting `</dev/null`, leaving `openssl s_client` waiting interactively for input.

## Best Practices
- Always pass both `-connect host:443` and `-servername host` together.
- Pipe `s_client` into `openssl x509 -noout` when you only need human-readable dates and SANs.

## Interview Questions
1. **Why must `-servername` be passed with `openssl s_client`?**
   To send the TLS SNI extension so multi-tenant servers and CDNs return the certificate for the requested hostname.

## Practice Problems
1. Inspect the expiration date and SANs of `example.com:443` using `openssl s_client` piped into `openssl x509`.

## References
- [OpenSSL s_client documentation](https://www.openssl.org/docs/manmaster/man1/openssl-s_client.html)
- [OpenSSL x509 documentation](https://www.openssl.org/docs/manmaster/man1/openssl-x509.html)

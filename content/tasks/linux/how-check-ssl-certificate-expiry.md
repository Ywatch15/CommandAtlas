---
slug: how-check-ssl-certificate-expiry
question: How do I inspect a website's TLS certificate and check when it expires from the command line?
alsoAsked:
  - check SSL certificate expiration date with openssl
  - inspect HTTPS TLS cert subject and issuer from terminal
  - openssl s_client check cert with SNI servername
  - check if SSL cert expires within 30 days in bash script
  - view Subject Alternative Names SAN of SSL certificate
  - inspect local .pem or .crt certificate file expiry
  - check TLS certificate behind custom port or STARTTLS mail server
category: networking
difficulty: advanced
platforms: [ unix ]
commands: [ curl ]
relatedTasks: [ how-download-file-from-url, how-test-network-and-port-connectivity, how-lookup-dns-records ]
status: draft
---

## Short answer
Connect with `openssl s_client -servername <domain> -connect <domain>:443` and pipe the leaf certificate into `openssl x509 -noout -dates -subject -issuer` to inspect its validity window and issuer immediately.

```bash
echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -dates -subject -issuer
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Fetch the remote server's TLS certificate using SNI (`-servername`) and print its start date, expiration date, subject, and issuer:
   ```bash
   echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -dates -subject -issuer
   ```
   > Prints `notBefore=...`, `notAfter=...` (in GMT), `subject=...`, and `issuer=...` (for example, Let's Encrypt or DigiCert) and closes the connection cleanly (`echo |` sends EOF so `s_client` does not hang).

2. Inspect the exact domains covered by the certificate (Subject Alternative Names):
   ```bash
   echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -ext subjectAltName
   ```
   > Prints the `DNS:` list of valid hostnames and wildcards bound to that certificate.

3. Test in a monitoring script whether the certificate will expire within the next 30 days (`2592000` seconds):
   ```bash
   echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -checkend 2592000 && echo "Valid >30 days" || echo "Expiring soon or expired"
   ```
   > Exits `0` if the certificate remains valid for at least 30 days, or non-zero if it expires sooner or is already expired.

#### Variations
- Inspect a local certificate file directly on disk (such as Let's Encrypt's `fullchain.pem`): `openssl x509 -in /etc/letsencrypt/live/example.com/fullchain.pem -noout -dates -subject -issuer`
- Inspect the full certificate chain returned by the server (verifies intermediate certificates are not missing): `echo | openssl s_client -showcerts -servername example.com -connect example.com:443 2>/dev/null | grep -E 's:|i:'`
- Test a specific backend IP address while sending the real hostname via SNI (useful before switching DNS): `echo | openssl s_client -servername example.com -connect 203.0.113.10:443 2>/dev/null | openssl x509 -noout -dates -subject`
- Inspect a mail server's STARTTLS certificate (SMTP on port 587): `echo | openssl s_client -starttls smtp -servername mail.example.com -connect mail.example.com:587 2>/dev/null | openssl x509 -noout -dates -subject`

## How it works
`openssl s_client` performs a live TLS handshake against the target host and port and writes the server's PEM-encoded X.509 certificate block to stdout. Piping that PEM block into `openssl x509` parses the certificate ASN.1 structure locally without saving temporary files.

## Common mistakes
- **Linux and macOS:** Omitting `-servername <domain>` when running `openssl s_client -connect <domain>:443`; without SNI, servers hosting multiple domains behind one IP or CDN return a default or wrong fallback certificate.
- **Linux and macOS:** Running `openssl s_client` without piping `echo |` or `< /dev/null`, causing the terminal to hang open waiting for interactive stdin until you press `Ctrl+C`.
- **Linux and macOS:** Checking only `notAfter` while ignoring chain verification errors hidden by `2>/dev/null`; run `echo | openssl s_client -servername example.com -connect example.com:443 -brief` (without suppressing stderr) to verify `Verification: OK` and confirm no intermediate cert is missing.

## See also
- [How do I download a file or test an HTTP endpoint right from the terminal?](/how/how-download-file-from-url)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [How do I check A, CNAME, MX, or TXT DNS records for a domain and verify propagation?](/how/how-lookup-dns-records)

# GitHub HTTP fixture

`verify.cjs` imports compiled ESM from `lib/` in a subprocess so proxy environment variables, trusted TLS roots, and HOME cannot affect parallel Vitest tests. Run `pnpm build` before running the fixture directly. All network traffic stays on loopback; the CONNECT proxy routes fixture and GitHub hostnames to the local HTTPS server. No Python, OpenSSL executable, or live GitHub access is needed to run it.

`cert.pem` and `key.pem` are public, test-only self-signed credentials for these local fixtures, valid through November 2046. Never use them outside tests. Regenerate together with:

```sh
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 7300 -subj '/CN=fixture.invalid' -addext 'subjectAltName=DNS:fixture.invalid,DNS:archive.invalid,DNS:api.github.com,DNS:codeload.github.com,IP:127.0.0.1'
```

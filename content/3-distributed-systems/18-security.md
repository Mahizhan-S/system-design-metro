# 18. Security for system designers

**Level:** intermediate. **Needs:** [Networking and the web](../1-foundations/02-networking-and-the-web.md) and [Designing APIs](../1-foundations/04-designing-apis.md).

Security decisions made late are expensive. You do not need to be a specialist, but every design should answer: who can do what, what is worth stealing, and what happens when one part is broken into?

## Authentication and authorisation

- **Authentication:** who are you?
- **Authorisation:** may you do this?

Broken access control is among the most common serious web flaws and has topped the [OWASP Top 10](https://owasp.org/www-project-top-ten/). The typical bug is `GET /invoices/124` returning someone else's invoice because the server only checked that the user was logged in. **Check ownership on every object, on the server.** Hard-to-guess IDs are not a substitute.

### Sessions and tokens

| | Server session | JWT (signed token) |
|---|---|---|
| State | Stored on the server | Inside the token |
| Each request | Look up the session | Check the signature, expiry, issuer and audience |
| Revoke | Immediate: delete it | Hard until it expires |
| Fits | Most web apps | Service-to-service, many services |

A JWT is signed, **not** encrypted, so anyone can read what is inside. The usual compromise is a short-lived access token (5 to 15 minutes) plus a refresh token that can be revoked.

In browsers, prefer cookies with `HttpOnly`, `Secure` and `SameSite` over local storage, which any injected script can read.

- **OAuth 2.0** lets an app act for a user without their password.
- **OpenID Connect** adds login on top of it ("Sign in with Google"). Step by step: [Sign in with someone else](18b-signing-in.md).
- Do not build your own. Use a well-known provider or library.

Passwords: store only a slow, salted hash made with **Argon2id**, or scrypt if you cannot use it. bcrypt is for older systems, and it handles only 72 bytes of password. Never plain SHA-256. Offer passkeys or multi-factor login.

Permissions: **RBAC** assigns roles (admin, editor). **ABAC** uses attributes (same department). **ReBAC** uses relationships (can view the folder, so can view the file).

## Encryption

- **In transit:** TLS everywhere, including between internal services.
- **At rest:** protects against stolen disks, **not** against an attacker using your application's own access.
- **Keys:** keep them in a key management service. Envelope encryption uses a data key for the data and a master key for the data key, so changing the master key does not mean re-encrypting everything.
- **Secrets:** a secrets manager, never in the code repository.

## Common attacks

| Attack | Defence |
|---|---|
| SQL injection | Parameterised queries |
| Cross-site scripting (XSS) | Escape output, Content Security Policy |
| Cross-site request forgery | CSRF tokens (often built into your framework), plus SameSite cookies as a second layer |
| Server-side request forgery | Allow-list addresses, block internal ranges |
| Credential stuffing | Rate limits, MFA, breached-password checks |
| Denial of service | CDN, rate limits, cheap early rejection |
| Dependency compromise | Pin versions, scan, update, minimise |

**SSRF** deserves attention in design: any feature that fetches a URL supplied by a user (previews, webhooks, crawlers) can be pointed at your internal network.

## Principles

- **Least privilege:** each service gets only the access it needs.
- **Defence in depth:** assume any single layer will fail.
- **Zero trust:** being on the internal network proves nothing.
- **Audit logs** for sensitive actions, stored where the actor cannot alter them.

## Privacy

- Collect less. Data you do not hold cannot leak.
- Plan **deletion** early. It must reach replicas, caches, search indexes, warehouses and eventually backups.
- Some laws restrict where personal data may be stored, which affects sharding and regions.
- **Tokenisation:** let a payment provider hold card numbers and keep only a token. This greatly reduces your PCI obligations.

## A quick threat model

For each design, spend five minutes:

1. What are we protecting?
2. Where does data cross a trust boundary?
3. At each crossing: can someone pretend, alter, deny having done it, read, overload or gain rights? (This is **STRIDE**.)
4. What is the worst outcome, and what limits it?

## Check yourself

1. You encrypt the database disk. Does this stop SQL injection leaking data?
2. An employee leaves. Their JWT is valid for 24 hours. What is the problem?
3. What is the security risk in a link preview feature?

<details><summary>Answers</summary>

1. No. The database decrypts for the application, and the attacker is using the application.
2. They keep access for up to a day. Use short lifetimes with revocable refresh tokens, or a deny list.
3. SSRF: a user can submit an internal address. Fetch from an isolated network that cannot reach internal systems. Look up the name once, check the IP, and connect to **that same IP**, because a second lookup may give a different answer. Turn redirects off, or repeat the check for each one.

</details>

**Go deeper (free):** [OWASP cheat sheets](https://cheatsheetseries.owasp.org/)

**Next:** [Sign in with someone else](18b-signing-in.md)

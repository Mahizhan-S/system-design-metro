# Sign in with someone else

**Level:** intermediate. **Needs:** [Security for system designers](18-security.md).

"Sign in with Google." You press it, and a shop you have never visited knows your name. It never saw your password. How?

## Two questions, two standards

- **OAuth 2.0:** may this app do something for me? For example, read my calendar.
- **OpenID Connect**, built on top of it: **who is this person?**

So "OAuth is a login" is not quite right. Login is the part that OpenID Connect adds.

Four parties take part: the **user**, the **app**, the **login server** (Google, or your company's own), and the **API** that holds the data.

## The flow, step by step

1. You press "Sign in". The app makes up a random secret and keeps it.
2. It sends your browser to the login server, with a **hash** of that secret. (A hash is a fingerprint: you cannot work backwards to the secret.)
3. You sign in **there**. The app never sees your password.
4. Your browser returns to the app with a short-lived, one-time **code**.
5. The app sends the code **and the secret** directly to the login server. The secret fits the hash, so it gets the tokens.
6. The app calls the API with a token.

Why the extra step with the code? Everything that passes through the browser can leak: the address bar, the history, another app on the phone. A stolen code is useless without the secret. That trick is called **PKCE** (say "pixie"). Use it in every app.

## Three tokens

| Token | For whom | Says |
|---|---|---|
| **ID token** | The app | Who signed in |
| **Access token** | The API | What this app may do, for a few minutes |
| **Refresh token** | The login server | "Give me a new access token." Guard it well |

Send the right one. An API that accepts ID tokens, or an app that treats an access token as proof of who you are, has a hole.

## What the API must check

1. Is the signature right, and was it made by **our** login server?
2. Is the token meant for **me** (the *audience*)? A token for another app must not work here.
3. Is it still valid, and does it allow this action (the *scope*)?
4. **Does this user own this invoice?** No token answers that. Look it up every time.

A valid token means "I know who is asking". It does not mean "yes".

## Where should a website keep its tokens?

Any script that gets into your page can read the browser's storage. Often the safest choice is to keep the tokens on your **server**, and give the browser only an ordinary session cookie (`HttpOnly`, `Secure`, `SameSite`).

Phone apps use the secure storage of the phone.

## When no person is involved

A nightly job calls another service. There is nobody to sign in, so the job proves its **own** identity. Your cloud platform can usually give it one, which is better than a password in a file. In OAuth this is the **client credentials** flow.

With many services, a gateway can check the token once at the door. Each service still decides what this user may do.

## Rules that save you

- Do not write your own login server. Use a known provider or a well-tested library.
- Register the exact return address. If any address is accepted, an attacker can have the code sent to them.
- Never ask for somebody's password for another service. The old flow that did this must no longer be used.
- No tokens in web addresses. Addresses end up in logs.

## Check yourself

1. Someone steals the code on its way back to the app. Why does PKCE help?
2. An API accepts every correctly signed token from the login server. What is missing?
3. Which token tells the app your name?

<details><summary>Answers</summary>

1. They do not have the secret that fits the hash, so the login server refuses them.
2. The audience check. A token made for another app would work here too. Expiry, scope and ownership matter as well.
3. The ID token.

</details>

**Go deeper (free):** [OAuth 2.0 security best practice (RFC 9700)](https://www.rfc-editor.org/rfc/rfc9700.html), [PKCE (RFC 7636)](https://www.rfc-editor.org/rfc/rfc7636.html), and [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html).

**Next:** [19. Inside storage engines](../4-advanced/19-storage-engines.md)

# 02. Networking and the web

**Level:** beginner. **Needs:** [What system design is](01-what-is-system-design.md).

## What happens when you open a web page

You type `https://shop.example/cart`. Then:

1. **DNS** turns the name `shop.example` into an IP address such as `203.0.113.10`.
2. **TCP** opens a reliable connection to that address (one round trip).
3. **TLS** agrees on encryption keys and proves the server's identity (one round trip with TLS 1.3).
4. **HTTP** sends the request and receives the response (one round trip plus server time).

So a new connection costs about three round trips before the first byte, plus DNS if it is not cached. With a user 150 ms away, that is about 450 ms before your server's speed even matters. This is why CDNs and connection reuse exist.

## IP, TCP and UDP

- **IP** delivers packets to an address. Packets may be lost, duplicated or arrive out of order.
- **TCP** builds a reliable, ordered stream on top. It retransmits what is lost and slows down when the network is congested. Used by HTTP/1.1, HTTP/2, databases and most things.
- **UDP** sends packets with no guarantees and little overhead. Used for live voice and video, games, DNS, and as the base for QUIC.

For a live call, a packet that arrives two seconds late is useless, so retransmitting it is a waste. For a bank transfer, a missing byte is unacceptable. That is the choice between UDP and TCP.

### Packets and ports

Data travels in small **packets**, each like a letter in an envelope. The IP header is the envelope, with the sender's and receiver's addresses. Inside is a TCP header with a sequence number, so the pieces can be put back in order. Inside that is your actual data.

An address finds the machine. A **port** finds the program on it: 443 for HTTPS, 5432 for PostgreSQL by default.

- **Public addresses** can be reached from the whole internet. **Private** ones (such as `10.x.x.x` and `192.168.x.x`) work only inside one network. Keep databases private.
- Your home devices share one public address. The router translates between them, which is called **NAT**. This is why many users can appear to have the same IP.
- IPv4 has about 4.3 billion addresses, which ran short. IPv6 has vastly more.

## DNS

A lookup first checks caches: browser, operating system, then a resolver. If none has the answer, the resolver asks the real sources in order: a root server, the `.example` servers, then the authoritative server for the domain. Each answer has a **TTL** (time to live), which says how long it may be cached.

In `api.shop.example`, `example` is the **top-level domain**, `shop` is the part you register through a **registrar**, and `api` is a **subdomain** you create freely. Common records:

| Record | Points to |
|---|---|
| A / AAAA | An IPv4 / IPv6 address |
| CNAME | Another name |
| MX | Mail servers |
| TXT | Text, often to prove ownership |

- A long TTL means fewer lookups but slow changes. A short TTL allows quick failover at the cost of more lookups.
- Some clients ignore TTLs, so DNS failover is never instant.
- DNS can direct users to the closest region (latency or geographic routing).

DNS is a critical dependency. In October 2025 a race condition in the automation that manages DynamoDB's DNS left an empty record for its us-east-1 endpoint, and new connections failed across many services that depended on it. Read [AWS's own account](https://aws.amazon.com/message/101925/).

## HTTP

A request has a method, path, headers and an optional body. The response has a status code, headers and a body.

| Method | Meaning | Safe (no change) | Idempotent (repeat = same effect) |
|---|---|---|---|
| GET | Read | Yes | Yes |
| POST | Create or act | No | No |
| PUT | Replace | No | Yes |
| PATCH | Partly update | No | Not guaranteed |
| DELETE | Remove | No | Yes |

**Idempotency** becomes central later: when a network call times out, you do not know whether it happened, so you want it to be safe to repeat.

| Code | Meaning | Should a client retry? |
|---|---|---|
| 200, 201, 202 | OK, created, accepted for later | No |
| 301, 302, 304 | Moved, temporary redirect, not modified | Follow / use cache |
| 400, 401, 403, 404 | Bad request, not authenticated, not allowed, not found | No |
| 409 | Conflict with current state | After re-reading |
| 429 | Too many requests | Yes, after waiting |
| 500, 502, 503, 504 | Server error, bad gateway, overloaded, gateway timeout | Yes, with backoff, if idempotent |

### HTTP versions

- **HTTP/1.1:** one request at a time per connection, so browsers open several connections.
- **HTTP/2:** many requests share one TCP connection. One lost packet still stalls all of them, because TCP delivers in order.
- **HTTP/3:** runs on QUIC over UDP. A loss stalls only its own stream, and setup is faster. It helps most on poor mobile networks.

## Getting updates from the server

HTTP is request and response: the server cannot start the conversation. When users need live updates:

| Technique | How | Good for | Cost |
|---|---|---|---|
| Polling | Ask every N seconds | Rare updates, simplicity | Wasted requests, delay up to N |
| Long polling | Server holds the request until there is news | Fallback option | Many open requests |
| Server-Sent Events | One long HTTP response, server to client | Feeds, notifications, AI text streaming | One direction only |
| WebSocket | Two-way persistent connection | Chat, games, collaborative editing | Stateful servers, harder to balance and deploy |

Choose the simplest one that works. Many "we need WebSockets" features work well with SSE or with polling every 10 seconds.

## Latency and bandwidth

- **Bandwidth** is how wide the pipe is. You can buy more.
- **Latency** is how long the pipe is. It is bounded by the speed of light in fibre, about 200,000 km/s, or roughly 1 ms of round trip per 100 km.

So the only real cures for latency are moving closer, making fewer round trips, or doing work before it is needed.

## Check yourself

1. Why does a CDN help even for content that cannot be cached?
2. A payment request times out. What do you know about the payment?
3. Pick a technique: live sports score page, multiplayer whiteboard, "your export is ready".

<details><summary>Answers</summary>

1. The user's TCP and TLS handshakes finish at a nearby edge, which keeps warm connections to your origin. Fewer long round trips are needed.
2. Nothing. It may have failed before arriving, succeeded with the reply lost, or still be running. That is why payments need idempotency keys.
3. SSE or short polling; WebSocket; polling or a push notification.

</details>

**Go deeper (free):** [High Performance Browser Networking](https://hpbn.co/), [MDN on HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)

**Next:** [03. Numbers and estimation](03-numbers-and-estimation.md)

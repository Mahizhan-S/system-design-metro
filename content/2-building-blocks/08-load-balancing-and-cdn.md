# 08. Load balancing, proxies and CDNs

**Level:** intermediate. **Needs:** [What system design is](../1-foundations/01-what-is-system-design.md) and [Networking and the web](../1-foundations/02-networking-and-the-web.md).

## What a load balancer does

1. Spreads requests across servers.
2. Stops sending traffic to broken ones.
3. Lets you add, remove and update servers without downtime.

## Layer 4 and layer 7

| | Layer 4 (transport) | Layer 7 (application) |
|---|---|---|
| Sees | IP addresses and ports | URLs, headers, cookies |
| Can do | Forward connections very quickly | Route by path, end TLS, retry, rewrite |
| Use for | Raw throughput, non-HTTP traffic | Web apps and APIs |
| Examples | AWS NLB, LVS | AWS ALB, NGINX, Envoy, HAProxy |

With HTTP/2 or gRPC, one connection carries many requests. A layer 4 balancer chooses a server once per **connection**, so one server may get all of a busy client's traffic. Use layer 7 or client-side balancing there.

## Algorithms

- **Round robin:** in turn. Fine when requests cost about the same.
- **Weighted:** bigger servers get more. Also used for gradual releases.
- **Least connections:** good when request durations vary.
- **Power of two choices:** pick two at random and use the less busy. Nearly as good as knowing everything, and avoids every balancer rushing to the same idle server.
- **Consistent hashing:** the same key goes to the same server. Useful for caches. See [Sharding](../3-distributed-systems/12-sharding.md).

One trap: a broken server that returns errors instantly looks the least busy and attracts **more** traffic. Count errors as well as load.

## Health checks

- **Liveness:** is the process stuck? If so, restart it.
- **Readiness:** can it serve now? If not, stop sending traffic but do not restart.

Be careful about checking the database in a health check. If the database has a brief problem, every server reports unhealthy, all are removed, and a slowdown becomes a total outage. Good balancers "fail open": if everything looks unhealthy, they send traffic anyway.

## Who balances the load balancer?

Managed cloud balancers are already redundant. If you run your own, use a pair sharing a virtual IP that moves on failure, or several addresses through DNS or anycast.

## Related terms

- **Reverse proxy:** sits in front of servers. Load balancers are one kind.
- **Forward proxy:** sits in front of **clients** and acts for them, such as a company's web filter. The server sees the proxy, not the user. A reverse proxy is the opposite: the user sees the proxy, not the servers behind it.
- **API gateway:** a reverse proxy that also does authentication, rate limits and routing. Keep business logic out of it.
- **Service mesh:** a proxy beside each service that adds encryption, retries and metrics. Useful with many services, heavy with few.

## CDN

A CDN has servers in hundreds of cities that keep copies of your content.

- **Pull:** the edge fetches from you on the first request, then caches. The usual choice.
- **Push:** you upload in advance. Good for large launches.

CDNs also absorb attack traffic, finish TLS near the user, and can run small functions at the edge.

Private files: give the client a **signed URL** that expires, so the CDN can check permission without calling you.

## Graceful shutdown

On deploy, a server should fail its readiness check, wait for the balancer to notice, finish the requests in flight, then exit. Skipping this causes a burst of errors with every release.

## Check yourself

1. You have 10 servers at 60% CPU. How many can fail before the rest pass 100%?
2. Why are sticky sessions a weak solution for login state?
3. Chat uses WebSockets. What happens when you add a new server?

<details><summary>Answers</summary>

1. Total work is 6 servers' worth, so 4 can fail, with the remaining 6 at 100%. In practice latency becomes terrible well before that, so plan for about 2.
2. Load becomes uneven, and losing a server logs its users out.
3. Nothing at first: existing connections stay where they are. Only new ones reach it, so you need gradual reconnection to rebalance.

</details>

**Next:** [09. Queues and streams](09-queues-and-streams.md)

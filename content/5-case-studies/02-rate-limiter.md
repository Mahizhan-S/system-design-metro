# Design a rate limiter

**Difficulty:** easy to medium. **The hard part:** accurate shared counting without slowing every request.

## Requirements

- Limit by user, API key or IP, with different rules for different endpoints.
- Add under 5 ms. Work across many servers.
- Tell the client clearly: `429`, `Retry-After`.
- Decide what happens if the limiter itself fails.

## Algorithms

| Algorithm | Idea | Good | Bad |
|---|---|---|---|
| Fixed window | Count per minute | Simplest | Double the limit can pass around the boundary |
| Sliding log | Store every timestamp | Exact | Memory heavy |
| Sliding window counter | Weigh the previous window | Small, close to exact | Approximate |
| Token bucket | Tokens refill steadily, each request takes one | Allows controlled bursts | Two settings to tune |
| Leaky bucket | Requests leave at a fixed rate | Smooth output | Delays or drops bursts |

**Choice:** token bucket. Real clients are bursty, and it needs only two numbers per user.

```python
def allow(bucket, now, rate, capacity):
    elapsed = max(0, now - bucket["time"])
    bucket["tokens"] = min(capacity, bucket["tokens"] + elapsed * rate)
    bucket["time"] = max(bucket["time"], now)
    if bucket["tokens"] >= 1:
        bucket["tokens"] -= 1
        return True
    return False
```

When the answer is no, `Retry-After` is `(1 - tokens) / rate` seconds, rounded up.

## Design

```text
Client -> API gateway [limiter] -> Services
                 |
                 +--> Redis (buckets, sharded by user)
```

## Deep dives

**The race.** Two gateways read "1 token left" at the same moment and both allow. Read and update must be one atomic step, such as a **Lua script** in Redis. Use the clock of Redis (`TIME`) in that script, because the clocks of two gateways never agree exactly.

**Latency.** Redis adds about a millisecond. For very high traffic, each gateway can take small batches of tokens and count locally, accepting slight inaccuracy.

**If Redis fails.** *Fail open* (allow) keeps customers working and suits general limits. *Fail closed* (deny) suits login attempts. A local fallback limit is a good middle way.

**Two kinds of data.** *Rules* ("20 uploads a day") are few and change rarely: keep them in a database, and copy them into each gateway's memory. *Counts* change with every request: keep them in Redis with an expiry.

**Will counts fit in memory?** Suppose 1 billion users, and about 130 bytes for each key and its two numbers: 130 GB. That fits on a few Redis shards. In practice, only active users have a bucket.

**Which identity?** Whole offices share one IP, so limit by account when logged in. For login, limit by both account and IP.

**Cost-based limits.** A heavy search might cost 10 tokens and a simple read 1.

Rate limiting controls individual callers. It does not replace [load shedding](../3-distributed-systems/15-reliability.md), which protects you when everyone behaves and there are simply too many. See [Stripe's four kinds of limiter](https://stripe.com/blog/rate-limiters).

## Push further

How would you limit a customer globally across three regions?

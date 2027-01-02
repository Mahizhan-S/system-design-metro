# 15. Reliability

**Level:** advanced. **Needs:** [Numbers and estimation](../1-foundations/03-numbers-and-estimation.md) and [Load balancing, proxies and CDNs](../2-building-blocks/08-load-balancing-and-cdn.md).

At scale, something is always broken. Reliability means that a broken part does not become a broken system.

## Faults are normal, failures are not

A **fault** is one part misbehaving. A **failure** is the user not getting what they came for. You cannot prevent faults, so design so that they do not become failures.

| Fault | How it arrives | What helps |
|---|---|---|
| Hardware | One at a time, mostly at random | Spare copies |
| Software | **Everywhere at once**, as all copies run the same bug | Gradual rollout, isolation, restarts |
| People | During changes, usually configuration | Easy undo, safe places to practise, good previews |

Spare copies do nothing for the second row. And "human error" is a poor ending to an investigation. Ask why the system made the mistake easy.

## How small failures become outages

```text
Database slows -> requests wait -> threads fill up -> timeouts
  -> clients retry -> even more load -> the database gets slower
```

This is a **cascading failure**. Sometimes it continues after the original cause is gone, because the retries alone keep the system overloaded. That is called a **metastable failure**, and the way out is to cut load sharply and then let it return slowly. Google's chapter on [cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) is essential reading.

## The toolkit

### Timeouts

Every network call needs one. Many libraries default to none, or to something far too long.

Choose from data. Amazon's [method](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): pick an acceptable rate of false timeouts, such as 0.1%, and use the matching latency percentile, p99.9.

Better still, pass a **deadline** down the chain. If the user gave up at 2 seconds, nobody below should still be working at 3.

### Retries

Retry only when the error is temporary **and** the operation is idempotent.

- **Exponential backoff:** 100 ms, 200 ms, 400 ms, up to a cap.
- **Jitter:** randomise it, or all clients return at the same instant.
- **Retry at one layer only.** Three layers making 3 attempts each turn one request into 27.
- **Retry budget:** for example, retries may add at most 10% to traffic. Backoff alone only delays the extra load. In a long overload, the budget is what lets you recover.

```python
import random

def backoff(attempt, base=0.1, cap=10.0):
    return random.uniform(0, min(cap, base * 2 ** attempt))
```

### Circuit breaker

If a dependency keeps failing or timing out, stop calling it for a while.

- **Closed:** normal.
- **Open:** fail immediately, without calling.
- **Half-open:** allow a few test calls, then close or reopen.

It protects your threads and gives the dependency room to recover. Beware: if one shard of ten is down, a single breaker for the whole service blocks the nine healthy ones.

### Bulkheads

Separate resources so one problem cannot use them all. Give recommendations their own pool of 20 connections, so if they hang, checkout still works.

### Load shedding

A server that can handle 1,000 requests/s and accepts 2,000 may complete almost none in time. Rejecting 1,000 quickly lets the other 1,000 succeed.

- Reject early and cheaply.
- Drop the least important first: prefetching before browsing before checkout.
- Keep queues short. If the client waits 2 seconds, an item that has queued for 3 is useless work.

### Graceful degradation

Decide in advance what to show when each dependency fails: popular items in place of personal ones, cached data with a note, or a hidden panel. Rarely used fallback code is often broken when finally needed, so exercise it, or prefer simplicity. Amazon [argues for avoiding fallback](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/) for this reason.

## Removing single points of failure

Walk through the diagram and ask of each box and each arrow: what if this dies? What if it is **slow**? What if it returns wrong answers?

Less obvious shared points: DNS, certificates that expire, one cloud region, a configuration system, a deploy pipeline, and one person who knows the password.

Use **N+1** or more, across separate zones. With 3 zones, if you want to survive losing one, each should run at no more than about 65%. The two that remain must carry all the work, and 2 ÷ 3 is 67%.

## Limiting the blast radius

- **Cells:** run many small, complete copies of the system, each serving some customers. A bad event hits one cell.
- **Shuffle sharding:** give each customer a random small set of servers. With 8 servers and 2 each there are 28 pairs, so a harmful customer fully overlaps with few others. [Amazon explains it](https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/).
- **Static stability:** keep working with what you have when the control system is down. Having spare capacity running beats needing to launch it in an emergency.

## Recovery

- **RPO:** how much data may be lost, in time. Sets how often you back up or replicate.
- **RTO:** how long recovery may take. Sets how much you keep ready.

An untested backup is a hope. Restore regularly, and time it.

**Chaos testing:** break things deliberately, in a small controlled way, with a prediction first.

## Learn from real incidents

| Incident | Lesson |
|---|---|
| [AWS, October 2025](https://aws.amazon.com/message/101925/) | A hidden race in automation emptied a DNS record. Recovery systems depended on what had failed |
| [Meta, October 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) | A network change cut off the data centres, and the tools needed to fix it |
| [GitHub, October 2018](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) | 43 seconds of disconnection led to about a day of repair |
| [GitLab, January 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) | Backups that were not working, found during an emergency |

## Check yourself

1. Your service calls A, which calls B. Everyone makes 4 attempts. B is down. How many calls does B get per user request, if the user's client also makes 4?
2. Is a slow dependency worse than a dead one?
3. When the fraud check is down, should a payment service allow payments (*fail open*) or refuse them (*fail closed*)?

<details><summary>Answers</summary>

1. 4 × 4 × 4 = 64.
2. Often, yes. A dead one fails at once, while a slow one holds your threads and connections.
3. It is a business decision. A common choice is to allow small amounts and hold large ones for review.

</details>

**Next:** [16. Architecture styles](16-architecture-styles.md)

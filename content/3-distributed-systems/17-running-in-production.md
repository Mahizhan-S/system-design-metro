# 17. Running systems in production

**Level:** intermediate to advanced. **Needs:** [Reliability](15-reliability.md).

A design is not finished until you can say how you will know it is broken, and how you will change it safely.

## SLI, SLO, SLA

- **SLI:** a measurement. "Share of requests answered correctly in under 300 ms."
- **SLO:** your target. "99.9% over 30 days."
- **SLA:** a contract with penalties. Set it looser than your SLO.

**Error budget:** 99.9% allows 0.1% failure. For 10 million requests, 10,000 may fail. Budget left means you can ship faster. Budget spent means you work on stability. This turns an argument into a number.

Do not aim for 100%. Users' own networks are less reliable than that, and each extra nine costs far more than the last. See [Google's SLO chapter](https://sre.google/sre-book/service-level-objectives/).

## Observability

| Signal | Answers | Cost |
|---|---|---|
| Metrics | Is something wrong? How much? | Cheap, but limited detail |
| Traces | Where in the chain of services? | Medium, usually sampled |
| Logs | What exactly happened? | Expensive at volume |

**What to measure:**
- For services, the **four golden signals**: latency, traffic, errors, saturation.
- For resources, **USE**: utilisation, saturation, errors.

Keep the latency of failures apart from successes. Fast errors make the average look better.

**Cardinality:** each distinct combination of labels is a separate time series. Labelling a metric with `user_id` for a million users creates a million series and may bring down your monitoring. Put user IDs in logs and traces.

Use structured logs (JSON) with a request ID passed through every service. Never log passwords, tokens or card numbers. [OpenTelemetry](https://opentelemetry.io/docs/) is the standard way to produce all three signals.

## Alerts

Page a person only when users are affected **and** someone must act now. Alert on symptoms ("checkout errors above 2%"), not every cause ("CPU at 85%"). A good approach is the **burn rate**: how fast the error budget is being used.

Every page should link to a runbook.

## Deploying safely

Most outages start with a change, so release in small steps: a few servers at a time, or to 1% of users first. Make going back easy, and treat configuration changes with the same care. The four ways to release are in [Kubernetes and careful releases](16b-kubernetes-and-releases.md). Changing the database at the same time is in [Changing data without breaking it](../2-building-blocks/10b-changing-data-safely.md).

## Capacity

- Know your limit from **load tests**, not hope.
- Autoscaling takes minutes, so keep headroom for sudden spikes.
- Scale on the signal that matches the limit: queue age for workers, CPU for computing, connections for WebSockets.
- Autoscaling app servers can overwhelm the database behind them.

## Incidents

1. **Stop the harm first:** roll back, switch off the flag, shed load. Diagnose later.
2. One person leads, others investigate, and someone communicates.
3. Write a **blameless postmortem**: timeline, contributing causes, actions with owners. "Someone made a mistake" is where the analysis starts, not where it ends.

## Cost

Cost is part of the design. Count four things: machines, storage, **data that moves**, and requests. Then add the time of the people who look after it.

The moving data surprises most teams. An example: a message system takes in 1 GB a second and keeps 3 copies, each in another zone.

- Every gigabyte travels to two other zones: 2 GB a second.
- That is about 5.2 million GB in 30 days.
- A typical cloud price between zones is $0.01 per GB for sending and again for receiving, so $0.02.
- **Result: about $104,000 a month, only for copying.** No machine is paid for yet.

(That was the list price at AWS in January 2027. Check yours.) Now the design question is clear: compress the messages, read from a copy in your own zone, or use a system that keeps its data in object storage.

Divide the bill by your users or requests. A bill that doubles while users triple is good news.

Save in this order: delete what nobody uses, choose smaller machines, keep logs for a shorter time, cache. Then get a discount by booking your steady load for a year or more. And remember that a cheap system that needs a full-time engineer is not cheap.

## Check yourself

1. Your SLO is 99.9% monthly. An outage of 30 minutes fails all requests. How much budget remains?
2. p99 latency doubled and p50 did not change. Where do you look?
3. Why roll back before you find the cause?

<details><summary>Answers</summary>

1. The budget is about 43 minutes with even traffic, so about 13 minutes, or 30%.
2. Something affecting a minority: one bad server or shard, garbage collection, lock contention, cache misses, or a few heavy customers.
3. Users are suffering now. Logs and traces will still be there afterwards.

</details>

**Go deeper (free):** [Google SRE book](https://sre.google/sre-book/table-of-contents/) and [workbook](https://sre.google/workbook/table-of-contents/)

**Next:** [Testing what almost never happens](17b-testing-the-unlikely.md)

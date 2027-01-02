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

| Method | How | Trade-off |
|---|---|---|
| Rolling | Replace a few servers at a time | Cheap. Two versions run together |
| Blue-green | Switch between two full environments | Instant rollback, double the cost |
| Canary | 1% of traffic first, then compare | Best risk control, needs good metrics |
| Feature flag | Ship it switched off, enable gradually | Separates deploy from release. Old flags pile up |

Configuration changes cause outages too, so roll them out with the same care.

### Changing a database schema without downtime

Old and new code run together, so each step must work with both. To rename a column:

1. **Expand:** add the new column.
2. Write to both, read the old.
3. Backfill old rows in small batches.
4. Read the new.
5. **Contract:** stop writing the old, and later drop it.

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

Cost is a design constraint. The frequent surprises are data transfer between zones and out of the cloud, log volume, idle machines and forgotten storage. Work out **cost per user or per request**, and check that it falls as you grow.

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

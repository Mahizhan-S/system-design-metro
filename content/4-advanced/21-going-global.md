# 21. Going global

**Level:** advanced. **Needs:** [Replication](../3-distributed-systems/11-replication.md), [Consistency and consensus](../3-distributed-systems/13-consistency-and-consensus.md) and [Reliability](../3-distributed-systems/15-reliability.md).

## Why, and whether

Three reasons to run in several regions: **latency** for distant users, **survival** of a regional outage, and **laws** about where data lives. It can more than double cost and adds lasting complexity. Several **zones** in one region plus a CDN is enough for most products.

- **Zone:** separate power and network, about 1 ms apart. Synchronous replication is practical.
- **Region:** separate geography, tens to hundreds of ms apart. Synchronous replication hurts.

## The patterns

| Pattern | How | Data loss on failure | Notes |
|---|---|---|---|
| Backup and restore | Copies stored elsewhere | Hours | Cheapest |
| Pilot light | Database replicated, apps off | Seconds | Slower to recover: the apps must start first |
| Warm standby | Small live copy | Seconds | Scale up on failover |
| Active-passive | Full copy, unused | Seconds | Pays double |
| Read-local, write-global | Reads nearby, writes to one region | Seconds | Good first step for latency |
| Active-active, by home region | Each user belongs to one region | Seconds for that region's users | No write conflicts |
| Active-active, everywhere | Any region accepts any write | Little | Must handle conflicts |
| Global consensus | Writes wait for a majority of regions | None | Every write pays the distance |

**Home region per user** is often the best compromise. Most data belongs to one user who is usually in one place.

## The unavoidable price

New York to London is roughly 70 ms round trip. A write that must be safe in both before answering cannot be faster. Either accept the delay (global consensus) or accept possibly losing the last moments of data (asynchronous). Decide this **for each kind of data**: money may wait, and likes need not.

[Spanner](https://research.google/pubs/spanner-googles-globally-distributed-database-2/) offers globally consistent transactions using synchronised clocks with known error. It reduces coordination. It does not beat the speed of light.

## Failover in practice

- **Who decides?** Automatic is fast, and a false alarm causes real harm. Many teams automate detection and let a person confirm.
- **Capacity:** the surviving region needs to handle everything. New machines may be unavailable exactly when everyone else is also failing over.
- **Hidden dependencies:** login, DNS or configuration may quietly live in the failed region.
- **Coming back** is often harder than leaving, because the data has diverged.
- **Practise it.** An untested failover plan should be assumed not to work.

## Routing users

GeoDNS is simple but slow to change. **Anycast** announces the same IP address from many places, and the network finds a near one. Global load balancers combine these with health checks.

## Check yourself

1. You have users in India and a server in Virginia. What is the cheapest large improvement?
2. Two regions each run at 70% load. Is this active-active setup safe?
3. Why is a home region per user easier than accepting writes anywhere?

<details><summary>Answers</summary>

1. A CDN for static files and edge TLS, then fewer round trips, then read replicas nearby.
2. No. If one fails, the other gets 140%.
3. Each record has one writer, so there are no conflicts to merge.

</details>

**Next:** [Apps that work offline](21b-apps-that-work-offline.md)

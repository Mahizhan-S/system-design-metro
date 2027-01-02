# 11. Replication

**Level:** intermediate. **Needs:** [Relational databases](../2-building-blocks/05-relational-databases.md).

Replication keeps the same data on several machines, for three reasons: to survive failures, to serve more reads, and to be closer to users. Copying is easy. **Changing** data that has copies is the hard part.

## Single leader

```text
Writes --> [ Leader ] --log--> [ Follower 1 ]  <-- Reads
                     \--log--> [ Follower 2 ]  <-- Reads
```

All writes go to the leader, which sends its log to followers. PostgreSQL, MySQL and MongoDB work this way. It is the right default.

### Synchronous or asynchronous

| | Leader waits for followers? | If the leader dies | Cost |
|---|---|---|---|
| Asynchronous | No | **Recent writes may be lost** | Fast |
| Synchronous | Yes, all | Nothing lost | One slow follower blocks writes |
| Semi-synchronous / quorum | For one, or a majority | Safe if failover picks an up-to-date copy | The usual compromise |

### Replication lag

An asynchronous follower is behind, usually by milliseconds and sometimes by minutes. Users notice:

| Problem | Example | Fix |
|---|---|---|
| Missing your own write | You post a comment, refresh, and it is gone | Read your own recent data from the leader, or wait for the follower to reach your write's log position |
| Time going backwards | Refreshing shows new data, then old | Keep each user on one replica |
| Effect before cause | You see the answer before the question | Keep related writes in one partition |

### What travels to the followers

| The leader sends | Good | Careful |
|---|---|---|
| The SQL statements | Small | functions such as `RAND()` or `UUID()` can give a different answer on each copy |
| The storage engine's own log | Exact | Leader and follower usually need the same major version |
| Changed rows (a **logical** log) | Versions may differ, so you can upgrade without stopping | A large update sends many rows |

Other systems can read the logical log too. That is how [change data capture](../4-advanced/20-batch-and-streams.md) works.

### Adding a follower without stopping

Take a snapshot and note its exact position in the log. Copy it to the new machine. Then ask the leader for everything after that position, until it has caught up. Restoring a broken follower works the same way.

### Failover

1. Detect that the leader is dead, usually by timeout. "Dead" and "slow" look the same.
2. Choose the most up-to-date follower.
3. Redirect clients.
4. Make sure the old leader **stays** demoted.

Step 4 fails as **split brain**: two leaders both accept writes and the data diverges. Protection comes from majority voting, and **fencing**, where each leader has a rising number and storage rejects anything with an older one.

GitHub's [2018 incident](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) is a good study. A 43-second network break triggered a cross-country failover. Service was degraded for just over 24 hours, and some writes still had to be reconciled afterwards.

## Multiple leaders

Several nodes accept writes, typically one per region. Writes are fast everywhere, and regions survive separation. The cost is **conflicts**: two people change the same record in two places.

- **Avoid:** route each record to one home region. The best option when possible.
- **Last write wins:** keep the latest timestamp. Simple, and silently throws data away. Clocks are not exact either.
- **Merge:** application rules, or **CRDTs**, data types designed so that merging always gives the same result.

## Leaderless

Clients write to several nodes and read from several. Cassandra and the original [Dynamo paper](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) work this way.

With **N** copies, **W** confirmations to write and **R** to read:

> If W + R > N, every read set overlaps every write set.

With N=3, W=2, R=2, at least one node you read has the latest confirmed write, and either operation survives one failure.

This overlap is **not** the same as strong consistency. Concurrent writes, partly failed writes, and sloppy quorums (writing to stand-in nodes) can still give surprising results.

Copies are repaired by:
- **Read repair:** a read that finds an old copy updates it.
- **Hinted handoff:** a neighbour holds writes for a node that is down.
- **Anti-entropy:** background comparison using **Merkle trees**, which find differences without comparing everything.

## Comparison

| | Single leader | Multi-leader | Leaderless |
|---|---|---|---|
| Write conflicts | No | Yes | Yes |
| Write availability | Pauses during failover | High | High |
| Simplicity | Best | Hard | Medium |
| Use for | Most systems | Multi-region, offline apps | Very high availability and write volume |

## Check yourself

1. N=5, W=3. What R guarantees overlap, and how many failures can writes survive?
2. Do read replicas help a write-heavy system?
3. Why can a 10-second failover timeout be better than 1 second?

<details><summary>Answers</summary>

1. R=3. Writes survive two nodes down.
2. No. Every replica must apply every write. You need sharding, batching or fewer writes.
3. Short timeouts treat a brief pause as death and cause needless, risky failovers.

</details>

**Next:** [12. Sharding](12-sharding.md)

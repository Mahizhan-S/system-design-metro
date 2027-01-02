# Design a distributed key-value store

**Difficulty:** hard. **The hard part:** staying available and sensible while machines fail.

This combines [Replication](../3-distributed-systems/11-replication.md), [Sharding](../3-distributed-systems/12-sharding.md), [Consistency and consensus](../3-distributed-systems/13-consistency-and-consensus.md) and [Inside storage engines](../4-advanced/19-storage-engines.md), following the [Dynamo paper](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf).

## Requirements

**Functional**

- A program can save a value under a key with `put(key, value)`, and read it with `get(key)`.
- The caller can choose how careful each read and write is.

**Non-functional**

- Reads and writes answer in under 10 ms at p99 inside one region.
- Writing continues when one machine, or a whole zone, is down.
- A read may sometimes return an older value, unless the caller asks for more care.
- Assumed: 200 TB of data, 500,000 operations a second, values up to 1 MB but mostly about 1 KB.

**Out of scope:** searching by anything except the key, and transactions over several keys.

## Estimates

200 TB × 3 copies = 600 TB. With 4 TB on each machine, that is 150 machines. 500,000 operations a second, each touching up to 3 copies, is 1.5 million a second, or 10,000 on each machine. **Therefore:** the amount of data decides the number of machines. One of 150 machines is broken quite often, so failure is a normal day.

## Design

| Problem | Technique |
|---|---|
| Where does a key live? | Consistent hashing with virtual nodes |
| Surviving failures | N = 3 copies in different zones |
| Adjusting consistency | Quorums R and W |
| Concurrent writes | Version vectors, or last write wins |
| A node is briefly down | Hinted handoff |
| A node was down for long | Merkle tree comparison |
| Who is alive? | Gossip |
| Storing on disk | LSM tree |

**Write:** any node can coordinate. It sends the write to the 3 nodes that own the key, and answers once W confirm. If an owner is down, the next healthy node on the ring takes its place and may count towards W (a **sloppy quorum**). This keeps writes working.

**Read:** ask the owners, wait for R, return the newest, and repair any that are behind. If two versions are concurrent, neither is newest: return both, or let the last write win.

## Deep dives

**Choosing R and W** with N = 3:

| R | W | Behaviour |
|---|---|---|
| 1 | 1 | Fastest. May read old data |
| 2 | 2 | Overlap. Survives one failure |
| 1 | 3 | Fast reads. One dead node blocks writes |

The overlap is certain only when the real owners answer. With stand-in nodes, a read can miss the newest write for a while. That is the price of "always writable".

**Conflicts.** A network split lets two clients change the same cart. Version vectors reveal that neither came first. Dynamo returned both and let the shop merge them, so nothing added was lost, though deleted items could reappear. Last write wins is simpler and drops one.

**Gossip.** Each second, every node swaps what it knows with a random other node. News reaches all of them in a few rounds, and that number grows only with the logarithm of the cluster size. There is no central registry. A node is *suspected* before being declared dead.

**Hot keys.** Hashing does not help one popular key. Cache it in front.

## The alternative

If you need strong consistency, give each shard a Raft group with a leader. You lose some availability during elections and gain simple semantics. Most application developers are happier with this. Say which you chose and why.

## Push further

How would you add range queries? What changes about hashing?

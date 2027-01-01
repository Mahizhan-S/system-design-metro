# Design a distributed key-value store

**Difficulty:** hard. **The hard part:** staying available and sensible while machines fail.

This combines chapters 11, 12, 13 and 19, following the [Dynamo paper](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf).

## Requirements

`put(key, value)` and `get(key)`, values up to 1 MB, hundreds of terabytes, low latency, always writable, adjustable consistency.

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

**Write:** any node can coordinate. It sends the write to the 3 nodes that own the key, and answers once W confirm.

**Read:** ask the owners, wait for R, return the newest, and repair any that are behind.

## Deep dives

**Choosing R and W** with N = 3:

| R | W | Behaviour |
|---|---|---|
| 1 | 1 | Fastest. May read old data |
| 2 | 2 | Overlap. Survives one failure |
| 1 | 3 | Fast reads. One dead node blocks writes |

**Conflicts.** A network split lets two clients change the same cart. Version vectors reveal that neither came first. Dynamo returned both and let the shop merge them, so nothing added was lost, though deleted items could reappear. Last write wins is simpler and drops one.

**Gossip.** Each second, every node swaps what it knows with a random other node. News reaches all of them in about log(N) rounds with no central registry. A node is *suspected* before being declared dead.

**Hot keys.** Hashing does not help one popular key. Cache it in front.

## The alternative

If you need strong consistency, give each shard a Raft group with a leader. You lose some availability during elections and gain simple semantics. Most application developers are happier with this. Say which you chose and why.

## Push further

How would you add range queries? What changes about hashing?

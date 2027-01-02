# 13. Consistency and consensus

**Level:** advanced. **Needs:** [Replication](11-replication.md) and [Sharding](12-sharding.md). Expect to read this twice.

## What makes distributed systems different

1. **Messages can be lost, delayed or repeated.**
2. **Clocks disagree,** and can jump.
3. **Processes pause,** for garbage collection or a virtual machine move, and do not know they did.
4. **Partial failure:** some of it works and some does not, and no one can be sure which.

If you send a request and hear nothing, you cannot tell whether the request was lost, the server crashed, or the reply was lost. Everything here follows from that.

## Consistency models

From strongest to weakest:

| Model | Promise | Example need |
|---|---|---|
| Linearizable | Acts like one copy. Once a write finishes, everyone sees it | Locks, unique usernames |
| Sequential | Everyone sees the same order, perhaps late | Replicated logs |
| Causal | If A led to B, everyone sees A before B | Comments and replies |
| Read-your-writes | You see your own changes | Profile edits |
| Eventual | Copies agree once writes stop | Like counts |

Ask for each **operation**, not for the whole system. A shop can use eventual consistency for reviews and linearizable stock updates.

**Linearizable and serializable are different.** Linearizability concerns single objects and real time. Serializability concerns whole transactions behaving as if run one by one. Having both is called strict serializability. [Peter Bailis explains it well](https://www.bailis.org/blog/linearizability-versus-serializability/), and [Jepsen has a map of all the models](https://jepsen.io/consistency).

## CAP, stated properly

When a network **partition** separates your nodes, each operation must choose:

- **Consistency (linearizability):** refuse to answer rather than risk being wrong.
- **Availability:** answer, perhaps with old data.

What people get wrong:

- It is not "pick two of three". Partitions happen whether you like it or not. The choice is C or A **during** one.
- CAP's "availability" means every non-failed node answers. It is not the same as 99.99% uptime.
- "CA" is not a real option for a distributed system.

**PACELC** adds the everyday case: if Partitioned, choose A or C. **E**lse, choose **L**atency or **C**onsistency. Even on a healthy network, asking other nodes takes time. [Daniel Abadi's original post](https://dbmsmusings.blogspot.com/2010/04/problems-with-cap-and-yahoos-little.html) is short.

## Time and order

Do not order events across machines by wall clock. NTP typically keeps machines within milliseconds, but errors can be much larger.

- **Lamport clocks:** a counter that increases and travels with messages. If A caused B, then A's number is smaller. The reverse does not hold.
- **Vector clocks:** one counter per node. They can tell whether two events were ordered or **concurrent**, which reveals conflicts.
- **Hybrid logical clocks:** near real time, and respect causality. Used by CockroachDB.
- **TrueTime:** Google's Spanner knows its clock's error range, and waits out the uncertainty before committing.

## Consensus

Consensus lets nodes agree on a value even when some fail. It is the basis of leader election, locks, configuration and replicated databases.

It needs a **majority**, so that any two decisions share at least one node:

| Nodes | Majority | Failures survived |
|---|---|---|
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |

Four nodes are no safer than three, so use odd numbers.

### Raft

1. Each node is a follower, candidate or leader. Time is divided into numbered **terms**.
2. Followers that hear no heartbeat wait a random time, then start an election. Each node votes once per term. A majority wins.
3. A node refuses to vote for a candidate whose log is behind its own. So the winner has every committed entry.
4. The leader appends each command to its log and sends it to followers. Once a majority has stored an entry from the leader's current term, it is **committed**.
5. An old leader that returns sees a higher term and steps down.

```text
Client -> Leader: set x=5
Leader -> Followers: append entry #42
2 of 3 have stored it -> committed -> reply to client
```

Watch the animation at [raft.github.io](https://raft.github.io/), then read the [paper](https://raft.github.io/raft.pdf). It was written to be understandable.

**Paxos** solves the same problem and came first. ZooKeeper uses a related protocol called Zab. In practice, do not write your own: use etcd, ZooKeeper or Consul.

Consensus costs at least one majority round trip per write (batched), and the leader limits throughput. Use it for small, critical data. For large data, run many groups, one per shard, as Spanner and CockroachDB do.

## Distributed locks

```text
1. Client A takes the lock with a 30 s lease
2. A pauses for 40 s
3. The lease ends and B takes the lock
4. A wakes up, believes it holds the lock, and writes. Corruption.
```

No timeout value fixes this. The fix is a **fencing token**: the lock service gives a rising number with each grant, and the storage rejects writes with an older one.

Ask what the lock is for:
- **Efficiency** (avoid doing work twice): a simple Redis lock is fine.
- **Correctness** (twice would corrupt data): use fencing, or avoid the lock with a database constraint.

Read [Kleppmann on distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html).

## Check yourself

1. A 5-node cluster splits 3 and 2. What can each side do?
2. Classify: seat booking, view counter, feature flags, chat order.
3. Why does a node that believes it is the leader still need to check?

<details><summary>Answers</summary>

1. The side with 3 continues. The side with 2 cannot commit writes or serve linearizable reads.
2. Seat booking: linearizable. Counter: eventual. Flags: eventual, with bounded delay. Chat: causal, or one order per conversation.
3. It may have been replaced while paused or cut off. It must confirm with a majority, or hold a valid lease, before answering a linearizable read.

</details>

**Go deeper (free):** [Kleppmann's Cambridge notes](https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf) and [lectures](https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB)

**Next:** [Which came first?](13b-putting-events-in-order.md)

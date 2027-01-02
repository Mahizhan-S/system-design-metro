# Design a distributed message queue

**Difficulty:** hard. **The hard part:** promising that a message is safe, and meaning it.

Read [Queues and streams](../2-building-blocks/09-queues-and-streams.md) first. Here you build what it uses.

## Requirements

**Functional**

- A publisher can send a message to a **topic**.
- Several **subscriptions** can each receive every message (fan-out).
- A reader that crashed can continue where it stopped.

**Non-functional**

- **An accepted message is never lost,** even if a whole zone fails. Each is delivered at least once.
- Messages with the same key stay in order, and are kept for 7 days.
- Accepting takes under 20 ms at p99. 99.99%.
- Assumed: 1 million messages a second, 1 KB each.

**Out of scope:** delivering exactly once to other systems, and order over the whole topic.

## Estimates

1 GB/s arriving. Seven days is 605 TB, and with 3 copies about 1.8 PB. Writing needs 3 GB/s including copies, so perhaps 15 to 20 machines at 200 MB/s each. Storing needs about 90 machines with 20 TB each. **Therefore:** storage decides the size, not speed, so consider moving older data to object storage.

## Design

```text
Publishers --> Brokers (partition leaders) --copies--> other brokers
                     |
                     +--> consumers, one position per subscription
                     |
Control plane (small Raft group): topics, partitions, who leads what
```

Keep the two planes apart. The **data plane** moves messages and must be fast. The **control plane** decides who is responsible for what, and is rarely busy.

## Deep dives

**Storage: a log or a table?**

| | Table, a row per message | Append-only log |
|---|---|---|
| Write | Insert, index, later delete | Append to the end of a file |
| Remember progress | A status per message | One number per subscription |
| Skip or delay one message | Easy | Hard |
| Throughput | Moderate | Very high |

For this volume, choose the log. Cut it into segment files of about 1 GB, and delete whole old segments instead of single messages. Reading the newest data usually comes straight from memory, as the operating system keeps recent file pages there. This is Kafka's approach. A task queue such as SQS tracks each message, which suits jobs better.

**When do you say "got it"?**

| Acknowledge after | Speed | Risk |
|---|---|---|
| Leader has it | Fastest | Lost if the leader dies |
| A majority has it | One more network trip inside the region | Survives one failure of three |
| All copies have it | As slow as the slowest | One slow machine stops everything |

**Choice:** majority, with the copies in different **zones**. Putting them in different regions would add tens of milliseconds to each write. For a regional disaster, copy asynchronously and accept losing the last moments.

**The acknowledgement can get lost too.** Then the publisher sends again, and there are two. Give each publisher an ID and its messages a sequence number, and the broker can drop the repeat.

**Progress.** Each subscription stores a position per partition. Payment processing and fraud detection read the same messages at their own speeds, and neither knows about the other. The store of positions can itself be a topic.

**Push or pull?**

| | Pull | Push |
|---|---|---|
| Who sets the pace | The consumer | The broker |
| Overload | The consumer just asks less often | The broker must slow down |
| Empty queue | Wasted requests, solved by **long polling** | Nothing happens |
| Best for | High volume, batches | Few messages, webhooks |

**Choice:** pull with long polling: the request waits until there is data, or a timeout. Little delay, and no flood.

**Consumer dies.** Its partitions go to others in the group, which continue from the last saved position. Messages handled since then are delivered again. That is at-least-once, so [consumers must be idempotent](../3-distributed-systems/14-transactions-and-idempotency.md).

**Broker dies.** The control plane picks a new leader from copies that are fully up to date. If none is left, choose: wait (safe) or accept an older copy (available, but loses messages). Make this an explicit setting, and default to safe.

**One huge topic.** Divide it into partitions by key. Order holds within a partition only, and one very popular key still goes to a single leader, and can overload it.

**Noisy neighbours.** One team replaying a week of history can use up the disks' reading speed, and slow everyone else. Set limits per client.

## Metrics

Age of the oldest unread message per subscription, copies that are behind, disk space left, publish latency at p99.

## Push further

How would you add "deliver this in 2 hours" to a log?

> Topic and outline inspired by NeetCode's "Design a Distributed Message Queue" lesson. The design and wording here are my own.

# Kafka in practice

**Level:** intermediate. Beginners can skip this one and come back. **Needs:** [Queues and streams](09-queues-and-streams.md).

You know the five ideas: topic, partition, key, group and offset. This lesson is about what you meet when you really run it.

## The machines

A Kafka **cluster** is a group of servers called **brokers**. Every partition has one **leader** and some **followers** on other brokers. Writes go to the leader, and the followers copy it.

The copies that keep up are called **in-sync replicas**. A follower that falls behind for more than 30 seconds (the default) leaves that list until it catches up.

## When is a message safe?

The sender chooses how long to wait:

| Setting | The sender waits for | Risk |
|---|---|---|
| `acks=0` | Nothing | Lost without anyone noticing |
| `acks=1` | The leader | Lost if the leader dies before the others copy it |
| `acks=all` | Every replica that is **in sync right now** | See the trap below |

**The trap:** if the followers have fallen behind, "every replica in sync" can mean only the leader. A second setting, `min.insync.replicas`, says how many there must be, and its default is **1**.

The usual safe recipe is **3 copies, at least 2 in sync, `acks=all`**. One broker can fail and nothing stops. If two fail, Kafka refuses new messages instead of risking them.

## Reading without losing work

A consumer saves its **offset**: "I have read up to here". When you save it decides what a crash does.

| Save the offset | After a crash |
|---|---|
| Before the work | That work is lost (at most once) |
| After the work | That work is done again (at least once) |

Choose the second, and make the work safe to repeat. Many clients save offsets automatically every few seconds, so find out when yours does.

**Lag** is the distance between the newest message and your offset. Growing lag is the first sign of trouble, so put an alert on it.

## When consumers come and go

If a consumer joins, leaves, or takes too long over one batch, Kafka gives its partitions to others. This is a **rebalance**. Work whose offset was not saved is done again by the new owner.

Too many rebalances mean little real work. Common reasons are slow batches and restarting everything at once. Kafka 4 has a newer, gentler way of doing this, but check whether your client has it switched on.

## How long are messages kept?

Reading does not remove a message. Time does: **7 days** by default, whether anyone has read it or not. A service that is switched off for 8 days has lost a day.

The other choice is **compaction**: keep at least the newest message for each key. That suits "the current state", such as each customer's latest address. To delete a key, send it an empty message (a **tombstone**).

## How many partitions?

Partitions limit how many consumers can work at once. Estimate:

> 6,000 messages a second. Each takes 10 ms, one at a time, so one consumer does 100 a second. You need **60** partitions, plus some room to grow.

Working in batches brings that number down a lot, so measure first. Adding partitions later is easy, but it changes which key goes where, so the order within a key breaks at that moment.

## Agree on the format

Ten teams read your messages, and one day you rename a field. A **schema registry** stores the format of every version and refuses a change that would break readers. In [Changing data without breaking it](10b-changing-data-safely.md) you see which changes are safe.

With its usual "backward" rule, new readers can read old messages. So **update the readers first**, then the senders.

## When not to use Kafka

- A few jobs a minute. A database table or a simple queue is enough.
- Each job needs its own delay or priority. RabbitMQ or SQS fits better.
- You need an answer now. Call the service.
- Nobody has time to look after it. Then at least use a managed one.

It fits when many teams need the same events, when you want to read old events again, or when the volume is very high.

## Common mistakes

- "Messages are in order." Only within one partition.
- "More consumers are always faster." Not beyond the number of partitions.
- "Exactly once" for the outside world. Kafka can promise it from Kafka to Kafka. Your email provider knows nothing about that.
- "`acks=all` means all three copies." It means all that are in sync.

## Check yourself

1. Three copies, at least two in sync, `acks=all`. Two of the three brokers die. What happens?
2. A consumer saves its offset first, then crashes before doing the work. What is lost?
3. Your service was off for 8 days with the default settings. What now?

<details><summary>Answers</summary>

1. New messages are refused. Acknowledged messages are still on the remaining copy, because it was in sync.
2. That work. Nobody will do it again. This is "at most once".
3. The oldest day is gone. Rebuild from the source database, then add an alert on lag.

</details>

**Go deeper (free):** Kafka's own [design chapter](https://kafka.apache.org/documentation/#design) is clear and worth an hour. Then build it: [Design a distributed message queue](../5-case-studies/19-message-queue.md).

**Next:** [10. Files and search](10-files-and-search.md)

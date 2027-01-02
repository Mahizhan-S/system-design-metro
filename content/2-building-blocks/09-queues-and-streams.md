# 09. Queues and streams

**Level:** intermediate. **Needs:** [What system design is](../1-foundations/01-what-is-system-design.md).

## Why put something in between

Without a queue, a signup that sends an email, creates a CRM record and resizes a photo is as slow as the sum of them, and fails if any one fails.

```text
Before: User -> App -> Email -> CRM -> Resize -> reply      (slow, fragile)
After:  User -> App -> reply                                (fast)
                 |
                 +--> [queue] --> workers do the rest
```

The app waits until the queue has confirmed the message, and only then replies. Otherwise a crash could lose the work.

A queue gives you **decoupling**, **smoothing** (a spike waits rather than crashing you) and **retries**. It costs you delay, harder debugging, and a user interface that must show "in progress".

A queue does not add capacity. If work arrives faster than it is processed **on average**, the queue grows forever. It only absorbs temporary peaks.

## Queue and log

| | Message queue (RabbitMQ, SQS) | Event log (Kafka, Kinesis, Pulsar) |
|---|---|---|
| A message is | A task, removed when done | A fact, kept for days or forever |
| Consumers | Compete for messages | Each group reads everything at its own position |
| Replay | No | Yes: move the position back |
| Order | Limited or optional | Guaranteed within a partition |
| Good for | Jobs: send email, resize image | Events many systems need, analytics, copying every change out of a database (CDC) |

Ask: is this a **command** for one worker, or an **event** that several teams may care about?

## Kafka in five ideas

1. A **topic** is split into **partitions**, each an append-only file.
2. Messages with the same **key** go to the same partition, so they stay in order.
3. Within a **consumer group**, each partition is read by one consumer. So partitions limit parallelism: 12 partitions means at most 12 useful consumers. (Kafka 4.2 and later also offer "share groups", which work more like a queue. They do not have this limit, but they do not keep the order.)
4. Each group stores its **offset**, its position in each partition.
5. Partitions are copied to several brokers. With `acks=all` and a minimum of in-sync replicas, an acknowledged message survives a broker failure.

Choosing the key: `user_id` keeps each user's events in order. A key that is too popular creates a hot partition. Changing the number of partitions changes which key goes where, so plan some room.

Replicas, lag, rebalancing, and when Kafka is the wrong tool: [Kafka in practice](09b-kafka-in-practice.md).

## Delivery guarantees

- **At most once:** may be lost, never repeated. Acknowledge, then process.
- **At least once:** never lost, may repeat. Process, then acknowledge. **The normal choice.**
- **Exactly once:** the message may still be *delivered* more than once, but its *effect* happens once.

Why repeats are unavoidable: a worker finishes, then crashes before acknowledging. The queue cannot tell this from a worker that never finished, so it must send the message again.

So make consumers **idempotent**:

```sql
BEGIN;
INSERT INTO processed_messages (message_id) VALUES (:id) ON CONFLICT DO NOTHING;
-- if no row was inserted, it is a duplicate: stop here
UPDATE accounts SET points = points + 10 WHERE id = :account;
COMMIT;
```

Kafka's "exactly once" covers reading from Kafka and writing back to Kafka. It does not stop your consumer charging a card twice.

## Handling failure

- Retry with growing delays plus randomness.
- After N attempts, move it to a **dead-letter queue**, so one bad ("poison") message does not block the rest.
- Alert on the dead-letter queue. One that nobody watches is a slow way to lose data.
- With SQS-style visibility timeouts, set the timeout longer than the job takes, or two workers will do the same job.

## Backpressure

When consumers fall behind: add consumers, slow the producers, drop low-value work, or reject new work early. An unlimited queue hides the problem until every item in it is hours old and worthless.

Monitor the **age of the oldest message**. It means more than the count.

## Check yourself

1. A topic has 6 partitions and you run 10 consumers in a group. What happens?
2. "Order created" and "order cancelled" arrive reversed. How can you prevent or survive it?
3. When is a queue the wrong answer?

<details><summary>Answers</summary>

1. Six work, four are idle.
2. Use `order_id` as the key so both go to one partition. Also carry a version number and ignore older versions.
3. When the user needs the result now, or when consumers are permanently slower than producers.

</details>

**Go deeper (free):** [Kafka documentation](https://kafka.apache.org/documentation/), and the essay "The Log" by Jay Kreps (search the title)

**Next:** [Kafka in practice](09b-kafka-in-practice.md)

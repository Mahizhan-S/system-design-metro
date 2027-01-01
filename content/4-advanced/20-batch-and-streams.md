# 20. Batch and stream processing

**Level:** advanced. **Needs:** chapter 09.

- **Batch:** process a finished pile of data. "Yesterday's revenue." High throughput, hours of delay.
- **Stream:** process events as they arrive, without end. "Fraud in the last minute." Low delay, harder to get right.

Between them is the **micro-batch**: a small batch job every few seconds. It is simpler than true streaming, and often fast enough. Ask how late the answer may be before choosing the harder tool.

## MapReduce, the idea that started it

To count words across 1,000 machines:

1. **Map:** each machine turns its text into `(word, 1)` pairs.
2. **Shuffle:** all pairs for the same word move to the same machine.
3. **Reduce:** each machine adds up its words.

The shuffle is the expensive part, because it crosses the network. Spark keeps the idea, holds more in memory and plans whole chains of steps. The [original paper](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/) is very readable.

**Skew:** if one key is 30% of the data, one machine does 30% of the work while the rest wait. Split the hot key with a random suffix, combine partly, then merge. If one side of a join is small, send a copy to every machine and avoid the shuffle.

Batch jobs should be **repeatable**: same input, same output, written to a new location and switched in one step. Then a failed run is fixed by running it again.

## Streams: two kinds of time

- **Event time:** when it happened.
- **Processing time:** when you saw it.

A phone in a tunnel sends events ten minutes late. Counting by processing time puts them in the wrong minute.

### Windows

| Window | Meaning | Example |
|---|---|---|
| Tumbling | Fixed, no overlap | Sales per minute |
| Sliding / hopping | Fixed size, overlapping | Last 5 minutes, updated each minute |
| Session | Ends after inactivity | One visit to a site |

### Watermarks

When can you close the 12:00 window? A **watermark** is the system's estimate that events up to some time have all arrived. Close too early and you miss late events. Too late and results are delayed. Choose an allowed lateness, then either drop, correct or divert anything later.

### State and failure

Counting needs memory. Engines such as Flink keep **state** next to the computation and save consistent **checkpoints**. After a crash, they restore the checkpoint and replay the log from that position. The result is exactly-once effects on their own state. Writes to the outside still need to be idempotent or transactional.

## Lambda and Kappa

- **Lambda:** run a fast approximate stream beside a slow exact batch. Two codebases must agree.
- **Kappa:** use only the stream. To recompute, replay the log through new code.

Prefer Kappa if the log is kept long enough. Keep raw events in cheap storage either way. They are your way out of any bug.

## Change data capture

Databases already have a log of every change. **CDC** reads it and publishes events, so search indexes, caches and warehouses stay current without dual writes.

```text
PostgreSQL --log--> Debezium --> Kafka --> search index
                                      +--> cache
                                      +--> warehouse
```

The database is the source, and everything else is a **derived view** that can be rebuilt. This is among the most useful ideas in modern data architecture.

## Check yourself

1. A dashboard shows a dip every time the mobile network fails, then never corrects. Why?
2. Your nightly job fails at 80%. What design makes this harmless?
3. Batch or stream: monthly invoices, card fraud, recommendation model training?

<details><summary>Answers</summary>

1. It uses processing time, or drops late events. Use event time with allowed lateness and corrections.
2. Write to a temporary location and publish with one atomic switch, so rerunning is safe.
3. Batch, stream, batch (perhaps with streamed features).

</details>

**Next:** [21. Going global](21-going-global.md)

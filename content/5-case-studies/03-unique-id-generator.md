# Design a unique ID generator

**Difficulty:** easy to medium. **The hard part:** uniqueness without asking a central authority each time.

## Requirements

Unique across all machines, 64 bits, roughly ordered by time, 100,000 per second, no single point of failure.

## Options

| Option | Size | Ordered | Trade-off |
|---|---|---|---|
| Database auto-increment | 64 bit | Yes | One machine, a bottleneck |
| UUIDv4 | 128 bit | No | No coordination, but scatters index inserts |
| UUIDv7 | 128 bit | By time | No coordination. Excellent default if 128 bits is fine |
| Ranges from a central server | 64 bit | Roughly | Simple. Unused numbers leave gaps |
| Snowflake | 64 bit | By time | Needs machine numbers and sane clocks |

## Snowflake

```text
| 1 bit unused | 41 bits: milliseconds | 10 bits: machine | 12 bits: sequence |
```

- 41 bits of milliseconds last about 69 years from an epoch you choose.
- 10 bits allow 1,024 machines.
- 12 bits allow 4,096 IDs per millisecond per machine, about 4 million a second.

## Deep dives

**Clock goes backwards.** Time correction could produce a repeat. Remember the last timestamp. For a small step back, wait. For a large one, refuse and alert.

**Machine numbers.** Two machines with the same number will collide. Assign them through etcd or ZooKeeper with a lease, and stop issuing IDs if the lease is lost. Store the last used time beside the number. A machine that takes the number waits until its own clock is past that time.

**Ordering.** IDs from different machines within the same few milliseconds may be out of order. That is fine for sorting a feed, and not for proving which came first.

**Leaking.** Time-based IDs reveal creation time, and sequences reveal your volume. Use a separate random public ID if it matters.

**JavaScript.** Numbers above 2⁵³ lose precision, so send 64-bit IDs as strings in JSON.

## Push further

You need gapless invoice numbers by law. Why does none of this work, and what would?

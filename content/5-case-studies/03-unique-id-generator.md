# Design a unique ID generator

**Difficulty:** easy to medium. **The hard part:** uniqueness without asking a central authority each time.

## Requirements

**Functional**

- A program can ask for a new ID, and gets one that nobody else has or will get.

**Non-functional**

- IDs fit in 64 bits and are roughly in order of time.
- 100,000 a second in total, each in under 1 ms.
- No single point of failure: if one machine dies, the others continue.

**Out of scope:** IDs that are impossible to guess, and numbers without gaps.

## Estimates

100,000 a second is 100 in each millisecond, over all machines. In 10 years that is about 32 trillion IDs, and 64 bits hold far more. **Therefore:** the size is no problem. The work is to agree without talking.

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

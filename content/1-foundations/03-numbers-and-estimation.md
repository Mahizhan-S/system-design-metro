# 03. Numbers and estimation

**Level:** beginner. **Needs:** [What system design is](01-what-is-system-design.md).

Estimates exist to change decisions. "Does this fit on one machine?" matters. Whether the answer is 4,200 or 4,700 requests per second usually does not.

## Latency: orders of magnitude

Learn the ratios. Exact values vary by hardware.

| Operation | Rough time | If memory took 1 second |
|---|---|---|
| CPU cache (L1) | 1 ns | 0.01 s |
| Main memory | 100 ns | 1 s |
| NVMe SSD random read | 20 to 150 µs | 3 to 25 min |
| Round trip inside a datacenter | 500 µs or less | 1.4 hours |
| Hard disk seek | 5 to 10 ms | 14 to 28 hours |
| Round trip, California to Netherlands | 150 ms | 17 days |

What follows from the table:

- Memory is hundreds of times faster than SSD, so caches work.
- A network hop often costs more than the SSD read behind it, so 50 small calls in a loop are slow (the "N+1" problem).
- Crossing an ocean dominates everything else, so avoid doing it on the request path.

The popular list is [this gist](https://gist.github.com/jboner/2841832). It dates from around 2012, so treat its disk figures as old.

## Latency percentiles

Averages hide pain. If 99 requests take 10 ms and one takes 5 s, the average is about 60 ms, which describes nobody.

- **p50:** half of requests are faster. The typical experience.
- **p99:** 99% are faster. One in a hundred is worse.

Percentiles matter more as you fan out. If a page calls 100 services and each is slow 1% of the time, the chance that at least one is slow is 1 − 0.99^100 ≈ 63%. Rare slowness becomes the normal experience. This is the subject of [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/).

Do not average percentiles from several servers. Combine the histograms, then compute. [How slow is slow?](03b-measuring-speed.md) explains all of this step by step.

## Numbers to memorise

| Fact | Value |
|---|---|
| Seconds in a day | 86,400, round to 100,000 |
| 1 million per day | about 12 per second |
| 1 billion per day | about 12,000 per second |
| Peak against average | assume 2x to 5x |
| 1 KB x 1 million | 1 GB |
| 1 KB x 1 billion | 1 TB |
| 1 MB x 1 million | 1 TB |

Typical sizes: a UUID is 16 bytes, a short text post about 300 bytes to 1 KB with metadata, a compressed phone photo 2 to 4 MB, and a minute of 1080p video roughly 30 to 60 MB.

Rough capacity of **one** well-configured machine, for starting a discussion only:

| Component | Rough capacity |
|---|---|
| App server doing simple I/O work | 1,000 to 10,000 requests/s |
| PostgreSQL or MySQL, simple indexed reads | 10,000+ queries/s |
| PostgreSQL or MySQL, durable writes | thousands of transactions/s |
| Redis | 100,000+ operations/s |
| Kafka broker | hundreds of MB/s |

Your workload can differ by 10x, so measure before you commit.

## Availability

| Target | Downtime per year | Per 30-day month |
|---|---|---|
| 99% | 3.65 days | 7.2 hours |
| 99.9% | 8.8 hours | 43 minutes |
| 99.99% | 53 minutes | 4.3 minutes |
| 99.999% | 5.3 minutes | 26 seconds |

- **In series** (all must work): multiply. Five services at 99.9% give 0.999^5 ≈ 99.5%.
- **In parallel** (any one is enough): multiply the failure rates. Two independent copies at 99% give 1 − 0.01² = 99.99%.

The word "independent" does the heavy lifting. Two servers on the same power supply, or running the same bad deploy, fail together.

## Little's Law

> items in the system = arrival rate × time each spends there

At 2,000 requests/s and 50 ms each, 100 requests are in flight at once. If the database slows and each now takes 500 ms, that becomes 1,000. If you have 200 threads, you are down. This is how **slow** dependencies cause outages more often than dead ones.

## Worked example: a Twitter-like service

Assume 200 million daily users, each posting 2 short posts and reading 50 posts.

**Writes:** 200M × 2 = 400M/day ÷ 86,400 ≈ 4,600/s. Peak at 3x: about 14,000/s.

**Reads:** 200M × 50 = 10B/day ≈ 116,000/s. Peak: about 350,000/s.

**Ratio:** 25 reads per write, so optimise for reads.

**Storage:** 400M × 1 KB = 400 GB/day ≈ 146 TB/year. With 3 copies, about 440 TB/year.

**Media:** if 10% of posts have an image, resized to 1 MB, 40M × 1 MB = 40 TB/day. Media outweighs text by 100x.

**Cache:** keep the last 2 days of posts in memory: 800 GB, or a handful of large cache machines.

Now the decisions:

- 14,000 writes/s and 146 TB/year exceed a comfortable single database, so **shard**.
- 350,000 reads/s needs **caching and precomputed feeds**.
- 40 TB/day of media goes to **object storage and a CDN**, never the database.

An estimate that does not end in "therefore" was wasted time.

## Check yourself

1. A URL shortener creates 100M links a month at 500 bytes each. Writes per second, and storage over 5 years?
2. Your API depends on 3 services at 99.95% each. What is the best availability you can offer?
3. Traffic is 500/s, and latency goes from 100 ms to 2 s. How many requests are in flight before and after?

<details><summary>Answers</summary>

1. 100M ÷ 2.6M seconds ≈ 39/s. 6 billion links × 500 B = 3 TB. One database handles it easily.
2. 0.9995³ ≈ 99.85%, unless you can degrade gracefully when one is down.
3. 50, then 1,000.

</details>

**Next:** [How slow is slow?](03b-measuring-speed.md)

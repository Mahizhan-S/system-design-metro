# Build it yourself

Reading gives you recognition. Building gives you understanding. Use any language. Each lab ends with something to break.

## Level 1: a weekend each

1. **URL shortener.** API, database, unique codes. Then add a cache and measure latency before and after with a load tool such as k6. *Break it:* stop the cache under load.
2. **Rate limiter.** Token bucket in memory, then in Redis with a Lua script. *Break it:* run two copies without the script and show that the limit is exceeded.
3. **LRU cache** from scratch, with TTL. *Break it:* let 100 threads request the same expired key, then fix the stampede.
4. **Index experiment.** Load 10 million rows in PostgreSQL. Compare `EXPLAIN ANALYZE` with no index, a single-column index and a composite index, in both column orders.

## Level 2: one to two weeks each

5. **Reliable job queue** on PostgreSQL with `FOR UPDATE SKIP LOCKED`, retries and a dead-letter table. *Break it:* kill workers in the middle of jobs.
6. **Outbox.** Orders plus events to Kafka, with an idempotent consumer. *Break it:* kill the publisher after it sends and before it records. Check that nothing is lost or counted twice.
7. **Chat** over WebSockets with two gateway servers and resuming from the last message. *Break it:* kill one gateway mid-conversation.
8. **Observability.** Add traces, metrics and a dashboard to any of these. Define one SLO.

## Level 3: a month or more

9. **LSM storage engine.** Log, memtable, sorted files, Bloom filter, compaction. *Break it:* `kill -9` during writes, then check every acknowledged write.
10. **Distributed systems challenges.** [Gossip Glomers](https://fly.io/dist-sys/) from Fly.io, with automatic checking under network failures. Free and excellent.
11. **Raft.** The [MIT 6.5840 labs](https://pdos.csail.mit.edu/6.824/labs/lab-raft1.html). Hard, and worth more than any book.
12. **RAG system** over your own notes, with hybrid search and an evaluation set of 50 questions.

## For your portfolio

For each lab, write one page: the problem, a diagram, the choice you made and the alternative you rejected, measured numbers, and what happened when you broke it. This impresses employers more than a certificate.

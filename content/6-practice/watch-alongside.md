# Watch alongside

Some ideas land better when someone draws them. NeetCode's two video courses, *System Design for Beginners* and *System Design Interview*, fit this map well. They are paid, and are **not** included here. If you have access, this is which video goes with which station. See [NeetCode](https://neetcode.io/courses).

Good order: step through the animated diagram, watch the video, then read the lesson and answer its questions.

## System Design for Beginners

| Video | Station | Look out for |
|---|---|---|
| 00 Computer Architecture | [Inside one computer](../1-foundations/01b-inside-one-computer.md) | Why a cache helps at all |
| 01 Application Architecture | [What system design is](../1-foundations/01-what-is-system-design.md) | Logs, metrics and alerts as part of the design |
| 02 Design Requirements | [Numbers and estimation](../1-foundations/03-numbers-and-estimation.md), [Production](../3-distributed-systems/17-running-in-production.md) | SLO and SLA |
| 03 Networking Basics | [Networking](../1-foundations/02-networking-and-the-web.md) | Packets inside packets |
| 04 TCP and UDP | [Networking](../1-foundations/02-networking-and-the-web.md) | What the handshake costs |
| 05 DNS | [Networking](../1-foundations/02-networking-and-the-web.md) | Parts of a name |
| 06 HTTP | [Networking](../1-foundations/02-networking-and-the-web.md) | Real requests in the browser tools |
| 07 WebSockets | [Networking](../1-foundations/02-networking-and-the-web.md), [Chat](../5-case-studies/06-chat.md) | When polling is enough |
| 08 API Paradigms | [Designing APIs](../1-foundations/04-designing-apis.md) | The live GraphQL demo |
| 09 API Design | [Designing APIs](../1-foundations/04-designing-apis.md) | Changing an API without breaking users |
| 10 Caching | [Caching](../2-building-blocks/07-caching.md) | Write-back risks |
| 11 CDNs | [Load balancing and CDNs](../2-building-blocks/08-load-balancing-and-cdn.md) | Push or pull |
| 12 Proxies and Load Balancing | [Load balancing and CDNs](../2-building-blocks/08-load-balancing-and-cdn.md) | Forward and reverse |
| 13 Consistent Hashing | [Sharding](../3-distributed-systems/12-sharding.md) | Then play with the hash ring |
| 14 SQL | [Relational databases](../2-building-blocks/05-relational-databases.md) | ACID with a bank transfer |
| 15 NoSQL | [Choosing a database](../2-building-blocks/06-nosql-and-choosing-a-database.md) | Families of databases |
| 16 Replication and Sharding | [Replication](../3-distributed-systems/11-replication.md), [Sharding](../3-distributed-systems/12-sharding.md) | Synchronous or asynchronous |
| 17 CAP Theorem | [Consistency](../3-distributed-systems/13-consistency-and-consensus.md) | Why "pick two of three" misleads |
| 18 Object Storage | [Files and search](../2-building-blocks/10-files-and-search.md) | Flat names that look like folders |
| 19 Message Queues | [Queues and streams](../2-building-blocks/09-queues-and-streams.md) | Push, pull and pub/sub |
| 20 MapReduce | [Batch and streams](../4-advanced/20-batch-and-streams.md) | Counting words |

## System Design Interview

Design each one yourself for 30 minutes first. This table follows the older video course, which NeetCode now marks as deprecated: [System Design Interview](https://neetcode.io/courses/system-design-interview/0). A newer course has the same name and different questions.

| Video | Station | Compare with the lesson |
|---|---|---|
| 0 How to Approach | [The method](../5-case-studies/00-the-method.md) | Scoping with the interviewer |
| 1 Rate Limiter | [Rate limiter](../5-case-studies/02-rate-limiter.md) | Where the rules are stored |
| 2 TinyUrl | [URL shortener](../5-case-studies/01-url-shortener.md) | Ready-made keys against a counter |
| 3 Twitter | [News feed](../5-case-studies/05-news-feed.md) | Shard by user or by post? |
| 4 Discord | [Chat](../5-case-studies/06-chat.md) | Unread messages and mentions |
| 5 YouTube | [Video platform](../5-case-studies/09-video-streaming.md) | How many encoding workers? |
| 6 Google Drive | [File sync](../5-case-studies/10-file-sync.md) | Cleaning up unused blocks |
| 7 Google Maps | [Maps](../5-case-studies/18-maps.md) | Tiles for drawing, graphs for routes |
| 8 Key-Value Store | [Key-value store](../5-case-studies/04-key-value-store.md) | Quorums and gossip |
| 9 Message Queue | [Message queue](../5-case-studies/19-message-queue.md) | When to acknowledge |

## Where this course and the videos differ

Disagreement is useful. Try to decide who is right, and when.

- **Feed storage.** The video stores ready-made feeds for active users. The lesson adds a separate path for celebrities.
- **Redirects.** The video prefers 301 and notes that 302 allows counting clicks. The lesson chooses 302 when you need either counts or changes.
- **Queue copies.** The video suggests copies in different parts of the world. The lesson keeps them in separate zones of one region, for speed.
- **Memory speed.** The video describes memory in microseconds, which fits moving a megabyte. A single small read is about 100 nanoseconds.

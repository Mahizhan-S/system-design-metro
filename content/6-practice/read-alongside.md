# Read alongside DDIA

*Designing Data-Intensive Applications* is the book most engineers name first on this subject. It is paid, and is **not** included here. If you have it, this page shows which chapter goes with which station.

Good order: do the station first, for the picture and the words. Then read the chapter, for the depth.

## Second edition (2026)

By Martin Kleppmann and Chris Riccomini. Get this one if you are buying.

| Chapter | Stations |
|---|---|
| 1. Trade-offs in Data Systems Architecture | [What system design is](../1-foundations/01-what-is-system-design.md), [Choosing a database](../2-building-blocks/06-nosql-and-choosing-a-database.md), [Databases built for the cloud](../4-advanced/19c-databases-built-for-the-cloud.md), [Storing data for big questions](../4-advanced/19b-storing-data-for-analysis.md) |
| 2. Defining Nonfunctional Requirements | [Numbers and estimation](../1-foundations/03-numbers-and-estimation.md), [Reliability](../3-distributed-systems/15-reliability.md), [News feed](../5-case-studies/05-news-feed.md), [How slow is slow?](../1-foundations/03b-measuring-speed.md) |
| 3. Data Models and Query Languages | [Relational databases](../2-building-blocks/05-relational-databases.md), [Choosing a database](../2-building-blocks/06-nosql-and-choosing-a-database.md), [Tables, documents or graphs?](../2-building-blocks/05c-choosing-a-data-model.md) |
| 4. Storage and Retrieval | [Storage engines](../4-advanced/19-storage-engines.md), [Files and search](../2-building-blocks/10-files-and-search.md), [Storing data for big questions](../4-advanced/19b-storing-data-for-analysis.md) |
| 5. Encoding and Evolution | [Changing data without breaking it](../2-building-blocks/10b-changing-data-safely.md), [Designing APIs](../1-foundations/04-designing-apis.md), [Workflows that survive a crash](../3-distributed-systems/14b-workflows-that-survive.md) |
| 6. Replication | [Replication](../3-distributed-systems/11-replication.md), [Collaborative editor](../5-case-studies/16-collaborative-editor.md), [Apps that work offline](../4-advanced/21b-apps-that-work-offline.md) |
| 7. Sharding | [Sharding](../3-distributed-systems/12-sharding.md), [Key-value store](../5-case-studies/04-key-value-store.md) |
| 8. Transactions | [When transactions collide](../2-building-blocks/05b-when-transactions-collide.md), [Transactions across services](../3-distributed-systems/14-transactions-and-idempotency.md) |
| 9. The Trouble with Distributed Systems | [What can go wrong, will](../3-distributed-systems/12b-what-can-go-wrong.md), [Testing what almost never happens](../3-distributed-systems/17b-testing-the-unlikely.md) |
| 10. Consistency and Consensus | [Consistency and consensus](../3-distributed-systems/13-consistency-and-consensus.md), [Unique IDs](../5-case-studies/03-unique-id-generator.md), [Which came first?](../3-distributed-systems/13b-putting-events-in-order.md) |
| 11. Batch Processing | [Batch and streams](../4-advanced/20-batch-and-streams.md) |
| 12. Stream Processing | [Queues and streams](../2-building-blocks/09-queues-and-streams.md), [Batch and streams](../4-advanced/20-batch-and-streams.md), [Ad click counter](../5-case-studies/15-ad-click-counter.md) |
| 13. A Philosophy of Streaming Systems | [Batch and streams](../4-advanced/20-batch-and-streams.md), [Payments](../5-case-studies/13-payments.md), [One log, many views](../4-advanced/20b-one-log-many-views.md) |
| 14. Doing the Right Thing | [Security](../3-distributed-systems/18-security.md), [Decisions, risk and people](../4b-architect/26-decisions-risk-and-people.md), [Doing the right thing](../4b-architect/27-doing-the-right-thing.md) |

Chapter titles are from [O'Reilly's page for the book](https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/).

## First edition (2017)

The ideas have aged well, so an older copy is still worth reading. The numbers are different:

| First edition | Becomes, in the second |
|---|---|
| 1. Reliable, Scalable and Maintainable Applications | Mostly 2 |
| 2. Data Models and Query Languages | 3 |
| 3. Storage and Retrieval | 4 |
| 4. Encoding and Evolution | 5 |
| 5. Replication | 6 |
| 6. Partitioning | 7, now called Sharding |
| 7. Transactions | 8 |
| 8. The Trouble with Distributed Systems | 9 |
| 9. Consistency and Consensus | 10, with distributed transactions now in 8 |
| 10. Batch Processing | 11 |
| 11. Stream Processing | 12 |
| 12. The Future of Data Systems | Mostly 13 and 14 |

With an older copy, take product details with care. Databases have gained many features since, while the trade-offs are the same.

## If you read only four chapters

Second edition numbers: **6, 8, 9 and 10**. Replication, transactions, what goes wrong, and how machines agree. They are the hardest to learn from practice alone, because practice teaches them at 3 a.m.

# 06. NoSQL and choosing a database

**Level:** intermediate. **Needs:** [Relational databases](05-relational-databases.md).

"NoSQL" is not one thing. It covers several families that each give up something relational databases offer in exchange for a particular strength.

## The families

| Family | Examples | Shape | Strong at | Weak at |
|---|---|---|---|---|
| Key-value | Redis, DynamoDB | `key -> value` | Very fast lookup by key | Any other query |
| Document | MongoDB, Firestore | JSON-like documents | Data read and written as one unit | Many-to-many relations |
| Wide-column | Cassandra, ScyllaDB, Bigtable | Partition key, then sorted rows | Huge write volume, known queries | Ad hoc queries, joins |
| Graph | Neo4j, Neptune | Nodes and edges | Multi-hop relationships | Bulk scans, sharding |
| Search | Elasticsearch, OpenSearch | Inverted index | Full text, filters, ranking | Being the source of truth |
| Time series | InfluxDB, TimescaleDB, Prometheus | Timestamped points | Metrics, recent ranges, rollups | General updates |
| Columnar analytics | BigQuery, Snowflake, ClickHouse | Columns stored together | Aggregating billions of rows | Single-row updates |
| Vector | pgvector, Milvus, Qdrant | Embeddings | Similarity search | Exact queries |

## Two different ways to model

**Relational:** model the facts, then write whatever queries you need.

**Cassandra or DynamoDB:** list the queries first, then build a table for each. There are no joins to save you later.

Example: chat messages. The query is "the latest 50 messages in this channel".

```text
Partition key: (channel_id, time_bucket)   which machine holds it
Sort key:      message_id, descending      order within the partition
```

One query reads one partition, in order, from one machine. In a quiet channel the newest bucket may hold fewer than 50, so the app then asks the bucket before it. The time bucket stops a busy channel growing into one enormous partition. [Discord's design](https://discord.com/blog/how-discord-stores-trillions-of-messages) uses this idea. They also describe how hot partitions hurt them, and how moving from 177 Cassandra nodes to 72 ScyllaDB nodes, along with a service that merges duplicate requests, improved latency.

What you give up: "all messages by this user" is a different query, so it needs a second table that you write to as well.

## OLTP and OLAP

- **OLTP:** many small reads and writes. "Show order 123." Row storage.
- **OLAP:** few queries over huge data. "Revenue by country this year." Column storage reads only the columns needed and compresses them well.

Do not run heavy analytics on your production database. Copy the data to a warehouse using change data capture or a scheduled export.

## How to choose

Ask in this order:

1. What are the exact read and write patterns?
2. What must be atomic?
3. How much data and traffic, in three years, with numbers?
4. How stale may a read be?
5. What can your team run at 3 a.m.?

Then:

| Situation | Starting choice |
|---|---|
| General product, unknown future | PostgreSQL or MySQL |
| Money, inventory, bookings | Relational |
| Huge append-heavy data with fixed queries | Cassandra, ScyllaDB, DynamoDB, Bigtable |
| Sessions, counters, rate limits | Redis |
| Text search | Search engine, fed from the main database |
| Images, video, backups | Object storage |
| Business reporting | Columnar warehouse |
| Relational needs beyond one machine | Sharded MySQL or PostgreSQL, or Spanner / CockroachDB |
| Semantic search over modest data | pgvector in the PostgreSQL you already have |

## Claims to question

- **"SQL doesn't scale."** Large companies run sharded MySQL and PostgreSQL. What does not scale easily is joins and transactions across machines, and NoSQL systems mostly avoid that by not offering them.
- **"NoSQL is schemaless."** The schema moves into your code, and every old version of a document stays readable forever, or breaks.
- **"NoSQL has no transactions."** DynamoDB and MongoDB both offer them, with limits and costs.
- **"Use the best database for each job."** Every extra database needs backups, upgrades, monitoring and expertise. Two is often plenty.

## Check yourself

1. A shopping cart: what would you use and why?
2. Why is Elasticsearch a poor primary database?
3. In DynamoDB, orders are keyed by `order_id`. You now need "orders by customer". What are your options?

<details><summary>Answers</summary>

1. Key-value or document by user ID suits it, as the cart is read and written whole. A relational table is equally fine at normal scale.
2. Updates are not immediately searchable, it lacks multi-document transactions, and changing the type of an existing field usually means building a new index and copying everything into it.
3. A secondary index keyed by `customer_id` and date, which is updated asynchronously for global indexes, or redesign the key so a customer's orders share a partition.

</details>

**Next:** [07. Caching](07-caching.md)

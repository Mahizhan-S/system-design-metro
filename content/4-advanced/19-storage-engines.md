# 19. Inside storage engines

**Level:** advanced. **Needs:** [Relational databases](../2-building-blocks/05-relational-databases.md) and [NoSQL and choosing a database](../2-building-blocks/06-nosql-and-choosing-a-database.md).

You will rarely write a storage engine. Knowing how one works tells you why a database is fast at some things and slow at others.

## The write-ahead log

Updating many places on disk is slow and can be interrupted halfway. So databases first append the change to a **log** and flush it. After a crash, they replay the log. Appending is the cheapest way to write to a disk.

`fsync` is the call that forces data to the device. Skipping it makes benchmarks look wonderful and loses data when the power fails. **Group commit** shares one flush among many transactions.

## B-tree

Data sits in fixed-size pages (often 8 or 16 KB) arranged as a wide tree. To change a row: find its page, change it in memory, log it, and write the page later.

- Reads: a few page lookups, mostly cached. Predictable.
- Writes: changing 100 bytes may mean writing a whole page, in random places.
- Used by PostgreSQL, MySQL InnoDB and SQL Server.

Random keys such as UUIDv4 scatter inserts over the whole index. Time-ordered keys (UUIDv7, Snowflake IDs) keep inserts at one end, which is friendlier to the cache.

## LSM tree

1. Writes go to the log and to a sorted table in memory (**memtable**).
2. When full, it is written to disk as an unchangeable sorted file (**SSTable**).
3. A read checks the memtable, then files from newest to oldest. **Bloom filters** skip files that cannot contain the key.
4. Background **compaction** merges files and drops old versions.

Deletes are also writes: a **tombstone** marks the key as gone until compaction removes it. Many tombstones make range reads slow.

Used by RocksDB, Cassandra, ScyllaDB and, in origin, [Bigtable](https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/).

## Comparing them

| | B-tree | LSM tree |
|---|---|---|
| Writes | Random, in place | Sequential, batched |
| Point reads | Fast and steady | May check several files |
| Range reads | Very good | Good, must merge files |
| Space | Some empty space in pages | Compresses well, holds old versions briefly |
| Typical surprise | Bloat, page splits | Compaction competing with your traffic |

Three costs trade against one another: **write amplification** (bytes written to disk per byte you wrote), **read amplification** and **space amplification**. Improving one usually worsens another.

## More ways to find things

| Index | Good for | Note |
|---|---|---|
| Hash table | One exact key | No ranges. Keys usually live in memory |
| Clustered | Ranges of the main key | The row lives **inside** the index. Other indexes take a second step |
| Covering | One frequent query | Holds extra columns, so the table is not touched |
| Spatial (R-tree) | "Shops inside this map square" | A normal index narrows one direction only. See [Maps](../5-case-studies/18-maps.md) |
| Inverted | Words in text | See [Files and search](../2-building-blocks/10-files-and-search.md) |
| Vector (HNSW, IVF) | "Things like this" | Approximate: it trades a little accuracy for much speed. See [AI systems](23-ai-systems.md) |

**Why are in-memory databases fast?** Not mainly because they avoid reading the disk, since a normal database caches its busy pages in memory anyway. They save the work of turning data into a disk layout, and can offer shapes that are awkward on disk, such as Redis's sorted sets.

## Row and column layouts

```text
Rows:    [1, Ana, 30] [2, Bo, 25] [3, Cy, 41]      fetch one person: one read
Columns: [1, 2, 3] [Ana, Bo, Cy] [30, 25, 41]     average age: read one column
```

Columns hold similar values, so they compress well, and CPUs can process them in batches. Parquet is the common file format for this. [Storing data for big questions](19b-storing-data-for-analysis.md) continues from here.

## Check yourself

1. Why do LSM databases handle heavy writes well?
2. A Cassandra table used as a queue gets slower over time. Why?
3. Why may UUIDv4 primary keys slow a large MySQL table?

<details><summary>Answers</summary>

1. They turn random writes into sequential appends and batched merges.
2. Deleted items leave tombstones, and each read at the head of the queue must step over them.
3. InnoDB stores rows in primary key order, so random keys touch random pages, causing splits and cache misses.

</details>

**Next:** [Storing data for big questions](19b-storing-data-for-analysis.md)

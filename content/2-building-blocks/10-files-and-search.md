# 10. Files and search

**Level:** intermediate. **Needs:** [Relational databases](05-relational-databases.md) and [Load balancing, proxies and CDNs](08-load-balancing-and-cdn.md).

## Three kinds of storage

| | Block | File | Object |
|---|---|---|---|
| Looks like | A raw disk | Folders shared over a network | Key to blob over HTTP |
| Examples | EBS | NFS, EFS | S3, GCS, Azure Blob |
| Good for | Databases | Legacy shared folders | Images, video, backups, data lakes |
| Change part of a file | Yes | Yes | No, replace the object |

Object storage is cheap, effectively unlimited, and very durable. S3 is designed for 99.999999999% (eleven nines) durability.

**Rule:** the file goes in object storage, and the details (owner, name, size, key) go in the database.

## Uploading large files

Do not pass files through your app servers:

```text
1. Client -> App:      "I want to upload a 2 GB video"
2. App -> Client:      signed upload URLs, one per part, valid for 15 minutes
3. Client -> Storage:  uploads directly, in parallel parts
4. Storage -> Queue:   "object created" event
5. Worker:             check, scan, transcode, mark as ready
```

- **Multipart upload** means a failed part is retried, not the whole file. When all parts are there, one last "complete" call joins them, and only then does the "object created" event fire.
- Trust the storage event, not the client saying "I finished".
- Check type and size on the server. Scan anything other users will download.
- Delete abandoned uploads with a lifecycle rule.

**Deduplication:** name the content by its hash (SHA-256), and identical files are stored once. Be careful: telling a user "we already have this file" reveals that someone else uploaded it.

## Durability: replication and erasure coding

- **3 copies:** 200% overhead, simple and quick to repair.
- **Erasure coding:** split into, for example, 10 data and 4 parity pieces. Any 10 of the 14 rebuild the data, at 40% overhead. Reads and repairs cost more.

Use copies for hot data and erasure coding for large, colder data.

Neither protects against deleting the wrong thing. That needs **backups**, versioning, and a restore you have actually practised. GitLab's [2017 postmortem](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) describes finding out during an emergency that backups had not been working.

## Search

`WHERE body LIKE '%phone%'` normally reads every row and cannot rank the results. It also matches letters, not words: it finds "headphones", and a search for "phones" misses "phone".

A search engine builds an **inverted index**:

```text
doc 1: "cheap phone case"      cheap -> [1]
doc 2: "phone charger"         phone -> [1, 2]
                               case  -> [1]
                               charger -> [2]
```

Text is analysed first: split into words, lowercased, reduced to stems. A query for "cheap phone" intersects or merges the lists, then ranks the results, commonly with **BM25**. It favours rare words and repeated words, and adjusts for document length.

Start with your database's built-in full-text search. Move to a search engine when you need better ranking, typo tolerance, facets or more scale.

## Keeping search in sync

Writing to both the database and the search engine from your code (**dual write**) will eventually leave them different, because one can fail. Instead:

```text
App -> Database -> change stream (CDC) -> Indexer -> Search engine
```

The database is the truth. The index is a copy that can be rebuilt, and is a few seconds behind. To change the index structure, build a new one alongside, then switch an alias.

## Sharded search

Documents are spread over shards, so a query goes to **all** of them and results are merged. The slowest shard sets the speed. Deep pages are expensive: for page 1,000 with 10 results per page, every shard must return its top 10,000 results. Use cursors and cap the depth.

## Check yourself

1. Why is a signed upload URL better than uploading through the API?
2. You have three replicas. Do you still need backups?
3. A product was deleted but still appears in search. What is the cause, and the fix?

<details><summary>Answers</summary>

1. App servers do not spend memory, bandwidth and time on bytes they do not need, and storage handles parallel parts and retries.
2. Yes. A mistaken delete is replicated to all three within moments.
3. Indexing delay or a lost event. Use CDC rather than dual writes, filter results against the database before showing them, and run a periodic reconciliation.

</details>

**Next:** [Changing data without breaking it](10b-changing-data-safely.md)

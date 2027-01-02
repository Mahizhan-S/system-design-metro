# 07. Caching

**Level:** intermediate. **Needs:** [Numbers and estimation](../1-foundations/03-numbers-and-estimation.md) and [Relational databases](05-relational-databases.md).

A cache keeps a copy of something expensive close by. Adding one is easy. The hard parts are knowing when the copy is wrong, and surviving when the cache disappears.

## Where caches live

```text
Browser -> CDN -> App memory -> Redis/Memcached -> Database's own memory -> Disk
```

The closer to the user, the faster, and the harder to invalidate.

## Is it worth it?

Average time = hit rate × cache time + miss rate × miss time.

With a 1 ms cache and a 50 ms database:

| Hit rate | Average | Load on database |
|---|---|---|
| 0% (no cache) | 50 ms | 100% |
| 90% | about 6 ms | 10% |
| 99% | about 1.5 ms | 1% |

Going from 90% to 99% cuts database load by **10 times**. The reverse is the danger: falling from 99% to 90% multiplies it by 10.

Good candidates are read often, changed rarely, expensive to produce, and acceptable when slightly old.

## Patterns

**Cache-aside** (the default). The app manages it:

```python
def get_user(user_id):
    user = cache.get(f"user:{user_id}")
    if user is None:
        user = db.load_user(user_id)
        cache.set(f"user:{user_id}", user, ttl=300)
    return user

def update_user(user_id, data):
    db.save_user(user_id, data)
    cache.delete(f"user:{user_id}")     # delete, do not set
```

| Pattern | How | Trade-off |
|---|---|---|
| Cache-aside | App reads cache, then database | Simple. First read is slow |
| Read-through | Cache loads from the database itself | Cleaner code, needs support |
| Write-through | Write to cache and database together | Fresh cache, slower writes |
| Write-behind | Write to cache, database later | Very fast, and **can lose data** |
| Refresh-ahead | Renew popular items before expiry | No slow reads, some wasted work |

**Why delete instead of set on update?** Two concurrent updates could write to the cache in the opposite order from the database, leaving an old value there until the TTL ends. Deleting is safer, though not perfect: a slow reader can still put an old value back just after the delete. Always set a TTL so mistakes heal themselves. Facebook's [Memcache paper](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf) fixes this with leases.

## Failure modes

**Stampede.** A popular key expires and 5,000 requests all go to the database at once.
- Let one request rebuild while the others wait or receive the old value (single-flight).
- Serve stale data while refreshing in the background.

**Synchronised expiry.** Many keys loaded together expire together. Add randomness to the TTL: `300 + random(0, 60)`.

**Penetration.** Requests for things that do not exist always miss. Cache the "not found" result briefly, or check a [Bloom filter](../4-advanced/22-clever-data-structures.md).

**Hot key.** One celebrity's key overwhelms a single cache node. Keep a small copy in each app server's memory, or spread copies over several keys.

**Cold cache.** The cache restarts empty and the database falls over. Warm it gradually, limit concurrency to the database, and load-test **without** the cache. If the system cannot survive without its cache, then the cache is not an optimisation. It is a critical dependency, and needs replicas and capacity planning to match.

## Eviction

When memory is full, something must go.

- **LRU:** least recently used. A good default.
- **LFU:** least frequently used. Better when a stable set is popular, and resists one-off scans.
- **TTL:** expires by age. Use alongside either.

## CDN and HTTP caching

```text
Cache-Control: public, max-age=31536000, immutable     versioned files: app.3f9c.js
Cache-Control: public, max-age=60, stale-while-revalidate=300   public pages
Cache-Control: private, no-store                       personal or sensitive data
```

Put a content hash in the file name. A new version gets a new name, so you never need to invalidate the old one.

Caching a personalised page as `public` shows one user's data to another. This is a real and recurring kind of security incident.

## Redis is more than a cache

It offers counters, sorted sets (leaderboards), hashes, streams and geospatial indexes. It is mostly single-threaded for commands, so one slow command blocks all the others. By default its replication is asynchronous, so a failover can lose recent writes. Do not store the only copy of something important there without understanding its persistence settings.

## Check yourself

1. Hit rate drops from 98% to 94%. What happens to database load?
2. Would you cache a bank balance?
3. A product price was updated but the old price shows for 5 minutes. Name two fixes.

<details><summary>Answers</summary>

1. It triples: misses go from 2% to 6%.
2. For display, perhaps briefly with an "as of" time. Never for deciding whether a withdrawal is allowed.
3. Delete the key on update, or shorten the TTL. Also re-read the true price at checkout.

</details>

**Go deeper (free):** [Caching challenges and strategies (Amazon)](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/), [Redis data types](https://redis.io/docs/latest/develop/data-types/)

**Next:** [08. Load balancing, proxies and CDNs](08-load-balancing-and-cdn.md)

# 22. Clever data structures

**Level:** advanced. **Needs:** [Caching](../2-building-blocks/07-caching.md).

Accept a tiny, known error and some problems shrink a thousandfold.

## Bloom filter: "have I seen this?"

An array of bits and a few hash functions. To add an item, set the bits its hashes point to. To check, look at those bits.

- Any bit is 0: **definitely not** present.
- All are 1: **probably** present.

It never misses something that was added. With 1% false positives it needs about 9.6 bits per item, whatever the item's size. One billion URLs take about 1.2 GB.

Uses: skipping files in LSM trees, avoiding lookups for things that do not exist, crawlers. Every new item must be added to the filter too, or it would call a taken name free. A plain one cannot delete. A counting Bloom filter or cuckoo filter can.

## HyperLogLog: "how many different ones?"

Counting unique visitors exactly needs to remember each one. HyperLogLog looks at hashes and notes the longest run of leading zeros. A long run is rare, so seeing one suggests many items. It averages over many buckets.

Redis's version uses at most 12 KB with a standard error of 0.81%, for billions of items. Counters can be merged, so daily ones combine into a monthly one.

## Count-Min Sketch: "how often?"

A small grid of counters with one hash function per row. Add to one counter in each row, and read the minimum. It may overestimate because of collisions, and never underestimates. Combine it with a small heap to find the **top K** items.

## Which one?

| Question | Structure | Kind of error |
|---|---|---|
| Is it in the set? | Bloom filter | Says yes wrongly |
| How many distinct? | HyperLogLog | About ±1% |
| How many times? | Count-Min Sketch | Counts too high |
| What is the p99? | t-digest, HDR histogram | Usually small. HDR has a fixed limit, t-digest has none |
| Where do copies differ? | Merkle tree | None |

## Finding things nearby

A normal index on latitude and longitude narrows only one dimension well. Instead:

- **Geohash:** cut the world into a grid, naming each cell with a string. Nearby places *usually* share a prefix, so an ordinary index works. Two neighbours on a boundary can have different prefixes, so always check the 8 surrounding cells.
- **Quadtree:** split a square into four whenever it holds too many points. Adapts to dense cities and empty deserts.
- **S2 and [H3](https://h3geo.org/):** cells on a sphere. H3, from Uber, uses hexagons, whose neighbours are all about the same distance away.

Then filter the candidates by true distance.

## Merkle tree

Hash each block, then hash pairs of hashes up to one root. Equal roots mean equal data. If they differ, walk down only the differing branches. Used by Git, Cassandra repair and blockchains.

## Skip list

A sorted linked list with express lanes: search takes about log(n) steps, without the rebalancing trees need. Redis sorted sets use one.

## Check yourself

1. A Bloom filter says a username is taken. What do you do?
2. Can you get unique visitors for the week by adding up daily unique counts?
3. A rider stands at the edge of a geohash cell. What goes wrong if you search only that cell?

<details><summary>Answers</summary>

1. Check the database, because it may be a false positive. "Not taken" needs no lookup to show the name as free. When the account is saved, a unique constraint must still decide, because two people may choose the same name at once.
2. No, people who return are counted several times. Merge the HyperLogLogs instead.
3. You miss drivers a few metres away in the next cell.

</details>

**Next:** [23. Designing AI systems](23-ai-systems.md)

# 12. Sharding

**Level:** intermediate to advanced. **Needs:** [Replication](11-replication.md).

Replication puts the **same** data on many machines. Sharding (partitioning) puts **different** data on each. You need it when writes or storage outgrow one machine. Most large systems use both: each shard has its own replicas.

## Before you shard

You lose easy joins, simple transactions, global unique constraints and simple operations. First try indexes, a bigger machine, caching, replicas and archiving.

## Ways to split

**By range:** A to F on shard 1, and so on.
- Range scans are fast.
- Danger: if the key is a timestamp, all new writes hit the last shard.

**By hash:** shard = hash(key).
- Spreads load evenly.
- Range queries must ask every shard.

**By directory:** a lookup table says where each key lives.
- Flexible: you can move one big customer.
- The directory becomes critical, so cache and replicate it.

**Combined:** hash one part, sort by another. `hash(user_id)` picks the shard, and `created_at` sorts within it. This gives even spread **and** "latest posts by this user". It is very common.

## Why `hash % N` hurts

With 4 shards, a key lives at `hash % 4`. Add a fifth and it becomes `hash % 5`. About 80% of keys move, all at once.

### Consistent hashing

Place servers on a circle. A key belongs to the first server clockwise from it. Adding a server takes keys only from its neighbour, so about 1/N of them move.

With few servers the gaps are uneven, so each server gets many points on the circle (**virtual nodes**). That evens the load: a new server takes a little from everyone, and a dead server's work is spread over everyone.

```python
import bisect, hashlib

class Ring:
    def __init__(self, nodes, vnodes=200):
        self.points = sorted(
            (self._hash(f"{node}#{i}"), node) for node in nodes for i in range(vnodes)
        )
        self.hashes = [h for h, _ in self.points]

    @staticmethod
    def _hash(text):
        return int.from_bytes(hashlib.sha256(text.encode()).digest()[:8], "big")

    def owner(self, key):
        i = bisect.bisect_right(self.hashes, self._hash(key)) % len(self.points)
        return self.points[i][1]

before, after = Ring(["a", "b", "c", "d"]), Ring(["a", "b", "c", "d", "e"])
keys = [f"user:{i}" for i in range(20000)]
moved = sum(before.owner(k) != after.owner(k) for k in keys) / len(keys)
print(f"ring moved {moved:.0%}")          # about 20%, against about 80% for modulo
```

### Fixed number of partitions

A simpler alternative used by many systems: create, say, 1,024 logical partitions from the start and map them to machines. `hash(key) % 1024` never changes. Growing means moving whole partitions. Redis Cluster does this with 16,384 slots. For most designs, this is what I would propose.

## Choosing the shard key

This is the most important decision, and very hard to change. You want:

1. **Many distinct values.** Country is poor: too few, and very uneven.
2. **Even load.** No one value dominates.
3. **Matches your main query,** so it touches one shard.
4. **Keeps together what changes together,** so transactions stay local.

| System | Good key | Why |
|---|---|---|
| Chat | `conversation_id` | Messages are read by conversation |
| Business software | `tenant_id` | Customers never mix. Give giants their own shard |
| Social posts | `author_id` | Profile reads touch one shard |
| Orders | `customer_id` | "My orders" is the main query |

Whatever you choose, some other query will need every shard. Sharding orders by customer makes "orders for this seller" hard. Keep a second copy organised by seller, updated through events.

## Many customers, one system

Software for businesses has a natural shard key: the customer, or **tenant**.

| Design | Good | Careful |
|---|---|---|
| All tenants in shared tables | Cheap, simple | One forgotten `WHERE tenant_id` leaks data. One busy tenant slows all |
| A schema or database for each | Strong separation. Easy to restore, move or delete one customer | Thousands of small databases to upgrade |
| Mixed: small ones share, giants stay alone | Fits most real customer lists | You need a way to move a tenant as it grows |

In shared tables, let the database enforce the separation, for example with PostgreSQL row-level security. Connect as a user that does not own the tables, because owners skip these rules by default. Give each tenant a limit, so that one **noisy neighbour** cannot slow the others.

Sharding by tenant also limits damage: a bad change tried on one shard hurts only the tenants there. And it helps with the law, since one customer's data can stay in one country.

## Should shards move by themselves?

Automatic moving is pleasant until a shard is merely slow. The system thinks it is dead, and starts copying its data to the others, who were busy too. Now they are all slow. Many teams let the system **suggest** a move and have a person press the button.

## Hot spots

A good hash does not help if **one key** is hot, such as a celebrity.

- Cache it.
- Split it: write to `likes:post1:0` … `likes:post1:9`, and add them up when reading.
- Isolate it on its own shard.

## Crossing shards

- **Queries** go to all shards and merge (scatter-gather). The slowest sets the speed.
- **Transactions** need two-phase commit or sagas, in [Transactions across services, and idempotency](14-transactions-and-idempotency.md).
- **Unique IDs** cannot come from one counter. See [the ID generator](../5-case-studies/03-unique-id-generator.md).
- **Secondary indexes** are local (fast to write, reads ask every shard) or global (fast to read, writes touch another shard and may lag).

## Moving to shards without downtime

1. Write to both old and new.
2. Copy the historical data in the background.
3. Compare them continuously and fix differences.
4. Move reads over: 1%, 10%, 100%.
5. Stop writing to the old one, after a period in which you could still go back.

The double write must handle partial failure. Driving the copy from the database's change log is safer than writing twice from the app. Tools such as [Vitess](https://vitess.io/docs/) manage this for MySQL.

## Check yourself

1. Why is `created_at` a bad range-shard key for logs?
2. One tenant is 40% of your traffic. What do you do?
3. You shard users by `user_id`. How does login by email work?

<details><summary>Answers</summary>

1. All current writes go to the newest shard while the others sit idle.
2. Give it dedicated shards, or split it further by a second key such as `(tenant_id, project_id)`.
3. Keep a global lookup from email to `user_id`, itself sharded by email. It also enforces uniqueness.

</details>

**Next:** [What can go wrong, will](12b-what-can-go-wrong.md)

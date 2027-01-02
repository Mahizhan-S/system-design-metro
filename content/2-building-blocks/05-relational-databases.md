# 05. Relational databases

**Level:** beginner to intermediate. **Needs:** the Foundations line. Basic SQL helps.

A relational database is the correct default for most systems. Choose something else when you can say which requirement it fails.

## What you get

- Tables with a schema, so bad data is rejected.
- Joins, so each fact is stored once.
- Transactions, so related changes succeed or fail together.
- Decades of tools, and people who know them.

## Modelling

Start with the entities and their relationships. Store each fact in one place (**normalise**):

```sql
CREATE TABLE users  (id BIGINT PRIMARY KEY, email TEXT UNIQUE NOT NULL);
CREATE TABLE orders (id BIGINT PRIMARY KEY,
                     user_id BIGINT NOT NULL REFERENCES users(id),
                     status TEXT NOT NULL,
                     created_at TIMESTAMPTZ NOT NULL);
CREATE TABLE order_items (order_id BIGINT REFERENCES orders(id),
                          product_id BIGINT,
                          quantity INT NOT NULL CHECK (quantity > 0),
                          unit_price_cents BIGINT NOT NULL,
                          PRIMARY KEY (order_id, product_id));
```

`unit_price_cents` looks like a duplicate of the product's price. It is not: it records the price **at the time of sale**. Money is an integer in the smallest unit, never a float.

**Denormalise** (store a copy to avoid a join) only for a measured read problem, and decide who keeps the copy correct.

## Indexes

Without an index, finding a row means reading the whole table. An index is a sorted structure, usually a **B-tree**, that finds it in a few steps. With hundreds of entries per page, a tree four levels deep covers billions of rows.

An index costs extra storage and makes every write update it too.

### Composite indexes: order matters

An index on `(user_id, status, created_at)` is like a phone book sorted by surname, then first name.

| Query | Uses it well? |
|---|---|
| `user_id = 5` | Yes |
| `user_id = 5 AND status = 'open'` | Yes |
| `user_id = 5 AND status = 'open' ORDER BY created_at` | Yes, and no sort is needed |
| `status = 'open'` | Not efficiently: the first column is missing |
| `user_id = 5 AND created_at > ...` | Partly: `user_id` narrows the search, but the gap at `status` makes `created_at` much less useful. (PostgreSQL 18 and later can sometimes skip over such a gap) |

Rule of thumb: equality columns first, then the range or sort column.

A **covering index** contains every column the query needs, so the table itself can be skipped. Always check with `EXPLAIN ANALYZE` rather than guessing.

An index helps little when the condition matches much of the table, or when you wrap the column in a function (`WHERE lower(email) = ...` needs an index on `lower(email)`).

## Transactions and ACID

- **Atomic:** all or nothing.
- **Consistent:** declared rules (constraints) hold afterwards.
- **Isolated:** concurrent transactions do not see each other's half-finished work, to a chosen degree.
- **Durable:** committed data survives a crash, usually via a **write-ahead log** flushed to disk first.

### Isolation levels and what goes wrong

| Anomaly | What happens |
|---|---|
| Dirty read | You see data that is later rolled back |
| Non-repeatable read | You read a row twice and get different values |
| Phantom | You repeat a search and new rows appear |
| Lost update | Two people read 10, both add 1, and the result is 11 |
| Write skew | Two doctors each see the other on call, and both go off call |

| Level | Prevents |
|---|---|
| Read committed (PostgreSQL's default) | Dirty reads |
| Repeatable read / snapshot | Also non-repeatable reads. Products differ on phantoms and lost updates |
| Serializable | Everything: as if transactions ran one at a time |

The same level name behaves differently across databases, so read the manual ([PostgreSQL's page](https://www.postgresql.org/docs/current/transaction-iso.html) is excellent).

### Fixing lost updates

```sql
-- 1. Atomic statement: best when it fits
UPDATE products SET stock = stock - 1 WHERE id = 7 AND stock >= 1;
-- zero rows changed means sold out

-- 2. Pessimistic lock: others wait
SELECT * FROM products WHERE id = 7 FOR UPDATE;

-- 3. Optimistic lock: retry if someone else got there first
UPDATE docs SET body = :b, version = 6 WHERE id = 9 AND version = 5;
```

Use optimistic locking when conflicts are rare and pessimistic when they are common. Never hold a transaction open during a call to another service.

### MVCC in one paragraph

Many databases keep several versions of a row, so readers see a consistent snapshot without blocking writers. The price is cleaning up old versions. In PostgreSQL this is `VACUUM`, and one long-running transaction can stop the cleanup and bloat the tables.

## Connections

Each PostgreSQL connection is a process with real memory cost. 50 app servers with 20 connections each is 1,000. Use a **connection pool**, and often a shared pooler such as PgBouncer. A smaller pool is usually faster than a huge one, because the database has limited cores.

## Scaling in the right order

1. Fix slow queries and indexes.
2. Use a bigger machine.
3. Cache repeated reads.
4. Add read replicas (and handle replication lag).
5. Partition big tables, and archive old data.
6. Move one heavy workload to its own database.
7. Shard. See [Sharding](../3-distributed-systems/12-sharding.md).

[Figma's account](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/) shows a real team going through these steps on PostgreSQL.

## Check yourself

1. Which index suits `WHERE tenant_id = ? AND created_at > ? ORDER BY created_at`?
2. Why not store money as a float?
3. Two users buy the last ticket at once. Give the simplest safe solution.

<details><summary>Answers</summary>

1. `(tenant_id, created_at)`.
2. Binary floats cannot represent most decimal fractions exactly (0.1 + 0.2 ≠ 0.3), so sums drift.
3. A conditional atomic update that checks the row is still available, then checks that one row changed.

</details>

**Go deeper (free):** [Use The Index, Luke](https://use-the-index-luke.com/), [PostgreSQL MVCC](https://www.postgresql.org/docs/current/mvcc.html)

**Next:** [When transactions collide](05b-when-transactions-collide.md)

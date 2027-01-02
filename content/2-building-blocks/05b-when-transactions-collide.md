# When transactions collide

**Level:** intermediate. **Needs:** [Relational databases](05-relational-databases.md).

Each transaction can be correct alone and still do damage when two run at once. These bugs pass every test on your laptop, then appear on the busiest day of the year.

## Four collisions worth knowing

| Name | What happens | Everyday version |
|---|---|---|
| Dirty read | You see a change that is later undone | Reading a draft as if it were signed |
| Read skew | You read two things at two different moments | Counting cash while someone moves it between drawers |
| Lost update | Two people read, change and save. One save disappears | Two people editing the same file |
| Write skew | Two people check the same rule, then change **different** rows, and together break it | Both parents think the other is collecting the child |

Write skew is the sly one. No row was written twice, so nothing looks like a conflict.

## Write skew in code

A rule says one doctor must always be on call. Two are. Both ask to leave.

```sql
-- Both transactions run this at the same moment
SELECT count(*) FROM shifts WHERE day = '2027-01-01' AND on_call;  -- 2, so it looks safe
UPDATE shifts SET on_call = false WHERE day = '2027-01-01' AND doctor = :me;
```

Both see 2. Both leave. Nobody is on call. The same shape appears in meeting rooms booked twice, usernames claimed twice, and balances spent twice across two accounts.

## Isolation levels are a choice of which bugs you accept

| Level | Idea | Still allows |
|---|---|---|
| Read committed | Never see unfinished work | Read skew, lost updates, write skew |
| Snapshot (often called repeatable read) | Your whole transaction reads one frozen moment | Write skew. Lost updates in some databases |
| Serializable | The result is the same as running one at a time | None of these |

Most databases do **not** start at serializable. PostgreSQL starts at read committed, and MySQL's InnoDB at repeatable read. Names also mislead: PostgreSQL's repeatable read stops a lost update by cancelling the second transaction, and InnoDB's does not when you read first and write later.

## Three ways to be serializable

1. **Really run one at a time.** One thread, everything in memory, very short transactions. Redis runs commands this way, and VoltDB does it for each partition.
2. **Two-phase locking.** Readers block writers and writers block readers, until commit. Safe, but slow under load, and two transactions waiting for each other deadlock.
3. **Serializable snapshot isolation.** Let everyone proceed, then check at commit and cancel anyone whose reading is out of date. PostgreSQL's serializable level works this way.

The first is strict, the second is pessimistic, the third is optimistic. Optimistic wins when collisions are rare. When they are common, most work is cancelled and repeated.

## What to do on Monday

1. Look up your database's default level. Few teams know theirs.
2. Put rules into the database where you can: a unique constraint cannot be raced.
3. Prefer one atomic statement to "read, think, write".
4. For rules across several rows, use serializable, or lock the rows first with `FOR UPDATE` and then count them. PostgreSQL does not allow `FOR UPDATE` directly on a `count(*)`, so count over a subquery: `SELECT count(*) FROM (SELECT 1 FROM shifts WHERE day = '2027-01-01' AND on_call FOR UPDATE) s;`
5. With snapshot or serializable, **write the retry**. A cancelled transaction is normal there, not an error to show the user.
6. Keep transactions short, and never wait for a person or another service inside one.

`FOR UPDATE` has a gap. It locks rows that exist. "No booking exists at 10:00" has no row to lock, so another transaction can still add one. Such a new row is called a **phantom**. Use a unique constraint there, or in PostgreSQL an exclusion constraint.

## Check yourself

1. Two people book the same empty room at the same time. Why does `FOR UPDATE` not help?
2. A nightly report adds up all balances while transfers run. Which level is enough?
3. Why must code that uses serializable be ready to retry?

<details><summary>Answers</summary>

1. There is no existing booking row to lock. An exclusion constraint on room and time range refuses the second booking.
2. Snapshot. It needs one consistent moment, and writes nothing.
3. The database protects the rules by cancelling one of the transactions. Trying again is how the work gets done.

</details>

**Go deeper:** [PostgreSQL: transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) (free), and the chapter on transactions in Martin Kleppmann's *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [Tables, documents or graphs?](05c-choosing-a-data-model.md)

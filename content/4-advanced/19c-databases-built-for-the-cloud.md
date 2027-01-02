# Databases built for the cloud

**Level:** advanced. **Needs:** [Replication](../3-distributed-systems/11-replication.md) and [Inside storage engines](19-storage-engines.md).

A classic database server owns its disk. If you need more disk, you move to a bigger machine. Cloud databases break that marriage, and it changes what is easy.

## Split the brain from the memory

- **Compute** runs queries. It is expensive, and you need it only while someone is asking.
- **Storage** keeps the data. It is cheap, and you need it always.

When they are separate, each grows alone. Ten machines at month end, none at night, and the data never moves. A broken compute machine is simply replaced, because nothing lived on it.

## Object storage as the foundation

Many newer systems keep their data in object storage such as S3:

| You gain | You pay |
|---|---|
| Copies across zones, done for you | Tens of milliseconds per request, not a fraction of one |
| Practically endless space | A fee for every request, so thousands of tiny writes are costly |
| Many machines can read the same files | Files are normally replaced whole, not edited |

So these systems **batch** writes, keep hot data in a local cache, and never change a file once written. The LSM tree fits well: its files are never edited either.

Conditional writes ("save only if nobody changed this") now exist in [S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html). With them, machines can agree on who goes first without a separate lock service.

## Rent it or run it?

| | Managed service | Run it yourself |
|---|---|---|
| Start | Minutes | Days or weeks |
| Night-time failures | Mostly their problem | Yours |
| Deep tuning | Little | Everything |
| Price | Grows with use | Steadier, plus people's time |
| Leaving | May be hard | Easier with open software |
| It is missing a feature | You ask, and wait | You can build it |

Running databases does not disappear when you rent. The work changes: choosing services, watching the bill, setting permissions, and joining the pieces together.

**Ask before you sign:** How do we get our data out? What happens if the price doubles? Which region and which law does it live under?

A fair rule: rent what every company needs, and run what makes yours special.

## Or stay on one machine

A single modern server can have hundreds of cores and terabytes of memory. That is enough for most companies, and it removes network faults, clock trouble and half of this course.

Embedded databases go further. **SQLite** and **DuckDB** live inside your program, with no server at all. One small database per customer can be a fine design: simple to back up, move and delete.

Spread out for a **reason**: too much data, survival of a lost machine, users far away, or law. "We might need it" is not one of them.

## Check yourself

1. Your reports run one hour a day. Why does splitting compute and storage save money?
2. You write 50,000 tiny files a second to object storage. What goes wrong?
3. When would you run a database yourself?

<details><summary>Answers</summary>

1. You pay for the machines for one hour and for cheap storage the rest of the time.
2. You pay for every request, each one is slow, and the store may refuse some because there are too many. Collect writes in memory and in a log, then save larger files.
3. When you have the people, and a need that no service meets: special hardware, an unusual feature, strict rules, or a scale where renting costs far more.

</details>

**Go deeper:** [When to use SQLite](https://www.sqlite.org/whentouse.html) and the [Iceberg table format](https://iceberg.apache.org/spec/) (both free). Cloud against self-hosting, and one machine against many, open the second edition of *Designing Data-Intensive Applications*.

**Next:** [20. Batch and stream processing](20-batch-and-streams.md)

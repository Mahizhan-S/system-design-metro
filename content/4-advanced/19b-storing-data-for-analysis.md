# Storing data for big questions

**Level:** advanced. **Needs:** [NoSQL and choosing a database](../2-building-blocks/06-nosql-and-choosing-a-database.md) and [Inside storage engines](19-storage-engines.md).

"Show order 4711" touches one row. "Which cakes sell best when it rains?" touches a billion. They need different stores, arranged in almost opposite ways.

## Two worlds

| | Running the shop | Understanding the shop |
|---|---|---|
| Typical question | One order, by its key | A total over millions of rows |
| Written by | Users, a row at a time | Bulk loads or a stream of events |
| Holds | How things are now | What happened, over years |
| Used by | Customers, through your app | Analysts, dashboards, models |
| Slow because of | Finding the right row | Reading so much |

They are called **OLTP** and **OLAP**. Keep them apart, so that a curious analyst cannot slow down the checkout.

## Facts in the middle, details around

Most warehouses use a **star schema**:

- One huge **fact** table. Each row is something that happened: a sale, a click.
- Small **dimension** tables around it: product, shop, customer, date. They answer who, what, where and when.

Why a table for dates? So that you can ask about holidays, weekends or seasons, without calculating them each time. (Rain depends on the place as well as the day, so weather gets its own table.)

## Store columns, not rows

A fact table may have 100 columns. A question uses three or four. If each row is stored together, you read all 100 and throw most away. If each **column** is stored together, you read only what you asked for.

Columns bring a second gift. Neighbours look alike, so they shrink:

```text
Product column, sorted:  29 29 29 29 31 31 68 68 68
Stored as:               29×4  31×2  68×3
```

Sorting makes the runs longer, so the first sort column shrinks best. Try the simulator above.

The price: changing one row means touching every column file. So column stores collect new rows in memory and write them in large batches. That is the same idea as the LSM tree.

## Prepare the popular answers

If everyone opens the same dashboard, calculate it once. A **materialised view** is a saved result. Some databases refresh it when the data changes, others on a schedule or when you ask, so it may be a little old. Fast to read, useless for any question you did not foresee. Keep the raw facts too.

## Warehouse, lake, and both

- **Warehouse:** clean tables, arranged before loading. Easy to query, slow to add new things.
- **Lake:** raw files of any kind in cheap object storage. Arrange them later. Quick to fill, and quick to turn into a swamp.
- **Lakehouse:** files in the lake, usually Parquet, plus a table format such as Iceberg or Delta Lake. That adds what files lack: transactions, changing columns, and seeing the table as it was yesterday.

Several engines can read the same files, so you are less tied to one product.

Results also flow **back**. A model trained here may put "customers who may leave" into the shop's own database. Treat that as a real product, with an owner and alerts.

## Check yourself

1. A query reads 4 of 100 equal columns. Roughly how much does column storage save, before compression?
2. Why is a column store a poor home for shopping carts?
3. Your lake has 40,000 files and nobody knows what they mean. What was missing?

<details><summary>Answers</summary>

1. It reads about 4%, so about 25 times less.
2. Carts are read and changed one at a time. Each change would touch every column.
3. Owners, descriptions and a catalogue. Collecting raw data is fine. Collecting it anonymously is not.

</details>

**Go deeper:** [Why Parquet](https://parquet.apache.org/docs/overview/motivation/), [the lakehouse paper](https://www.cidrdb.org/cidr2021/papers/cidr2021_paper17.pdf) (both free), and the chapter on storage and retrieval in *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [Databases built for the cloud](19c-databases-built-for-the-cloud.md)

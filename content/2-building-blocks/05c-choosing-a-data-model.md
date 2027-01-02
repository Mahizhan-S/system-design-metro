# Tables, documents or graphs?

**Level:** intermediate. **Needs:** [Relational databases](05-relational-databases.md).

Before choosing a database, choose a **shape**. The shape decides which questions are easy, and which ones hurt for years.

## One person, three shapes

Take a profile page: a name, a home town, and three past jobs.

**Tables** split it up. One row for the person, three rows for the jobs, one for the town, joined when needed.

**A document** keeps it together:

```text
{ "name": "Ana", "town": "Porto",
  "jobs": [ {"title": "Baker"}, {"title": "Chef"}, {"title": "Owner"} ] }
```

**A graph** draws it: Ana → *lives in* → Porto → *is in* → Portugal. Ana → *knows* → Bo.

## Look at the arrows in your data

| Your data looks like | Shape that fits | Why |
|---|---|---|
| A **tree**: one thing owning its parts | Document | Loaded and saved in one go |
| **Many to one**: many people, one town | Tables | Each fact lives in one place |
| **Many to many**: people, companies, schools | Tables, or a graph | You will ask from both ends |
| **Anything to anything**, any number of hops | Graph | Following links is the main job |

Data usually starts as a tree and grows arrows. First a job is only text. Then companies get logos, pages and followers, and a job must **point** to one. That is the moment when a pure document model starts to hurt.

## Store an ID, or the words?

Writing "Porto" in a million profiles is quick to read. If the spelling ever changes, you have a million fixes, and some will be missed.

An ID never needs to change, because it means nothing to people. Anything that means something to people may change one day.

- **Normalise** (store the ID): one place to update, and a join to read.
- **Denormalise** (store a copy): fast to read, and your code must keep the copies right.

## "Schemaless" is not quite true

Something always expects a shape. The question is when it is checked:

- **On write:** the database refuses bad data. Like a form with required boxes.
- **On read:** anything goes in, and the code that reads it must cope. Useful when records really differ, or when outsiders decide the format.

With the second, the old shapes never leave. Your code carries an `if` for each one.

## Say what you want, not how

SQL is **declarative**: you describe the answer, and the database picks the route. Add an index tomorrow, and the same query becomes faster with no change. Code that loops over records by hand is stuck with the route you wrote.

## When links are the question

"Who can Ana reach through friends, within four steps?" In a graph language it is one line:

```text
MATCH (a:Person {name: 'Ana'})-[:KNOWS*1..4]->(p) RETURN DISTINCT p
```

In SQL you can do it with a **recursive query**. It works, and takes a dozen lines. If you ask such questions all day, a graph database earns its place. If you ask once a month, stay with SQL.

Many teams need less than they think: PostgreSQL stores JSON documents beside its tables, so you can mix the two shapes in one place.

## Check yourself

1. An online order: a customer, an address at the time, and ten items. Which shape?
2. Why might you store the address text in the order, and not an ID?
3. Fraud hunters ask "which accounts share a phone, a card or a device, directly or through others?" Which shape?

<details><summary>Answers</summary>

1. Either works. The order and its items form a tree, which suits a document. Tables suit it if you also ask "who bought this product?"
2. It is history. If the customer moves, the old parcel still went to the old address.
3. A graph. The number of hops is unknown, and the links are the answer.

</details>

**Go deeper:** [PostgreSQL: recursive queries](https://www.postgresql.org/docs/current/queries-with.html) and [Neo4j: Cypher](https://neo4j.com/docs/getting-started/cypher/) (both free), and the chapter on data models in *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [06. NoSQL and choosing a database](06-nosql-and-choosing-a-database.md)

# Changing data without breaking it

**Level:** intermediate. **Needs:** [Designing APIs](../1-foundations/04-designing-apis.md) and [Queues and streams](09-queues-and-streams.md).

Your code changes every week. Your data stays for years. So at any moment, old code meets new data, and new code meets old data. This lesson is about making those meetings boring.

## Two directions of compatibility

| | Meaning | When you need it |
|---|---|---|
| **Backward** | New code can read old data | Always: old rows, old messages, old files |
| **Forward** | Old code can read new data | During every gradual deploy, and with phone apps nobody updates |

Backward is easier, because you know what the past looked like. Forward means old code must meet something it has never heard of, and **ignore it politely**.

There is a trap even then. Old code reads a record with a new field, changes something else, and saves it. If it drops the field it did not know, the new data is gone.

## Formats

| Format | Good | Careful |
|---|---|---|
| JSON | Everyone reads it, people included | No fixed rules for numbers. JavaScript damages integers above 2^53, so send big IDs as strings |
| CSV | Spreadsheets | No types, and commas inside values |
| Protocol Buffers | Small, fast, checked by a schema | Not readable by eye. Field numbers are forever |
| Avro | Small, and good for big files and streams | The reader needs the writer's schema, often from a schema registry |
| Your language's own format (Java serialization, Python pickle) | One line of code | Tied to one language, and **can run an attacker's code when loaded** |

## Why field numbers matter

The binary format of Protocol Buffers does not store names. It stores numbers:

```text
message User {
  string name  = 1;
  string email = 2;
  reserved 3;            // was "fax". Never use 3 again
  string phone = 4;      // new, so old code skips it
}
```

- Rename a field: fine in the normal binary format, since only the number is stored. Not fine if you also send it as JSON, which uses the names.
- Add a field with a new number: fine. Old code skips it, and new code sees an empty value in old data.
- Remove a field: fine, if you **reserve** its number.
- Reuse a number: old data is now read as something else. Nothing crashes. It is simply wrong.

## Where data meets code

1. **Through a database.** You are sending a message to your future self. A row from five years ago is still there.
2. **Through an API.** Servers update first, and clients whenever they please.
3. **Through a queue.** Messages wait. A consumer may read one written by last week's code.

## A remote call is not a function call

Some tools make calling another service look like calling a function. It is not one:

- It may **time out**, and then you do not know whether it happened.
- Trying again may do it twice.
- It is up to 100,000 times slower, and its speed varies.
- Both sides may run different versions, in different languages.

So let the difference show in your code: a timeout, a retry rule and a clear failure path. And do not pass huge objects as if they were free.

## Changing a live database: expand, then contract

Renaming a column in one step breaks every server still running the old code. So:

1. **Expand:** add the new column. Nothing uses it yet.
2. Write to both columns.
3. Copy old rows over, in small batches.
4. Read from the new one.
5. Stop writing the old one.
6. **Contract:** drop it, once you are sure.

Slow and dull, but you can stop at any step. Going back is easy until step 5. After that, the old column is out of date, so you must copy the data back first.

## Check yourself

1. You deploy version 2 to 1 of 10 servers. Which kind of compatibility do you need, and why?
2. A teammate reuses field number 3. What happens?
3. Why is it risky to add a **required** field?

<details><summary>Answers</summary>

1. Both. Version 2 reads what version 1 wrote, and version 1 reads what version 2 writes.
2. Old records still hold the old meaning under number 3, so new code reads wrong values without any error.
3. All existing data lacks it, so new code would reject its own history. Make new fields optional, or give them a default.

</details>

**Go deeper:** [Protocol Buffers: updating a message type](https://protobuf.dev/programming-guides/proto3/#updating) (free), and the chapter on encoding and evolution in Martin Kleppmann's *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [From your laptop to the user](10c-from-laptop-to-production.md)

# One log, many views

**Level:** advanced. **Needs:** [Transactions across services, and idempotency](../3-distributed-systems/14-transactions-and-idempotency.md) and [Batch and stream processing](20-batch-and-streams.md).

Your product data lives in a database, a cache, a search index, a warehouse and a recommendation model. That is five copies of the truth. Which one is right when they disagree?

## Name one source

Decide which store is the **source of truth**. Everything else is **derived**: made from the source, and safe to throw away and make again. Ask of every store: "if I delete this, can I rebuild it?" If yes, it is derived.

Then let changes flow one way, through a log:

```text
app --> [ log of changes ] --> search index
                          \--> cache
                          \--> warehouse
                          \--> the view you think of next year
```

Since everyone reads the same changes in the same order, they all end up agreeing. Writing to each store from your app gives no such promise.

## A bank statement, not a balance

A table stores the **balance**. A log stores the **statement**. From the statement you can always work out the balance. From the balance you can never get back the statement.

- A bug wrote nonsense for a day? Fix the code and replay.
- A new screen needs the data in another shape? Build a new view beside the old one, compare, then switch.
- "Why does it say that?" You can look.

Accountants have worked this way for centuries. They never erase. They add a correction.

**If events are your source of truth**, that is event sourcing. Check a request **before** it becomes an event: once written, "seat 12 was booked" is a fact, and readers cannot refuse it.

## The awkward parts

- **Views are late.** You save, reload, and your change is missing. Show the user their own change right away, or wait for the view to catch up.
- **Forgetting is hard.** A person asks you to delete their data, and it sits in a log that is never edited. Keep personal details outside the log and store only an ID in it. Or encrypt them with a key per person, and delete the key. Ask your lawyers whether that is enough for you.
- **Old events stay forever,** so new code must still read them.

## Check from end to end

Each layer promises to remove duplicates, yet a user who double-clicks still pays twice. To the network, the database and the queue, those were two proper requests.

Only the **ends** know the truth. So create an ID in the user's browser when the form opens, carry it all the way through, and let a unique constraint at the far end refuse the second. This is the **end-to-end argument**. It applies to encryption and to checksums as well.

## Late is fine. Wrong is not.

Two promises are often mixed up:

- **Timeliness:** you see the newest data. Breaking it is annoying, and heals by itself.
- **Integrity:** nothing is lost, doubled or false. Breaking it is a disaster, and never heals.

Most businesses can live with a little lateness, and fix a rare clash by saying sorry: airlines oversell seats and pay compensation. So spend your effort on integrity.

And **verify**. Disks and code do go wrong, silently. Rebuild a view now and then, and compare it. Restore a backup. Add up the accounts.

## Check yourself

1. Is your search index a source or derived? How do you know?
2. A card statement arrives two days late. Another shows a payment twice. Which promise did each break?
3. TCP already removes duplicate packets. Why do you still need a request ID?

<details><summary>Answers</summary>

1. Derived, if you can rebuild it from the database. If some data lives only in the index, you have a problem.
2. The first broke timeliness, and the second broke integrity.
3. TCP works within one connection. If the user reconnects and tries again, it is a new request to TCP.

</details>

**Go deeper:** [Turning the database inside out](https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html) and [End-to-end arguments in system design](https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf) (both free), and the chapters on streams in *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [21. Going global](21-going-global.md)

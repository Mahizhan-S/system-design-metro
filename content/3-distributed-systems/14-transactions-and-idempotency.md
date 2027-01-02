# 14. Transactions across services, and idempotency

**Level:** advanced. **Needs:** [Relational databases](../2-building-blocks/05-relational-databases.md), [Queues and streams](../2-building-blocks/09-queues-and-streams.md) and [Consistency and consensus](13-consistency-and-consensus.md).

An order needs to reserve stock, charge a card and create a shipment. These live in three services. One database transaction cannot cover them, and any step can fail.

**First question: must they be separate?** If two things must always change together, keeping them in one database is the cheapest solution by far.

## Two-phase commit (2PC)

1. **Prepare:** the coordinator asks everyone, "can you commit?" Each one that says yes must be able to do so, and holds its locks.
2. **Commit:** if all said yes, the coordinator tells them to commit. Otherwise all abort.

If the coordinator dies after the yes votes, participants are stuck holding locks. 2PC works inside some databases, where the coordinator itself is replicated (as in Spanner). It is rarely used between independent services, and card networks do not take part in it.

## Sagas

Break it into local transactions, each with a **compensating** action:

| Step | Action | Compensation |
|---|---|---|
| 1 | Reserve stock | Release stock |
| 2 | Charge card | Refund |
| 3 | Create shipment | Cancel shipment |

If step 3 fails, run the compensations for 2 and 1.

- **Choreography:** services react to each other's events. Simple for two or three steps, and hard to follow beyond that.
- **Orchestration:** one coordinator drives the steps and stores its progress. Easier to see and debug. Tools such as Temporal and AWS Step Functions help.

Sagas are not isolated. Others can see the middle state, so model it openly: `PENDING`, `RESERVED`, `CONFIRMED`. Compensation is not undo: a refund appears on a statement, and an email cannot be unsent. Put steps that cannot be undone last. Compensations must themselves be retried until they succeed.

## The dual-write problem

```python
db.save(order)
queue.publish("order_created")   # crash between these lines = event lost
```

Swapping the lines is no better: then the event may describe an order that was never saved.

### Transactional outbox

Write the event to a table **in the same transaction**:

```sql
BEGIN;
INSERT INTO orders (id, ...) VALUES (...);
INSERT INTO outbox (event_id, type, payload) VALUES (...);
COMMIT;
```

A separate process reads the outbox and publishes, by polling or by following the database log (CDC, for example with Debezium). It may publish twice after a crash, so consumers must ignore duplicates. More on [the outbox](https://microservices.io/patterns/data/transactional-outbox.html) and [sagas](https://microservices.io/patterns/data/saga.html).

**Outbox + idempotent consumer** is the workhorse of reliable systems. Learn this pair well.

## Idempotency in detail

Doing it twice has the same effect as once.

| Naturally idempotent | Not idempotent |
|---|---|
| Set status to "paid" | Add 10 to balance |
| Delete item 5 | Send an email |
| Insert with a fixed ID | Insert with a generated ID |

To make any operation idempotent, use a key:

```sql
CREATE TABLE idempotency_keys (
  account_id   BIGINT,
  key          TEXT,
  request_hash TEXT NOT NULL,
  status       TEXT NOT NULL,        -- in_progress, done
  response     JSONB,
  created_at   TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (account_id, key)
);
```

1. Insert the key as `in_progress` and commit. The primary key guarantees that only one request wins.
2. If the key already exists, compare the hash first. If it differs, the client reused a key for a different request: reject it.
3. If it is **done**, return the saved response.
4. If it is **in progress**, return 409 or wait. If it stays that way too long, the first attempt probably crashed: find out how far it got, then finish it.
5. Do the work, and in the **same transaction** save the response and mark the key `done`.

When the work calls an outside provider, it cannot be in your transaction. Pass **your key to the provider** too, so that retrying there is safe. If you crash and are unsure, ask the provider what happened before trying again.

Checking "does it exist?" and then inserting, in two steps, is a race. Rely on the unique constraint.

## Event sourcing and CQRS

**Event sourcing:** store every change as an event and calculate the current state. Gives a full history, as in accounting. Costs: event formats live forever, and queries need separate views.

**CQRS:** separate the write model from one or more read models. Useful when they differ greatly. The read side lags.

They are independent ideas, and most systems need neither. A normal table with an audit log is often enough.

## Reconciliation

Even good designs drift. Regularly compare systems (your ledger against the payment provider, for example) and repair or report differences. Serious financial systems always do this.

## Check yourself

1. Payment succeeded but the shipment failed permanently. What does the saga do?
2. Is "outbox publishes exactly once" true?
3. Where should "send confirmation email" go in the saga?

<details><summary>Answers</summary>

1. Refund, release stock, mark the order cancelled, and tell the customer. Retry each until done.
2. No. It publishes at least once. Consumers remove the duplicates.
3. Last, after everything that can fail, because it cannot be undone.

</details>

**Next:** [Workflows that survive a crash](14b-workflows-that-survive.md)

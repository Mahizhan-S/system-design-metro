# Design a payment system

**Difficulty:** hard. **The hard part:** being correct when you cannot be sure what happened.

## Requirements

**Functional**

- A customer can pay through an outside provider, and get a refund.
- A seller gets their money.
- An accountant can explain every cent.

**Non-functional**

- **A customer is never charged twice, and no payment is lost.**
- An answer, even if it is "pending", comes within 5 seconds at p99.
- 99.95% of payments can be started.
- Assumed: 1 million payments a day.

**Out of scope:** keeping card numbers yourself, and detecting fraud.

## Estimates

1 million a day is only about 12 a second. **Therefore:** this is not a scaling problem. Use one relational database, and spend your effort on failure.

## API and data

```text
POST /v1/payments   { order_id, amount: 10000, currency: "EUR" }  + Idempotency-Key
                    -> 201 { payment_id, status: "PROCESSING" }
GET  /v1/payments/{id}
POST /v1/refunds    { payment_id, amount }                        + Idempotency-Key
```

`payments(id, order_id, amount, currency, status, idempotency_key UNIQUE, provider_ref)`

`ledger_entries(id, payment_id, movement, account, amount, UNIQUE (payment_id, movement, account))`

**The query that matters:** which payments have been `PROCESSING` or `UNKNOWN` for too long? Index the status together with the time.

## Design

```text
Checkout -> Payment service -> Payments DB + outbox
                 |                       |
                 v                       +--> events -> ledger, orders, email
          Provider (cards)
                 |
                 +--> webhooks -> verify signature -> Payment service
Ledger (double entry)  <--- nightly reconciliation ---> provider's files
```

## Deep dives

**States.** `CREATED → PROCESSING → SUCCEEDED | FAILED`, with **UNKNOWN** as a real state. A timeout is **not** a failure. Treating it as one and trying again is how people are charged twice.

**Order of work.**
1. Save the payment as PROCESSING, with an idempotency key.
2. Call the provider with **the same key**.
3. Save the result.

If you crash between 2 and 3, a recovery job finds old PROCESSING **and UNKNOWN** payments and asks the provider what happened. See [Transactions across services, and idempotency](../3-distributed-systems/14-transactions-and-idempotency.md).

**Webhooks** may be repeated, late, out of order or faked. Check the signature, save the raw event, ignore IDs already seen, and only allow valid state changes.

**Double-entry ledger.** Never just change a balance. Each movement writes entries that sum to zero:

| Account | Amount |
|---|---|
| Receivable from the card provider | +100.00 |
| Owed to seller | −97.00 |
| Our fee revenue | −3.00 |

Plus means what we have or are owed. Minus means where it came from: what we owe others, or what we earned. So a minus beside revenue is normal.

Entries are never edited. Corrections are new entries. Balances are sums, perhaps cached. If the total is not zero, you know there is a bug.

Write the entries from the outbox, with a unique key per payment and movement, so that a repeat adds nothing. A zero total does not prove that all is well: entries written twice also sum to zero. Reconciliation finds those.

**Paying sellers** is a second movement with the same rules: save it first, send a key, and treat a timeout as unknown. Entries: Owed to seller +97.00, Our bank account −97.00.

**Money.** Integer minor units plus a currency code. Not all currencies have two decimals: the yen has none.

**Reconciliation.** Each day, compare your ledger with the provider's settlement file. Every difference gets an owner. This catches what all the other measures miss.

**Card data.** Let the provider's form collect it, and keep only tokens.

## Failure

With the provider down: queue if the business allows it, use a second provider, or say clearly that it did not work. Do not move a payment in UNKNOWN to a second provider.

## Push further

How do you split one payment between three sellers and handle a partial refund?

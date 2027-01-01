# Design a payment system

**Difficulty:** hard. **The hard part:** being correct when you cannot be sure what happened.

## Requirements

- Charge customers through an outside provider, refund, and pay sellers.
- **Never charge twice. Never lose a payment.** Every cent can be explained.
- Correctness comes before speed. 1 million payments a day is only about 12/s.

**Therefore:** this is not a scaling problem. Use a relational database and spend your effort on failure.

## Design

```text
Checkout -> Payment service -> Payments DB + outbox
                 |                       |
                 v                       +--> events -> orders, email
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

If you crash between 2 and 3, a recovery job finds old PROCESSING payments and asks the provider what happened. See [chapter 14](../3-distributed-systems/14-transactions-and-idempotency.md).

**Webhooks** may be repeated, late, out of order or faked. Check the signature, save the raw event, ignore IDs already seen, and only allow valid state changes.

**Double-entry ledger.** Never just change a balance. Each movement writes entries that sum to zero:

| Account | Amount |
|---|---|
| Customer payments receivable | +100.00 |
| Owed to seller | −97.00 |
| Our fee revenue | −3.00 |

Entries are never edited. Corrections are new entries. Balances are sums, perhaps cached. If the total is not zero, you know there is a bug.

**Money.** Integer minor units plus a currency code. Not all currencies have two decimals: the yen has none.

**Reconciliation.** Each day, compare your ledger with the provider's settlement file. Every difference gets an owner. This catches what all the other measures miss.

**Card data.** Let the provider's form collect it, and keep only tokens.

## Failure

With the provider down: queue if the business allows it, use a second provider, or say clearly that it did not work. Do not move a payment in UNKNOWN to a second provider.

## Push further

How do you split one payment between three sellers and handle a partial refund?

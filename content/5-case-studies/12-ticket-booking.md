# Design ticket booking

**Difficulty:** medium to hard. **The hard part:** selling each seat once while millions want it.

## Requirements

**Functional**

- A user can look at events and at a map of the free seats.
- A user can hold seats for 10 minutes, and pay for them.

**Non-functional**

- **A seat is never sold twice.**
- Holding a seat answers in under 500 ms at p99, even in the first minute.
- 99.95% during a sale. The seat map may be 5 seconds old.
- Assumed: 2 million people arrive in one minute for 50,000 seats.

**Out of scope:** resale, and refunds after the event.

## Estimates

Only 50,000 sales will happen, yet 2 million people arrive in the same minute, or about 33,000/s. **Therefore:** the challenge is contention and fairness, not data size.

## API and data

```text
GET  /v1/events/{id}/seats                                  -> the seat map, a few seconds old
POST /v1/holds      { "seats": ["A12", "A13"] }             -> 201 { hold_id, expires_at }, or 409
POST /v1/orders     { hold_id, payment }  + Idempotency-Key -> 201 { order_id }
```

`seats(id, event_id, status, held_by, hold_expires)` and `orders(id, user_id, event_id, status)`

**The query that matters:** change this one seat, but only if it is still free. That needs a database with transactions.

## Design

```text
User -> CDN -> Waiting room -> Booking service -> Database (seats)
                                     +--> Payment provider
Browsing -> cache / search index  (may be a few seconds old)
```

## Deep dives

**Holding a seat.**

```sql
UPDATE seats
SET status = 'held', held_by = :user, hold_expires = now() + interval '10 minutes'
WHERE id = :seat
  AND (status = 'available' OR (status = 'held' AND hold_expires < now()));
```

One row changed: it is yours. Because expired holds are treated as available in the query itself, correctness does not depend on a cleanup job running on time.

For several seats, use one transaction. First lock the rows in a fixed order (`SELECT ... ORDER BY id FOR UPDATE`), or two buyers can deadlock. Then update them. If fewer rows changed than seats requested, roll back everything.

**Why not a Redis lock with an expiry?** It can work as a fast first filter, but the lock and the seat are then in two systems that may disagree. The database must make the final decision.

**Payment finishes after the hold has expired.** Extend the hold when payment starts. When confirming, check that the hold is still yours. If it is not, refund automatically.

**Waiting room.** Let people in at the rate the system can handle. Give each a signed place in the queue. This protects the database, and is fairer than rewarding whoever refreshes fastest. Randomising everyone who arrives before opening means that being a millisecond faster, which bots are good at, no longer helps.

**Seat map.** Send updates with SSE, a few seconds old at most. If someone clicks a taken seat, the hold fails politely.

**General admission.** With no assigned seats, one counter row is a hot spot. Split the stock into several counters, or create a row per ticket and use `FOR UPDATE SKIP LOCKED`.

## Failure

If payment is down, stop admitting people from the waiting room and extend existing holds.

## Push further

How do you stop resellers' bots without blocking real fans?

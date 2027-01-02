# Design ticket booking

**Difficulty:** medium to hard. **The hard part:** selling each seat once while millions want it.

## Requirements

- Browse events, choose seats, pay. A chosen seat is held for 10 minutes.
- **Never sell a seat twice.** Browsing may be slightly out of date.
- Popular sale: 2 million people for 50,000 seats.

## Estimates

Only 50,000 sales will happen, yet 2 million people arrive in the same minute, or about 33,000/s. **Therefore:** the challenge is contention and fairness, not data size.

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

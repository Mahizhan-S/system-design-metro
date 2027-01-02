# Design a URL shortener

**Difficulty:** easy. **The hard part:** unique short codes, and very fast reads.

## Requirements

**Functional**

- A user can turn a long address into a short one, with a name of their own if they like.
- Anyone who opens the short address lands on the long one.
- The owner can see how often a link was opened, and give it an end date.

**Non-functional**

- Redirects answer in under 100 ms at p99.
- 99.99% of redirects succeed: a dead link is a broken poster, email or ad.
- A link that was confirmed is never lost. It may take a moment to work everywhere.
- Assumed: 100 million new links a month, 100 opens for each.

**Out of scope:** accounts and payment, and detailed visitor statistics.

## Estimates

100 million new links a month is about 39 writes/s. At 100 reads per write, about 3,900 reads/s, or about 12,000/s at a 3x peak. Five years is 6 billion links × 500 bytes = 3 TB. **Therefore:** one database with replicas is enough, and a cache handles reads.

## API and data

```text
POST /v1/links   { "url": "https://...", "alias": null, "expires_at": null }  -> 201 { "code": "aZ3kP9x" }
GET  /{code}     -> 302 Location: https://...
```

`links(code PRIMARY KEY, long_url, owner_id, created_at, expires_at)`

`link_clicks(code, day, clicks, PRIMARY KEY (code, day))`

## Design

```text
Browser -> CDN/edge -> LB -> Link service -> Cache -> Database
                                  |
                                  +--> click events -> Queue -> Counter -> link_clicks
```

## Deep dives

**Making codes.** With 62 characters, 7 places give 62⁷ ≈ 3.5 trillion codes.

| Option | Good | Bad |
|---|---|---|
| Hash the URL, take 7 characters | No coordination | Collisions: must check and retry |
| Random code | Cannot be guessed | Same check, rarely needed |
| Counter in base 62 | Never collides | Easy to guess and enumerate |

**Choice:** a counter, with servers taking blocks of 1,000 numbers so they rarely coordinate, then a reversible scramble before encoding to hide the order. Random with a unique constraint is also a good answer.

**Custom names** live in the same table, so a generated code can meet a name that somebody already chose. Keep the unique constraint with every method. If a generated code is taken, use the next one. If a custom name is taken, answer `409 Conflict`.

**Ready-made keys.** Another option is to generate random codes in advance and keep them in a table of unused keys. Creating a link then takes one, with no collisions to check. Two servers must not take the same one, so claim it in a single step:

```sql
DELETE FROM unused_keys
WHERE code = (SELECT code FROM unused_keys LIMIT 1 FOR UPDATE SKIP LOCKED)
RETURNING code;
```

To claim a thousand at a time, `=` is not enough, because it accepts one row only. Use this form:

```sql
WITH claimed AS MATERIALIZED (
  SELECT code FROM unused_keys LIMIT 1000 FOR UPDATE SKIP LOCKED
)
DELETE FROM unused_keys USING claimed
WHERE unused_keys.code = claimed.code
RETURNING unused_keys.code;
```

If the server crashes, its unused keys are lost, and with trillions available that is fine.

**Expired links.** A background job deletes the long URL but keeps the code, marked as expired. Redirects check the date too, so a late job does no harm. Never give an old code to somebody new: printed links and old emails would suddenly lead to a stranger's page.

**Same URL, two people.** Give each their own code. Otherwise one owner's expiry date or deletion breaks the other's link.

**301 or 302?** Browsers may cache a 301 permanently: less load, but you lose click counts and cannot change the target. Use 302 when you need either.

**Reads.** Popularity is very uneven, so a small cache serves most requests. Cache "not found" briefly too.

**Clicks.** Do not update a counter in the redirect. Send an event and count in the background.

**Abuse.** Short links hide dangerous sites. Check against blocklists at creation and again later, and rate limit creation.

## Failure

If the cache is down, the database and its replicas take up to 12,000 reads/s by primary key, which they can manage. If analytics is down, redirects must carry on.

## Push further

How would you support 100x the reads? How would you let a customer use their own domain?

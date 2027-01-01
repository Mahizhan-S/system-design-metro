# Design a URL shortener

**Difficulty:** easy. **The hard part:** unique short codes, and very fast reads.

## Requirements

- Turn a long URL into a short one, and redirect visitors.
- Optional custom names and expiry dates. Basic click counts.
- Redirects under 100 ms at p99, highly available. A new link may take a moment to work everywhere.

## Estimates

100 million new links a month is about 39 writes/s. At 100 reads per write, about 3,900 reads/s. Five years is 6 billion links × 500 bytes = 3 TB. **Therefore:** one database with replicas is enough, and a cache handles reads.

## API and data

```text
POST /v1/links   { "url": "https://...", "alias": null, "expires_at": null }  -> 201 { "code": "aZ3kP9x" }
GET  /{code}     -> 302 Location: https://...
```

`links(code PRIMARY KEY, long_url, owner_id, created_at, expires_at)`

## Design

```text
Browser -> CDN/edge -> LB -> Redirect service -> Cache -> Database
                                   |
                                   +--> click events -> Queue -> Analytics
```

## Deep dives

**Making codes.** With 62 characters, 7 places give 62⁷ ≈ 3.5 trillion codes.

| Option | Good | Bad |
|---|---|---|
| Hash the URL, take 7 characters | No coordination | Collisions: must check and retry |
| Random code | Cannot be guessed | Same check, rarely needed |
| Counter in base 62 | Never collides | Easy to guess and enumerate |

**Choice:** a counter, with servers taking blocks of 1,000 numbers so they rarely coordinate, then a reversible scramble before encoding to hide the order. Random with a unique constraint is also a good answer.

**Ready-made keys.** Another option is to generate random codes in advance and keep them in a table of unused keys. Creating a link then takes one, with no collisions to check. Two servers must not take the same one, so claim it in a single step:

```sql
DELETE FROM unused_keys
WHERE code = (SELECT code FROM unused_keys LIMIT 1 FOR UPDATE SKIP LOCKED)
RETURNING code;
```

Each server can claim a thousand at a time. If it crashes, those are lost, and with trillions available that is fine.

**Expired links.** A background job removes them, and redirects check the date too, so a late job does no harm. Avoid giving an old code to somebody new: printed links and old emails would suddenly lead to a stranger's page.

**Same URL, two people.** Give each their own code. Otherwise one owner's expiry date or deletion breaks the other's link.

**301 or 302?** Browsers may cache a 301 permanently: less load, but you lose click counts and cannot change the target. Use 302 when you need either.

**Reads.** Popularity is very uneven, so a small cache serves most requests. Cache "not found" briefly too.

**Clicks.** Do not update a counter in the redirect. Send an event and count in the background.

**Abuse.** Short links hide dangerous sites. Check against blocklists at creation and again later, and rate limit creation.

## Failure

If the cache is down, the database takes 3,900 reads/s by primary key, which it can manage. If analytics is down, redirects must carry on.

## Push further

How would you support 100x the reads? How would you let a customer use their own domain?

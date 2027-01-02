# 04. Designing APIs

**Level:** beginner. **Needs:** [Networking and the web](02-networking-and-the-web.md).

An API is a promise. Databases and code can be replaced quietly, but once other people call your API, changing it breaks them.

## Three main styles

| | REST | gRPC | GraphQL |
|---|---|---|---|
| Model | Resources and HTTP methods | Function calls with typed messages | Client asks for exactly the fields it wants |
| Format | Usually JSON | Protocol Buffers (binary) | JSON |
| Strength | Simple, universal, cacheable | Fast, strict contract, streaming | One request for complex screens |
| Weakness | Too many or too few fields per call | Needs a proxy for browsers | Hard to cache, limit and secure |
| Use for | Public APIs, most web apps | Service to service | Many different clients with rich data |

Default: REST at the edge, gRPC between internal services if you have enough of them to care.

## Good REST design

```text
POST   /v1/orders               create
GET    /v1/orders/o_123         read one
GET    /v1/orders?status=open   list, filtered
PATCH  /v1/orders/o_123         update some fields
POST   /v1/orders/o_123/cancel  an action that is not simple CRUD
```

- Nouns in paths, verbs in methods.
- Return errors with a stable code a program can check, plus text for a human:

```json
{ "error": { "code": "insufficient_stock", "message": "Only 2 left.", "request_id": "r_9f2" } }
```

- Take the user's identity from the authentication token, never from a `user_id` in the body. Trusting the body lets anyone act as anyone.

## Pagination

**Offset:** `?limit=20&offset=10000`. Easy, and lets you jump straight to page 501. But the database reads and discards 10,000 rows, and if items are added or deleted while someone is paging, they see duplicates or miss items.

**Cursor:** `?limit=20&after=<opaque cursor>`. The cursor encodes the last item seen. The query is below. If you have never seen SQL, come back to it after [Relational databases](../2-building-blocks/05-relational-databases.md):

```sql
SELECT * FROM posts
WHERE (created_at, id) < (:last_created_at, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

In PostgreSQL, with an index on `(created_at, id)`, this is equally fast at any depth. MySQL accepts the same query but does not use the index well for it, so there write `WHERE created_at <= :last_created_at AND (created_at < :last_created_at OR id < :last_id)`. The `id` breaks ties between equal timestamps. Use cursors for feeds and large lists.

## Idempotency keys

The client sends a charge request and the connection drops. Was the card charged? The client must retry, and the retry must not charge twice.

```text
POST /v1/charges
Idempotency-Key: 7f9c-...      (made by the client, one per user intention)
```

The server stores the key with the result. If the work is only in your own database, do both in the same transaction. If you call an outside payment provider, that is not possible, so pass the key on to the provider too. On a repeat, the server returns the stored result. Details and edge cases are in [Transactions across services, and idempotency](../3-distributed-systems/14-transactions-and-idempotency.md), and Stripe explains its approach [here](https://stripe.com/blog/idempotency).

## Slow operations

If work takes more than a second or two, do not hold the connection:

```text
POST /v1/exports          -> 202 Accepted  { "id": "x_1", "status": "pending" }
GET  /v1/exports/x_1      -> { "status": "done", "url": "..." }
```

Clients poll, or you call their **webhook**. Sign webhooks, so that receivers can check they really come from you. They may also arrive twice or out of order. So give each an event ID and a time, and tell receivers to ignore duplicates and to fetch the current state when order matters.

## Changing an API safely

- **Safe:** adding an optional request field or a new response field.
- **Breaking:** removing or renaming a field, changing a type, making an optional field required, or changing meaning.

For breaking changes, run both versions, measure who still uses the old one, announce a date, then remove it.

## Rate limits

Protect the service by limiting each caller. Return `429` with `Retry-After`. The algorithms are covered in the [rate limiter case study](../5-case-studies/02-rate-limiter.md).

## Check yourself

1. Why is `GET /deleteUser?id=5` dangerous?
2. Your feed uses offset pagination and users complain about seeing posts twice. Why?
3. Who creates the idempotency key, and when is a new one made?

<details><summary>Answers</summary>

1. GET is supposed to be safe. Crawlers, browser prefetching and caches may call it on their own.
2. New posts at the top push older ones down, so the last items of page 1 become the first of page 2.
3. The client, once per user intention. Retries reuse it. A new purchase gets a new key.

</details>

**Next:** [05. Relational databases](../2-building-blocks/05-relational-databases.md)

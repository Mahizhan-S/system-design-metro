# One full answer, minute by minute

**Difficulty:** easy. **The hard part:** showing how you think, in 45 minutes.

[The design method](00-the-method.md) says what to do. Here you watch somebody do it. The question: **"Design an app to book a table in a restaurant."** Cover each part, try it yourself, then read on.

## Minutes 0 to 5: requirements

> "Before I draw anything, I would like to agree on what we are building."

**Functional**

- A guest can see which tables are free for a date and a number of people.
- A guest can book a table, and cancel it.
- A restaurant can see its bookings for the day.

**Non-functional**

- A table is never booked twice for the same time.
- Free tables appear in under 300 ms at p99. They may be a few seconds old.
- 99.9% of requests succeed. A confirmed booking is never lost.
- Assumed: 50,000 restaurants, 1 million bookings a day, 100 looks for each booking.

**Out of scope:** payment, reviews, and choosing the best restaurant for you.

> "Is that the right focus, or is something more important to you?"

That last question is worth points. The interviewer may now tell you where they want to go.

## Minutes 5 to 8: estimates

- Bookings: 1 million a day ≈ **12 a second**.
- Looks: 100 million a day ≈ 1,200 a second, or about **3,500 at the peak**.
- Storage: 365 million bookings a year × 500 bytes ≈ **180 GB a year**.

> "**Therefore** one relational database can take all the writes. The reads are the larger part, and they may be slightly old, so a cache helps. I do not need sharding."

Saying what you do *not* need is as useful as saying what you do.

## Minutes 8 to 13: data and API

To keep it simple, each table is offered in fixed two-hour slots.

```text
GET    /v1/restaurants/{id}/free?date=2027-03-04&people=4
POST   /v1/bookings       { table_id, slot, people }   + Idempotency-Key
DELETE /v1/bookings/{id}
```

`tables(id, restaurant_id, seats)`

`bookings(id, table_id, slot, guest_id, status, UNIQUE (table_id, slot) WHERE status = 'confirmed')`

> "The main question is: which tables of **one restaurant** are free on **one day**? So I look bookings up by table and time."

## Minutes 13 to 23: the big picture

```text
Guest -> Load balancer -> Booking service -> Database -> Replica
                               |
                               +--> Cache
                               +--> Queue -> Mailer
```

Follow **one** request with your finger, and talk:

> "A guest looks at Friday. The service asks the cache. If nothing is there, it reads the database and keeps the answer for five seconds. Then the guest books. That write always goes to the database, never to the cache. The confirmation email goes through a queue, so a slow mail server does not hold up the booking."

Name each box by its **job** first ("something that remembers answers"), then by a product if asked. Write on each arrow what travels, such as "free tables?", not "uses".

Now all three features work. Only then improve it.

## Minutes 23 to 40: go deep

> "The hard part is two people booking the same table in the same second. I see two ways."

| | Lock the table while the guest decides | Let the database refuse the second booking |
|---|---|---|
| Good | The guest cannot be disappointed at the end | Simple, and always right |
| Bad | Locks that nobody releases, and a timer to manage | The slower guest sees "sorry, just taken" |

> "I choose the second. A unique rule on table and time means the database accepts one and refuses the other, even if my code has a bug. What I give up: sometimes a guest sees a table that has just gone. For a restaurant that is acceptable. For concert tickets I would hold the seat instead."

A second deep dive, if there is time: the guest presses "Book", and the reply gets lost. The **idempotency key** makes sure that trying again returns the same booking and not a second one.

## Minutes 40 to 45: what breaks?

- **The cache dies:** reads go to the replicas. Slower, and still right.
- **The database leader dies:** nobody can book for about a minute, until a copy takes over. The copy must already have every confirmed booking, so we wait for one copy on each write.
- **I would watch:** failed bookings, p99 of free tables, and the age of the oldest waiting email.
- **Ten times more:** more replicas first. Later, split by city.
- **I left out:** payment, and waiting lists.

## What made it good

- It asked first, and wrote the answers down.
- Every box had a reason from the first list.
- It offered two options and said what the choice costs.
- It was finished before it was clever.

## The same thing at work

There is no clock, but the page is the same: problem, goals, what is not included, a picture, options, decision, risks, and how you will release it. One or two pages are enough.

For the picture, draw one level at a time. The [C4 model](https://c4model.com/) has a good habit for this: one diagram for everybody (people and systems), and another for engineers (apps and databases). C4 calls those apps and databases "containers", which has nothing to do with Docker.

## Push further

1. Ten minutes are left and your design is not complete. What do you do?
2. An arrow in your diagram says "uses". Improve it.
3. The restaurant now wants bookings of any length, not fixed slots. What happens to your unique rule?

<details><summary>Answers</summary>

1. Finish the simple path for every feature. Then name the deep dive you would do next, and why.
2. Say what travels: "asks for free tables, waits for the list".
3. Two bookings may now overlap without being equal, so "unique" is not enough. PostgreSQL has an exclusion constraint for overlapping times. Or lock the table's row while you check and save.

</details>

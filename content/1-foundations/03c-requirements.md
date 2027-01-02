# What should it do, and how well?

**Level:** everyone. **Needs:** [How slow is slow?](03b-measuring-speed.md)

This is the first five minutes of every interview, and the most expensive mistake at work. Build the wrong thing perfectly, and it is still the wrong thing.

## Three lists

| List | Question | Photo app |
|---|---|---|
| **Functional** | What can a user do? | "A user can post a photo" |
| **Non-functional** | How well, and for how many? | "The feed opens in 200 ms for 99% of requests" |
| **Constraints** | What can we not choose? | Two developers, $500 a month, data stays in the EU |

Non-functional does not mean "less important". Two apps with the same features, one for 50 colleagues and one for 500 million people, need completely different designs.

## Find the functional ones

Walk through one person's day, from opening the app to closing it. Say each step as **"a user can ..."**.

You will get twenty. Keep the three without which the product makes no sense. Write the others under **"not now"**, and say that list aloud. It saves more time than any clever technology.

## Find the non-functional ones

Nobody says "I need p99 under 200 ms". They say "it must be fast". So ask:

| Ask | You learn |
|---|---|
| How many people in the busiest minute? | Load |
| How long before they give up? | Latency |
| What does one hour of downtime cost? | Availability |
| What may never be lost? | Durability |
| How old may the data on the screen be? | Consistency |
| Who must not see this? Which laws apply? | Security and privacy |

Ask for each **feature**, not for the whole system. Paying and "you may also like" need very different answers.

**If nobody knows,** propose a number yourself and write "assumed" beside it. A wrong number can be corrected. A missing one is only found later.

## Write them so they can be tested

A good sentence has four parts: **what** happens, **under what load**, **which number**, and **where you measure**.

| Weak | Better |
|---|---|
| The feed is fast | The feed answers in under 200 ms for 99% of requests, at 70,000 requests a second, measured at the server |
| Always up | 99.9% of requests succeed each month. That allows about 43 minutes of full outage |
| Safe | No confirmed order is lost if one machine dies |
| Scalable | Ten times today's orders, with more machines and no new design |

Now anyone can check whether you are done.

## From requirement to design

This is why the numbers matter. Each one pushes the design in a direction:

| Requirement | Pushes you towards |
|---|---|
| 100 reads for every write | A cache, or read replicas |
| May be one minute old | A cache is allowed at all |
| No confirmed write is lost | A second copy, in another building, before you say "saved" |
| 99.99% of requests succeed | No single point of failure, and automatic failover |
| Everyone arrives at 10:00 | A queue or waiting room, and machines started beforehand |
| Data stays in the EU | Where you may store and copy it |
| Two developers | One simple program, not twenty services |

It works backwards too. Point at any box in a design and ask, "Which requirement needs you?" If there is no answer, remove the box.

## They fight each other

Every extra nine costs more. Waiting for a second copy is safer, and slower. You cannot have the best of everything, so choose the **three** that matter most and say what you give up. [Thinking like an architect](../4b-architect/24-thinking-like-an-architect.md) continues from here.

## At work: one scenario per quality

Architects often write the important ones as a **quality scenario**, with six parts:

| Part | Example |
|---|---|
| Source | A customer |
| Event | pays for an order |
| Conditions | while the main database has just failed |
| Part affected | Checkout |
| Response | The payment goes through on the standby |
| Measure | within 30 seconds, and no order is lost |

It reads like a test, and you should run it as one.

## Common mistakes

- Copying the numbers of a famous company. You are not them yet.
- "As many nines as possible". Somebody pays for each one.
- Mixing up **availability** (can I use it now?) and **durability** (is my data still there?).
- Writing "use Kafka" as a requirement. That is a solution. Ask what it is for.

## Check yourself

1. Improve "search must be fast".
2. "A user can export their data" and "the export is ready within 10 minutes". Which is which, and what does the second one allow?
3. The client wants 99.999%. What do you ask?

<details><summary>Answers</summary>

1. For example: 95% of searches answer in under 300 ms, at 2,000 searches a second, measured at the server.
2. Functional, then non-functional. Ten minutes allows a queue and a worker, so nobody has to wait with an open page.
3. Which part needs it, what an hour of downtime costs, and whether they will pay for it. It allows about 26 seconds of downtime a month.

</details>

**Go deeper (free):** [Service level objectives](https://sre.google/sre-book/service-level-objectives/) from Google, and [How to specify quality requirements](https://quality.arc42.org/articles/specify-quality-requirements) from arc42.

**Next:** [04. Designing APIs](04-designing-apis.md)

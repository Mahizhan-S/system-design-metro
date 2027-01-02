# 24. Thinking like an architect

**Level:** advanced. **Needs:** the Foundations, Building blocks and Distributed systems lines.

> **Source.** The first three lessons of this line draw on ideas from *Fundamentals of Software Architecture*, 2nd edition, by Mark Richards and Neal Ford (O'Reilly). Here they are explained in my own words, with my own examples. The book goes much further. Worth owning if you want to become an architect.

So far you have learned parts. An architect decides which parts are worth having.

## Three laws

Richards and Ford propose three laws:

1. **Everything in software architecture is a trade-off.** If you see only advantages, you have not finished looking.
2. **Why is more important than how.** Anyone can read how from the diagram. The reasons disappear unless someone writes them down.
3. **Most decisions are on a spectrum, not binary.** "Monolith or microservices?" has many stops in between.

Trade-offs also have to be weighed again each time. Last year's good answer came from last year's team, traffic and budget.

## Choose few qualities

Scalability, security, testability, low cost, speed of change: you want all of them, and each one adds complexity. They also fight. Encryption costs speed. Flexibility costs simplicity.

So pick the **three** that decide whether this system succeeds, and say openly which ones you will not optimise. The skill is translation:

| The business says | You hear |
|---|---|
| "It must be in the shops before school starts" | Ease of change, testing and deployment |
| "Two hospitals will share one system from June" | Integration, clear data formats, security |
| "Tickets go on sale at 10:00 sharp" | **Elasticity**: a sudden jump, which differs from steady growth |
| "The regulator audits us each year" | Auditability, security, data retention |
| "One developer will look after it" | Simplicity, and low running cost |

Some needs are never stated because everyone assumes them, such as security and availability. Raise them yourself.

## Coupling: what breaks together

A handy test: two things are coupled if changing one might break the other.

- **Static coupling** is the wiring: a shared database, a shared library.
- **Dynamic coupling** is the conversation at run time: one service waiting for another.

Coupling is not evil. Inside a module, closeness is healthy. The **farther apart** two things are, the looser their connection should be.

### The quantum

The book's most useful idea may be the **architecture quantum**: a part that can be deployed alone, does one job well, and has little static coupling to the outside. Parts that must wait for each other at run time also count as one, because they slow down and fail together. Count them in your system.

Twelve services sharing one database are **one** quantum. If the database stops, they all stop. Its limit is a limit for all of them, whatever the diagram says.

Why count? If every part of the system needs the same qualities, one quantum (a monolith) is fine. Think of exam results day. The results page needs huge scale for one morning, while the office that enters the marks needs strict accuracy all year. Then you need at least two, and so a distributed design.

### Stamp coupling

A label printer needs a parcel's address and receives its whole 40 KB history. At 3,000 calls a second that is 120 MB/s to deliver addresses. Return only what is needed.

## The fallacies of distributed computing

A classic list of false beliefs, begun at Sun Microsystems in the 1990s:

1. The network is reliable.
2. Latency is zero.
3. Bandwidth is infinite.
4. The network is secure.
5. The topology never changes.
6. There is one administrator.
7. Transport is free.
8. The network is all the same.

Read your design against the list. Each unhandled item is a future incident.

## Keep the design true: fitness functions

A rule on a wiki is forgotten in a month. A **fitness function** checks the architecture automatically:

- A build test that fails if `orders` imports from `billing`'s internals.
- A test that fails if p95 latency is above 300 ms.
- A nightly check that every service has an owner and a runbook.

## Check yourself

1. Eight services use one shared customer library and one database. How many quanta?
2. "Our system must be scalable, secure, fast, cheap, flexible and simple." What do you reply?
3. Steady growth of 10% a month, and a crowd arriving at 10:00. Which is scalability and which is elasticity?

<details><summary>Answers</summary>

1. One, because of the shared database.
2. "Which three matter most if we can't have them all?" Then design for those.
3. Growth is scalability. The crowd is elasticity.

</details>

**Next:** [25. A field guide to architecture styles](25-architecture-styles-field-guide.md)

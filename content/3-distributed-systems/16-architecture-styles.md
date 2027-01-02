# 16. Architecture styles

**Level:** intermediate to advanced. **Needs:** [Designing APIs](../1-foundations/04-designing-apis.md), [Queues and streams](../2-building-blocks/09-queues-and-streams.md) and [Transactions across services, and idempotency](14-transactions-and-idempotency.md).

## Monolith, modular monolith, microservices

| | Monolith | Modular monolith | Microservices |
|---|---|---|---|
| Deployed as | One unit | One unit, strict internal boundaries | Many units |
| Calls | Functions (nanoseconds) | Functions | Network (can fail) |
| Transactions | Easy | Easy | Sagas |
| Independent deploys | No | No | Yes |
| Operating cost | Low | Low | High |
| Main risk | Becomes tangled | Needs discipline | Distributed complexity |

Microservices mostly solve an **organisational** problem: many teams blocking each other. With 8 engineers, you would pay the cost without the benefit.

**Recommended path:** modular monolith first, then split out a part when it has a clear reason, such as a different scaling need, a different team, or stronger isolation. Martin Fowler makes the same case in [MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html).

### Drawing the boundaries

Split by **business capability** (orders, billing, catalogue), not by technical layer (a "database service"), and not one service per database table. Good signs:

- Most changes touch one service.
- Each service **owns its data**. Others ask through its API or events, never its tables.
- It still does something useful when its neighbours are down.

A **distributed monolith** has services that must be deployed together, or share a database. It has the costs of both styles and the benefits of neither.

## Synchronous and asynchronous

Chained synchronous calls multiply failure and add up latency. Six services at 99.9% in a chain give about 99.4%.

- Use synchronous calls when the caller needs the answer now.
- Use events for everything that can happen later.
- Call in parallel where possible.

Event-driven systems are loosely coupled, and harder to follow: no single place shows the whole process. Invest in tracing and an event catalogue.

## Serverless

You supply functions and the provider runs and scales them.

- Good for uneven traffic, glue code and small teams.
- Watch for cold starts, time limits, exhausted database connections, and cost at steady high volume.

## Containers and Kubernetes

A **container** packages an app with what it needs. **Kubernetes** runs containers over many machines: it restarts, scales, and rolls out. It is powerful and has a large learning and operating cost. A managed container service is enough for many teams.

## Finding services

Servers come and go, so names must map to current addresses: a registry (Consul, etcd), DNS, or Kubernetes Services.

## Multi-tenancy

Serving many business customers from one system:

| Model | Isolation | Cost | Fits |
|---|---|---|---|
| Shared tables with `tenant_id` | Lowest | Lowest | Many small customers |
| Schema per tenant | Middle | Middle | Hundreds of customers |
| Database per tenant | Highest | Highest | Few, large or regulated customers |

In shared tables, a forgotten `WHERE tenant_id = ?` leaks data. Enforce it centrally, for example with PostgreSQL row-level security. Connect as a user that does not own the tables, because owners skip these rules by default. Add limits per tenant to control **noisy neighbours**.

## Replacing an old system

**Strangler pattern:** put a proxy in front, move one feature at a time, and retire the old system when nothing uses it. Complete rewrites in one step often fail, because the old system contains rules nobody remembers.

## Writing designs down

For real work, a design document needs: the problem, goals and **non-goals**, options considered, the decision and its reasons, risks, rollout and rollback. Record individual choices as short [ADRs](https://adr.github.io/). Use the [C4 model](https://c4model.com/) for diagrams at consistent levels of zoom.

## Check yourself

1. Two services read the same table. What is wrong?
2. Your 6-person startup wants 15 microservices. What do you advise?
3. Checkout calls inventory, pricing, payment, email and analytics in turn. Improve it.

<details><summary>Answers</summary>

1. Neither can change the schema alone, and no one owns the rules for the data.
2. A modular monolith, with a separate worker for slow jobs. Split later when there is evidence.
3. Call inventory and pricing in parallel, then payment. Send email and analytics through an outbox event.

</details>

**Next:** [17. Running systems in production](17-running-in-production.md)

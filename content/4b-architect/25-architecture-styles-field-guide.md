# 25. A field guide to architecture styles

**Level:** advanced. **Needs:** [Architecture styles](../3-distributed-systems/16-architecture-styles.md) and [Thinking like an architect](24-thinking-like-an-architect.md).

> **Source.** The set of styles follows *Fundamentals of Software Architecture*, 2nd edition (Richards and Ford). The descriptions, ratings and examples are my own.

A style is the overall shape of a system. Naming one tells an experienced listener a great deal at once.

## Two questions first

**How is the top level divided?**
- *By technical role:* presentation, logic, data. One feature touches every layer.
- *By business area:* orders, billing, delivery. One feature stays in one place. This suits most teams, and makes splitting later easier.

**One deployment or many?** Many gives independent scaling and failure. It also brings every problem in the Distributed systems line.

## Single deployment

### Layered
Presentation → logic → data. Everyone knows it, and it is cheap and quick to start.
**Watch for:** requests passing through layers that do nothing. If that is most of them, the layers are not helping.
**Fits:** small apps, tight budgets, and when you do not know yet.

### Modular monolith
One deployment, divided by business area, with enforced boundaries.
**Watch for:** boundaries rotting, since a direct call is always easy. Test them automatically.
**Fits:** most new products.

### Pipeline
Steps joined by one-way pipes: read → clean → transform → write.
**Watch for:** two-way conversations, which it does badly.
**Fits:** data processing, build systems, media conversion.

### Microkernel (plug-in)
A small core with plug-ins. Browsers and code editors work this way.
**Watch for:** the core changing often, which breaks every plug-in.
**Fits:** products customised per customer or country, such as tax rules.

## Many deployments

### Service-based
A handful of large services by business area, often sharing one database.
**Watch for:** schema changes affecting every service.
**Fits:** a practical middle point. You get separate deployments and mostly keep database transactions. Often overlooked, and often right. [Services and how to split them](../3-distributed-systems/16-architecture-styles.md) warns about sharing a database. Here it can work, because there are only a few large services and someone owns the schema.

### Event-driven
Components react to events rather than calling one another.
**Watch for:** nobody being able to say what happens after an order is placed. Error handling needs real design.
**Fits:** high volumes, unpredictable load, many independent reactions to one fact.

### Space-based
Each processing unit keeps the working data **in memory**, copied between units, and writes reach the database later. This removes the database from the request path.
**Watch for:** conflicting updates in two units, difficult testing and high cost.
**Fits:** extreme, sudden load, such as ticket sales.

### Orchestration-driven SOA
The enterprise style of the 2000s: shared services for everything, and a central bus. Reuse was the goal, and coupling was the result.
**Lesson:** maximum reuse means everything depends on everything. Know it so you recognise it.

### Microservices
Small services, each with its own data, independently deployed.
**Watch for:** services too small, so that each request needs ten of them.
**Fits:** many teams, parts with very different needs, and mature automation.

## Side by side

My own rough ratings, from ● (weak) to ●●●●● (strong). Argue with them.

| Style | Simple and cheap | Easy to change | Scales | Survives failure |
|---|---|---|---|---|
| Layered | ●●●●● | ●● | ● | ● |
| Modular monolith | ●●●●● | ●●● | ● | ● |
| Pipeline | ●●●●● | ●●● | ● | ● |
| Microkernel | ●●●●● | ●●● | ● | ● |
| Service-based | ●●●● | ●●●● | ●●● | ●●●● |
| Event-driven | ●● | ●●●● | ●●●●● | ●●●●● |
| Space-based | ● | ●●● | ●●●●● | ●●● |
| Microservices | ● | ●●●●● | ●●●●● | ●●●●● |

No row is strong everywhere. That is the first law again.

## How to choose

1. Which three qualities matter most?
2. Do all parts need the same ones? If so, stay with one deployment.
3. Where does the data live, and what must change together?
4. Synchronous or asynchronous? **Start synchronous**, and use asynchronous where you have a reason.
5. Can your team operate it?

Mixing is normal: a modular monolith with an event-driven reporting part is a fine design.

## Check yourself

1. A payroll program is sold in 30 countries, each with its own tax rules. Which style?
2. A team of 10 wants separate deployments but needs joins and transactions. Which style?
3. In a tax return, almost every answer changes what the next pages ask. Why does that suit microservices badly?

<details><summary>Answers</summary>

1. Microkernel: one core and a plug-in per country.
2. Service-based, with a shared database.
3. The pages depend heavily on each other. Splitting them turns natural closeness into network calls.

</details>

**Next:** [26. Decisions, risk and people](26-decisions-risk-and-people.md)

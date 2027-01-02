# 01. What system design is

**Level:** beginner. **Needs:** nothing. Basic programming helps.

## The idea

Writing a program answers "how do I make this work?" System design answers a different question: "which pieces do I need, how do they talk, and what happens when there are a million users or one piece breaks?"

Think of a restaurant. One person cooking for a friend needs no design. A restaurant serving 500 people a night needs a host, waiters, a ticket rail, several cooking stations, a fridge and a plan for when the oven dies. The recipes did not change. The organisation around them did.

| Restaurant | Software |
|---|---|
| Host seating guests evenly | Load balancer |
| Waiters | Application servers |
| Ticket rail | Message queue |
| Prepped ingredients on the counter | Cache |
| Storeroom | Database |
| A second oven | Redundancy |

## Growing one system, step by step

Almost every architecture is the answer to a specific pain. Learn the pain and the component becomes obvious.

**Stage 1: one machine.** App and database share a server. This is the right design for most new products.

```text
User --> [ Server: app + database ]
```

**Pain:** app and database compete for memory, and one crash kills everything.

**Stage 2: separate the database.** Each part can now be sized independently.

```text
User --> [ App ] --> [ Database ]
```

**Pain:** one app server cannot handle the traffic, and deploying means downtime.

**Stage 3: several app servers behind a load balancer.** This only works if the app servers are **stateless**: they keep nothing between requests that another server would need. Sessions move to a shared store or a signed token.

```text
                  +--> [ App 1 ] --+
User --> [ LB ] --+--> [ App 2 ] --+--> [ Database ]
                  +--> [ App 3 ] --+
```

**Pain:** the database is now the bottleneck, mostly from repeated reads.

**Stage 4: cache and read replicas.** Popular results come from memory, and other reads go to copies of the database.

**Pain:** slow work (emails, video processing) makes requests slow.

**Stage 5: a queue and workers.** The app records the job and answers immediately. Workers do it later.

**Pain:** users far away see slow pages, and images use up bandwidth.

**Stage 6: CDN and object storage.** Static files are served from near the user.

**Pain:** writes or data size exceed one database machine.

**Stage 7: sharding.** Data is split across machines. This is expensive in complexity, which is why it comes last.

```text
User --> CDN -------------------------------> Object storage
  |                                                  ^
  +--> LB --> App servers --> Cache                  |
                  |     \                            |
                  |      +--> Queue --> Workers -----+
                  v
          Database shards, each with replicas
```

The most common beginner mistake is jumping straight to stage 7. Every stage adds new ways to fail, so move only when you can name the pain.

## The half users never see

Users see pages. The people running the system need a second set of parts, and they belong in the design from the start:

```text
Developer -> build and test -> deploy -> servers
                                            |
     alert <- metrics <- logs <-------------+
       |
       +--> Developer
```

- **Logs** record what happened to each request.
- **Metrics** show how the system is doing over time.
- **Alerts** tell you before your users do.

More in [Running systems in production](../3-distributed-systems/17-running-in-production.md).

## Functional and non-functional requirements

- **Functional:** what it does. "A user can post a photo."
- **Non-functional:** how well it does it. "The feed loads in 200 ms for 99% of requests."

Non-functional requirements drive most of the architecture. A chat app for 50 colleagues and one for 500 million people have the same feature list and very different designs.

| Property | Question it answers |
|---|---|
| Latency | How long does one request take? |
| Throughput | How many requests per second can it handle? |
| Availability | What fraction of the time does it work? |
| Durability | Once saved, can data be lost? |
| Consistency | Does everyone see the latest data? |
| Scalability | Can we handle 10x by adding resources? |
| Maintainability | Can a new engineer change it safely? |
| Cost | What does it cost per user? |

How to find them, and how to write them so that they can be tested: [What should it do, and how well?](03c-requirements.md)

Availability and durability are different. A system can be down for an hour (poor availability) and lose nothing (good durability).

## Vertical and horizontal scaling

- **Vertical:** a bigger machine. Simple, needs no code changes, has a ceiling, and leaves a single point of failure.
- **Horizontal:** more machines. Nearly unlimited and survives failures, but brings all the distributed systems problems in the Distributed systems line.

Modern servers are very large. Scaling up first is often the correct engineering answer, not laziness.

## The core skill is trade-offs

There is no best design, only a design that fits its requirements. A useful sentence to practise:

> "I would choose **X** over **Y** because this system needs **Z**. The cost is **W**, which is acceptable because **V**."

Example: "I would choose to serve follower counts from a cache over counting in the database, because profiles are read constantly. The cost is that counts may be a minute old, which is acceptable because nobody is harmed by it."

## Check yourself

1. Why must app servers be stateless before you add a load balancer?
2. Your site is slow. Name three things to find out before adding anything.
3. Is a system that is up 100% of the time but occasionally loses orders available, durable, both or neither?

<details><summary>Answers</summary>

1. Otherwise a user's next request may reach a server that does not have their session. Sticky sessions hide this, but a server crash then loses user state.
2. Which requests are slow, where the time goes (app, database, network), and which resource is saturated (CPU, memory, disk, connections).
3. Available, not durable.

</details>

**Next:** [Inside one computer](01b-inside-one-computer.md)

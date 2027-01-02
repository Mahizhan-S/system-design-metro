# Which came first?

**Level:** advanced. **Needs:** [What can go wrong](12b-what-can-go-wrong.md) and [Consistency and consensus](13-consistency-and-consensus.md).

Clocks on different machines disagree. Yet systems must know that the question came before the answer. The trick is to stop asking "what time was it?" and ask "**what did you already know?**"

## Before, after, or neither

Event A happened **before** B if B could have known about A: same machine and earlier, or A's message reached B, or a chain of those.

If neither could have known about the other, they are **concurrent**. This has nothing to do with the clock. Two people editing offline an hour apart are concurrent, because neither saw the other's change.

## Three ways to number events

| | Costs | Respects cause and effect? | Spots concurrent events? |
|---|---|---|---|
| Time of day | Nothing | **No**, clocks drift | No |
| Lamport clock | One number | Yes | No |
| Version vector | One number per machine | Yes | **Yes** |

**A Lamport clock** has two rules:

1. Add one for every event.
2. Send your number with each message. On receiving a larger one, jump past it.

Play with it above. Without rule 2, a reply can get a smaller number than its question.

**A version vector** (a close relative of the vector clock) keeps a count for every machine. If one vector is ahead somewhere and behind nowhere, it is newer. If each is ahead somewhere, the two events were concurrent, and someone must merge them.

## Numbers are not enough

Two people ask for the username `star` at once. Lamport clocks, with a rule for ties, can give an order that everyone agrees on **later**. But a server must answer now, and a smaller number might still be on its way from a machine it cannot reach.

It needs to know that the order is **final**. That takes one shared list which everyone reads in the same order, where nothing is ever slipped in before what you have seen. Books call this *total order broadcast*. You can call it a **log**.

With such a log, usernames are easy:

1. Append "I claim `star`".
2. Read the log until your own line comes back.
3. Was yours the first claim? It is yours. If not, sorry.

## One problem wearing many hats

These look different, and are the same problem:

- Choosing a leader
- Granting a lock
- Keeping usernames unique
- Agreeing on the order of a log
- Committing on all machines or none

Solve one, and you can build the others from it. All need agreement, which is **consensus**. So do not invent your own for any of them. Use a database with one leader, or a service such as etcd or ZooKeeper.

And when you can, avoid needing it. Counting likes needs no order at all.

## IDs that sort by time

[Snowflake IDs](../5-case-studies/03-unique-id-generator.md) start with a timestamp, so they are **roughly** in order. Good enough for showing a feed. Not good enough to decide who got the last ticket, since two machines' clocks may disagree.

## Check yourself

1. Event A has Lamport number 5 and B has 9. Did A cause B?
2. Two carts have version vectors (phone 3, laptop 1) and (phone 2, laptop 2). What now?
3. Why does a unique username need agreement, while a like counter does not?

<details><summary>Answers</summary>

1. Maybe. If A caused B, then A's number is smaller. The reverse proves nothing. You only know that B did not cause A.
2. Each is ahead somewhere, so they are concurrent. Keep both and merge.
3. Two claims on a name cannot both win, so order matters. Likes can be added in any order with the same total.

</details>

**Go deeper:** [Lamport's 1978 paper](https://lamport.azurewebsites.net/pubs/time-clocks.pdf) (free, and very readable), and the chapter on consistency and consensus in *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [14. Transactions across services, and idempotency](14-transactions-and-idempotency.md)

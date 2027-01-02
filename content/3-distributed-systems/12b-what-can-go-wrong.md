# What can go wrong, will

**Level:** advanced. **Needs:** [Replication](11-replication.md) and [Sharding](12-sharding.md).

A program on one computer either works or crashes. Across several, **part** of it can fail, and the rest cannot be sure which part. Before the clever algorithms in the next lesson, meet the three things they defend against.

## 1. The network tells you nothing

You send a request. No answer comes. Which happened?

- The request was lost.
- It is waiting in a queue somewhere.
- The other machine crashed.
- The other machine is only slow.
- It did the work, and the **reply** was lost.

From where you stand, these look exactly the same. So a timeout means "I do not know". It never means "it did not happen".

**How long should a timeout be?** Too short, and you declare healthy machines dead, then add their work to the others, who slow down too. Too long, and users wait. Measure response times, including the slow ones (p99), and set it above those, or let it adapt.

## 2. Clocks lie

Every computer has two clocks:

| | Time of day | Monotonic |
|---|---|---|
| Answers | What time is it? | How much time has passed? |
| Can jump back? | **Yes**, when it is corrected | No |
| Compare between machines? | Only roughly | Never, it means nothing |
| Use for | Showing dates to people | Timeouts and measuring speed |

Measuring a duration with the time of day sometimes gives a negative answer. Use the monotonic clock: `performance.now()` in browsers, `time.monotonic()` in Python, `System.nanoTime()` in Java.

Quartz drifts. Google plans for 200 parts per million, which is about 17 seconds a day without correction. Time servers fix most of it, and the network's own delay limits how well.

**The expensive mistake** is "last write wins" across machines. If node 1's clock runs 50 ms ahead, its older write beats a newer write on node 2. The newer one vanishes, with no error anywhere. Try it in the simulator above.

## 3. Your program can fall asleep

A process can stop between any two lines, for a garbage collection, a moved virtual machine, a slow disk or a closed laptop. It does not feel the pause.

```text
if lease.still_valid():      # true
    # ... 15 seconds pass here, unnoticed ...
    write_to_storage()       # someone else holds the lease now
```

Checking the clock first does not help, because the pause can come after the check. The storage itself must refuse latecomers, using a **fencing token**, as [the next lesson](13-consistency-and-consensus.md) explains.

## So who decides what is true?

No single machine can trust its own view. It may be cut off, asleep, or already replaced. So systems let a **majority** decide. If most nodes say you are dead, you are dead, however healthy you feel.

All this assumes machines are honest, only unreliable. Machines that **lie** are called Byzantine faults. Aircraft and public blockchains must handle them. Inside your own data centre you normally do not. Input from users is a different matter: never trust it.

## Worth remembering

If it fits on one computer, keep it on one computer. Everything above disappears.

When you must spread out, test for these faults on purpose: cut the network, pause a process, move a clock. [Jepsen](https://jepsen.io/analyses) does this to famous databases, and often finds something.

## Check yourself

1. A payment call times out. What do you know?
2. Your logs say the request arrived 3 ms before it was sent. How?
3. Why can a process not simply check whether it was paused?

<details><summary>Answers</summary>

1. Nothing about the payment. Ask for its status, or retry with the same idempotency key.
2. Two machines' clocks disagree, or one clock was corrected in between. Order from wall clocks is a guess.
3. It can check, but the next pause may come straight after the check and before the action.

</details>

**Go deeper:** [The Network is Reliable](https://aphyr.com/posts/288-the-network-is-reliable) (free, real stories), and the chapter on the trouble with distributed systems in Martin Kleppmann's *Designing Data-Intensive Applications*, which shaped this lesson.

**Next:** [13. Consistency and consensus](13-consistency-and-consensus.md)

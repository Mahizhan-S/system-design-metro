# Testing what almost never happens

**Level:** advanced. **Needs:** [What can go wrong](12b-what-can-go-wrong.md) and [Reliability](15-reliability.md).

The worst bugs need three unlikely things in the wrong order. Your tests pass, because they never try that order. With a million requests a day, your users will.

## Start with the cheap test

Researchers [studied 198 failures](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan) in well-known distributed systems. Most of the catastrophic ones came from **bad error handling**: the code noticed the problem, then did the wrong thing. Almost all could be reproduced with three machines or fewer.

So before anything clever, look at every `catch` block. Is it empty? Does it only say "TODO"? Write a test that makes it run.

## Two kinds of promise

- **Safety:** nothing bad ever happens. "No seat is sold twice."
- **Liveness:** something good happens in the end. "Every request gets an answer."

Write yours down first. Safety must hold **always**, even with the network cut. Liveness may wait until the network is back. You cannot test a promise nobody wrote.

## Four tools, from cheap to thorough

| Tool | How it works | Finds | Misses |
|---|---|---|---|
| **Property tests** | Make thousands of random inputs, check that the promise holds | Odd inputs | Timing between machines |
| **Fault injection** | Cut networks, kill and pause real machines | Real behaviour under stress | Rare timing, and failures are hard to repeat |
| **Model checking** | Write the design in a small language such as TLA+. A program tries **every** order of events in a small version of the system | Flaws in the design, before you code | Mistakes in the code itself |
| **Deterministic simulation** | Run the whole system on one thread, with fake time, network and disks | Rare timing bugs, and **repeats them exactly** | What the fakes do not imitate |

## Why simulation is special

In a normal test, a timing bug shows itself once and vanishes. In a simulation, one starting number, the **seed**, decides every delay and crash. Same seed, same disaster, as often as you like. Time is fake too, so years of faults fit into a night.

The catch: your code must not touch the real clock, real randomness or real threads behind the simulator's back. That is easy to plan at the start, and painful to add later. FoundationDB was [built this way](https://apple.github.io/foundationdb/testing.html) from the beginning.

## Does anyone do this at work?

Amazon's engineers [used TLA+](https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf) on services including S3 and DynamoDB. It found subtle bugs in designs that had already passed careful review. They also reported that people learned it in a few weeks.

You may never write TLA+. The habit is still worth stealing: state the promise, then ask "**in what order of events would this break?**"

## Check yourself

1. "Every message is delivered in the end." Safety or liveness?
2. Your test fails one night in thirty and you cannot repeat it. Which tool would have helped?
3. Model checking proved your design correct. Can you skip testing the code?

<details><summary>Answers</summary>

1. Liveness. At any moment it may still come true.
2. Deterministic simulation. You would rerun the seed that failed.
3. No. The code may not follow the design. The checker also tried only a small version, such as three machines, and the model assumed things about disks and networks that may not hold.

</details>

**Go deeper:** [The TLA+ home page](https://lamport.azurewebsites.net/tla/tla.html) and [Jepsen's analyses](https://jepsen.io/analyses) (both free). Formal methods and randomised testing have their own section in the second edition of *Designing Data-Intensive Applications*.

**Next:** [18. Security for system designers](18-security.md)

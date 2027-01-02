# How slow is slow?

**Level:** beginner to intermediate. **Needs:** [Numbers and estimation](03-numbers-and-estimation.md).

"The site is fast" means nothing until you say: for whom, how often, and under how much traffic. This lesson is about measuring speed without fooling yourself.

## Two words people mix up

- **Response time** is what the user feels: travel, waiting in line, and the work itself.
- **Service time** is only the work.

When a server is busy, the work stays the same and the **waiting** grows. So measure from the user's side. A server can report "5 ms" honestly while people wait three seconds in its queue.

One slow request can also hold up the quick ones behind it, like one full trolley at a single checkout. This is **head-of-line blocking**.

## Describe a crowd, not an average

Sort all response times. The one in the middle is **p50**, the median. The one that 99 in 100 beat is **p99**.

| | Tells you |
|---|---|
| Average | Very little. Nobody may have had that experience |
| p50 | What a normal visit feels like |
| p95, p99 | How bad it gets, for real people, every day |

Do not ignore p99 as "just a few". The slowest requests often belong to the customers with the **most data**, who are often your best ones.

But do not chase every nine either. Somewhere around p99.99 you are fighting random events, and the cost climbs faster than the benefit.

## Why rare slowness becomes common

One page often needs many calls, and it is only ready when the **slowest** one returns. If each call is slow 1 time in 100:

| Calls per page | Pages that are slow |
|---|---|
| 1 | 1% |
| 10 | 10% |
| 100 | 63% |

Try it in the simulator above. What helps:

- **Call fewer things.** The best fix, and the cheapest.
- **Hedge:** if no answer comes by the time most have answered, ask a second copy and use whichever replies first. Only for reads, and only for the slow few, or you double your traffic.
- **Do not wait for everything.** Show the page, and fill in recommendations later.

## Three measuring mistakes

1. **Averaging percentiles.** The average of ten servers' p99 is not the p99 of anything. Keep **histograms** (counts per range of time), add those together, then read off the percentile.
2. **A polite load test.** A tester that waits for each reply before sending the next slows down exactly when the server does. Real visitors do not. Send at a fixed rate, whatever happens.
3. **Testing with an empty database.** Ten rows fit in memory. Ten million may not.

## Say what load means

"Can it scale?" needs a number to grow. Choose the one that hurts: requests a second, reads per write, people online at once, or followers per user. Then ask two questions:

- If this doubles and the machines stay the same, how much slower do we get?
- If this doubles, how many machines keep us just as fast?

If doubling the traffic needs double the machines, that is **linear**, and good. Often it needs more.

## Check yourself

1. Your page makes 20 calls, each slow 1% of the time. Roughly how many pages are slow?
2. The server says 5 ms and users say 2 seconds. Name two places the time could be.
3. Server A has a p99 of 100 ms and server B has 900 ms. Is the overall p99 500 ms?

<details><summary>Answers</summary>

1. 1 − 0.99^20 ≈ 18%.
2. The queue in front of the server, and the network. Also slow work in the browser.
3. You cannot know from these numbers. It depends on how many requests each one served. Combine the histograms.

</details>

**Go deeper:** [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/) (free, short), [HdrHistogram](https://www.hdrhistogram.org/), and chapter 2 (Defining Nonfunctional Requirements) of *Designing Data-Intensive Applications*, 2nd edition, which shaped this lesson. In the first edition, read chapter 1.

**Next:** [What should it do, and how well?](03c-requirements.md)

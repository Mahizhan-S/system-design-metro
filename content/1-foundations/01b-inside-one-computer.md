# Inside one computer

**Level:** beginner. **Needs:** nothing.

A distributed system is many computers working together. So first, look inside one. The same ideas return later at a much larger size.

## Four parts

| Part | Job | Typical size | Time to reach | Survives a restart? |
|---|---|---|---|---|
| CPU | Does the work | A few to 100+ cores | | |
| CPU cache | Holds what the CPU is using right now | Megabytes | 1 to 40 ns | No |
| Memory (RAM) | Holds running programs and their data | 8 GB to several TB | about 100 ns | No |
| Disk (SSD) | Keeps files | 250 GB to many TB | 20 to 150 µs | **Yes** |

Think of cooking. The cache is what you hold in your hands. Memory is the counter. The disk is the storeroom down the corridor. You could fetch each onion from the storeroom when needed, but you would not cook much.

## What happens when a program runs

1. The program sits on the disk, as a file.
2. Opening it copies its instructions into memory.
3. The CPU reads instructions from memory, calculates, and writes results back to memory.
4. Anything worth keeping must be written to the disk.

Step 4 is why an unsaved essay disappears in a crash. In memory, it only *looked* saved. Databases face the same problem, and solve it with a [log on disk](../4-advanced/19-storage-engines.md).

## Why small and fast beats big and slow

The CPU keeps recently used data in its cache. Programs tend to use the same things again soon, and things stored close together. This is called **locality**, and it is why a cache of a few megabytes can speed up gigabytes of memory.

You will meet the same trick again and again:

| In one computer | In a large system |
|---|---|
| CPU cache in front of memory | [Redis in front of a database](../2-building-blocks/07-caching.md) |
| Memory in front of disk | CDN in front of your servers |
| Several cores sharing work | [Several servers behind a load balancer](../2-building-blocks/08-load-balancing-and-cdn.md) |
| Writing to disk to survive a crash | [Copying data to other machines](../3-distributed-systems/11-replication.md) |

## Units, once and for all

- A **bit** is 0 or 1. A **byte** is 8 bits.
- KB, MB, GB, TB, PB: each is 1,000 times the one before.
- ms, µs, ns: each is 1,000 times *smaller* than the one before.
- Network speed is counted in **bits**, storage in **bytes**. A 1 Gbps link moves at most 125 MB each second.

That last one catches almost everybody once.

## Which part is the bottleneck?

When a server is slow, one part usually runs out first:

| Running out of | You see | Typical causes | First fixes |
|---|---|---|---|
| CPU | Cores near 100% | Encryption, compression, images, heavy code | Better code, more cores |
| Memory | Swapping, or the program is killed | Leaks, loading whole files | Stream the data, add memory |
| Disk | Long waits with an idle CPU | Missing indexes, too much logging | Index, cache, faster disk |
| Network | Traffic at the link's limit | Large responses | Compress, CDN |

Measure first. A faster CPU does nothing for a program waiting on its disk.

## Why not one enormous computer?

For decades, chips gained transistors on a steady schedule (**Moore's law**), and programs got faster for free. Since the mid-2000s, the speed of a single core has improved much more slowly, and chips have gained more cores instead. To use them, work has to be split up.

One machine also has a ceiling, a price that climbs steeply near that ceiling, and one power cable. When you need more than it can give, or cannot afford to lose it, you use several. That is where system design begins.

## Check yourself

1. Your app reads the same 10 MB file from disk for each request. What is the cheap fix?
2. How long does it take, at best, to send 1 GB over a 1 Gbps link?
3. The CPU is at 15% and requests take 3 seconds. Should you buy a faster CPU?

<details><summary>Answers</summary>

1. Keep it in memory, and reload it when it changes.
2. 8 seconds: 1 GB is 8 gigabits.
3. Probably not. The program is most likely waiting for something else, such as the disk, a lock, or another service. But look at each core first: on an 8-core machine, one completely busy core shows as only about 13% in total.

</details>

**Next:** [02. Networking and the web](02-networking-and-the-web.md)

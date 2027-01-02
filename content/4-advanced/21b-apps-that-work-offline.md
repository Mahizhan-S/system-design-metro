# Apps that work offline

**Level:** advanced. **Needs:** [Replication](../3-distributed-systems/11-replication.md).

Open your notes in a tunnel. Some apps show a spinner. Others simply work, and catch up later. The second kind keeps a real copy of your data **on your device**.

## Your phone is a leader too

In the usual design, the server owns the data, and the app asks for everything. In a **local-first** design:

1. You read and write the copy on your device. No waiting.
2. A **sync engine** sends your changes in the background, and brings in everyone else's.

Look at it as replication. Every device accepts writes, so this is the multi-leader design from [Replication](../3-distributed-systems/11-replication.md), with hundreds of leaders and terrible networks between them. And so you inherit its problem: **conflicts**.

## Merging two carts

A cart holds milk and eggs. Offline, your phone adds bread, and your laptop removes the eggs. What should the cart hold?

| Method | Result | Problem |
|---|---|---|
| Last write wins | One whole device's cart | The other's change is gone |
| Join both lists | Milk, eggs, bread | **The eggs come back** |
| Remember removals | Milk, bread | None here |

Amazon's cart once had the second problem. To fix it, a removal must leave a note behind: a **tombstone** saying "eggs were taken out". Without one, "removed" looks the same as "never heard of it". Try all three above.

## Data types that merge themselves

- **CRDTs** are data types built so that merging gives the same result in any order. Good ones exist for counters, sets, lists and text. Libraries such as [Automerge](https://automerge.org/) and Yjs offer them.
- **Operational transformation** is the older method for shared text: it shifts each edit to allow for the others. It usually relies on a server to decide the order. See the [collaborative editor](../5-case-studies/16-collaborative-editor.md).

Both make sure everyone **agrees**. Neither makes sure the result **makes sense**. Two people offline can book the same room, and both bookings merge perfectly.

## What you gain and lose

**Gain:** instant response, offline work, and the user still has their data if your company closes.

**Lose:**
- Rules across everyone ("only one booking per room") need a server to confirm them.
- You cannot take data back once it is on someone's device.
- The full data must fit. Notes, yes. A whole shop's catalogue, no.
- Old versions of the app keep syncing for years, so formats must stay [compatible](../2-building-blocks/10b-changing-data-safely.md).

**Good for:** notes, documents, drawings, task lists, field work.
**Poor for:** banking, ticket sales, and feeds made of other people's data.

There is a middle way. Keep a local copy for reading and for drafts, and let the server confirm what matters.

## Check yourself

1. Why does a deleted item need a tombstone?
2. Two people offline rename the same file differently. What could the app do?
3. A seat-booking app wants to be local-first. What do you say?

<details><summary>Answers</summary>

1. Otherwise, a device that still has the item looks like one that just added it, and the item returns.
2. Pick one by a fixed rule so that all devices agree, and keep the other name in the history. Or show both and ask.
3. Browse and choose offline, by all means. The booking itself must be confirmed by one authority, since two people cannot have one seat.

</details>

**Go deeper:** [Local-first software](https://www.inkandswitch.com/essay/local-first/) (free, by Kleppmann and others). Sync engines and local-first software are covered in the replication chapter of the second edition of *Designing Data-Intensive Applications*.

**Next:** [22. Clever data structures](22-clever-data-structures.md)

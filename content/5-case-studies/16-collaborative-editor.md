# Design a collaborative editor

**Difficulty:** hard. **The hard part:** several people typing in the same place, with the same result for all.

## Requirements

**Functional**

- Several people can edit one document, and see each other typing.
- A user can edit offline, and the changes join later.
- A user can go back to an older version.

**Non-functional**

- Your own typing appears at once. Others see it within 200 ms at p95.
- **Everyone ends with the same text,** and no accepted change is lost.
- 99.9%, and typing still works while the server is away.
- Assumed: 10 million documents open at once, usually with 1 to 5 people, and at most 100.

**Out of scope:** pictures, tables, and deciding who may open a document.

## Estimates

With about 2 people in each document and one small change a second from a tenth of them: 10 million × 2 ÷ 10 = 2 million changes a second. But one document gets only a few. **Therefore:** documents are easy to split over many servers, because each one is independent. The hard part is inside one document.

## Why it is hard

The text is "CAT". Ana inserts "S" at position 3, while Bo deletes position 0. If Bo's change is applied first, position 3 no longer exists. Positions depend on what else has happened.

## Two solutions

| | Operational transformation (OT) | CRDT |
|---|---|---|
| Idea | Adjust each operation for those before it | Give every character a permanent ID |
| Needs a central server | In practice, yes | No |
| Offline | Harder | Natural |
| Cost | Difficult rules | Extra data per character |
| Known users | Google Docs | Yjs and Automerge libraries |

**Choice:** with a server in the middle anyway, either works. For a new project, use an established CRDT library such as Yjs. Do not write your own. [Figma](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/) chose something simpler than both: the server decides, and the last writer wins **per property**, which suits shapes better than text.

## Design

```text
Editors <--WebSocket--> Document server (one owner per document)
                              |
                    Operation log --> periodic snapshots --> Object storage
```

## Deep dives

**One owner per document.** Route all its editors to the same server, by consistent hashing plus a lease. It puts operations in order, in memory. If it fails, another takes over by loading the last snapshot and replaying the log. An old owner may wake up and still believe it is in charge, so the log rejects writes that carry an older fencing token.

**Save before confirming.** Append to the log, then acknowledge. Group several operations to keep it fast.

**Loading.** Opening a document must not replay two years of typing. Load the latest snapshot plus recent operations.

**Cursors and selections** are temporary. Broadcast them, do not store them, and limit their rate.

**Undo** should undo *your* last change, not someone else's.

**Permissions** are checked on the server for every operation, and when access is removed, the connection is closed.

**Huge audiences.** Few people edit and many watch. Send viewers through separate fan-out servers with slightly delayed batches.

## Push further

How do comments stay attached to text that other people are moving?

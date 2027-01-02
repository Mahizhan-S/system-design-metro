# Design a collaborative editor

**Difficulty:** hard. **The hard part:** several people typing in the same place, with the same result for all.

## Requirements

- Many people edit one document and see each other's changes within about 200 ms.
- Your own typing appears instantly. Offline edits merge later.
- Everyone ends with the same text. History and comments.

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

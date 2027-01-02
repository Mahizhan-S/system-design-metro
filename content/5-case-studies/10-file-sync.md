# Design a file sync service

**Difficulty:** medium to hard. **The hard part:** syncing efficiently, and handling conflicts.

## Requirements

**Functional**

- A user who changes a file on one device finds the change on all the others.
- A user can work offline, share a folder, and go back to an older version.

**Non-functional**

- **No change is ever lost silently,** even when two people edit offline.
- A small change in a large file reaches other online devices within 5 seconds at p95.
- 99.9% for syncing. Files already on the device always open.
- Assumed: 10 million daily users, 20 changed files each, 1 MB of new data for each change.

**Out of scope:** editing one document together at the same time. That is [the collaborative editor](16-collaborative-editor.md).

## Estimates

10 million × 20 = 200 million changes a day, or about 2,300 a second. New data: 200 TB a day, which is 73 PB a year before removing duplicates. **Therefore:** the list of files fits in a database that you can split by user. The contents belong in object storage, and every block you do not upload twice saves real money.

## Design

```text
Device [watcher, local DB] --metadata--> Sync service --> Metadata DB
        |                                     |
        +--blocks--> Object storage           +--> notify other devices
```

Separate **metadata** (small, needs transactions) from **content** (large, unchangeable blocks).

## Deep dives

**Blocks.** Cut files into blocks of about 4 MB, each named by its hash. A file version is a list of hashes.
- Changing a few bytes of a 1 GB file, without changing its length, uploads one block.
- Blocks already stored need not be sent.
- Interrupted uploads continue.

With fixed-size blocks, inserting one byte at the start shifts every block after it. **Content-defined chunking** cuts where the data matches a pattern, so only nearby blocks change.

Naming data by its own hash is called **content addressing**. Blocks never change: different content simply gets a different name. Git works in the same way.

**Upload order.** Send blocks first, then commit the metadata in one transaction. The server checks that every block exists before it commits, so readers never see a file whose blocks are missing.

**Sync.** Each account has a log of changes with rising numbers, and so does each **shared folder**. A device keeps one position per log. It says "I have up to 1,841" and receives the rest. Notifications only mean "check now", so missing one does no harm. This is the same idea as in [chat](06-chat.md).

**Conflicts.** Two devices edit offline. When committing, a device states which version it started from. If that is no longer current, save the second as a **conflicted copy**. Merging unknown file types automatically risks destroying work.

**Deleting.** Mark as deleted and keep for 30 days. Unused blocks are removed by a background job that must be careful: a block may just have been referenced again. Wait a grace period.

**Deduplication across users** saves space and can reveal who has a file. Limiting it to within an account is safer.

**Sharing.** Check permissions on the server on each access, inherited from folders.

## Push further

A user moves a folder with 200,000 files. How do you make that one operation?

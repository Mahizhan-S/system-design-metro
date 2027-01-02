# Design a news feed

**Difficulty:** medium. **The hard part:** fan-out, and celebrities.

## Requirements

- Post, follow, and see a feed of recent posts from people you follow.
- Feed loads under 200 ms at p99. A post may take a few seconds to appear.
- 200 million daily users, 2 posts and 10 feed loads each.

## Estimates

Posts: about 4,600/s. Feed loads: 2 billion a day, about 23,000/s. With 200 followers on average, delivering each post to each follower is about 920,000 inserts/s. **Therefore:** fan-out is the main cost.

## Two approaches

| | Fan-out on write (push) | Fan-out on read (pull) |
|---|---|---|
| On posting | Insert into every follower's feed | Store the post only |
| On reading | One fast lookup | Gather from everyone you follow, and merge |
| Good when | Many readers, few followers each | Inactive users, huge accounts |
| Fails when | 100 million followers | You follow thousands |

**Choice: both.** Push for ordinary accounts. For accounts above a limit (say 100,000 followers), do not push. Merge their recent posts in at read time.

## Design

```text
Post -> Post service -> Posts DB
              +--> Queue -> Fan-out workers -> Feed cache (user -> list of post IDs)
                                ^
                            Follows DB (who follows this author?)

Read -> Feed service -> Feed cache + celebrity posts -> load post details -> rank -> reply
```

## Deep dives

**Sharding posts.** By post ID spreads the load evenly, but collecting one author's posts asks every shard. By **author ID**, "recent posts by this person" is one query on one shard. Profiles, celebrity posts and rebuilding a feed all need that query, so choose the author, and cache the very popular posts.

**Follows** are stored twice: by author ("who follows Ana?", for fan-out) and by follower ("whom does Bo follow?", for mixing in celebrities).

**Store IDs only** in the feed: the post ID and the author ID, 8 bytes each. The author ID tells you which shard holds the post. 800 entries × 16 bytes is under 13 KB per user. Edits and deletions then need a change in only one place.

**Skip inactive users.** Do not push to people who have not visited for a month. Build their feed when they return.

**Pagination** uses a cursor, as new posts keep arriving at the top.

**Ranking.** Get several hundred candidates, score them with a model, then apply variety rules. If ranking is slow or down, show newest first.

**Follow and unfollow.** On follow, add some recent posts. On unfollow or block, filter at read time so that it takes effect immediately.

**Like counts** on a viral post: split the counter, or count events in a stream, and show an approximate number.

## Failure

If fan-out falls behind, feeds are stale but work. Feed caches can be rebuilt from posts and follows, so losing one costs time rather than data.

## Push further

How do you make sure a deleted post vanishes within a minute, everywhere?

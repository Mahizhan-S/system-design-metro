# Design search suggestions

**Difficulty:** medium. **The hard part:** answering on every keystroke.

## Requirements

**Functional**

- A user who types sees up to 10 suggestions for what they have typed so far.

**Non-functional**

- Suggestions appear within 100 ms of typing, or they are useless.
- If suggestions fail, normal search still works. 99.9% is enough.
- A new trend may take about an hour to appear.
- Assumed: 5 billion searches a day, about 5 requests for each.

**Out of scope:** the search itself, and personal suggestions.

## Estimates

5 billion searches × about 5 requests each = 25 billion a day, about 290,000/s. **Therefore:** answers must be precomputed and served from memory or the edge.

## Design

```text
Typing -> browser cache -> CDN -> Suggestion service (in memory)
                                        ^
Search logs -> Stream -> Count per hour -> Build index -> publish new version
```

## Deep dives

**Structure.** A **trie** is a tree of letters. Searching below "ca" for the best results is too slow, so store the **top 10 at each node**. A lookup is then just a walk of a few steps. An equivalent, simpler form is a key-value table: `"ca" -> [top 10]`, for prefixes up to some length.

**Building.** Count searches with more weight on recent ones, build a new index offline, and switch to it in one step. Serving machines never modify it, so there are no locks.

**Trends.** Add a small, fast index from the last few minutes of the stream, and merge it with the large one.

**Fewer requests.** Wait about 100 ms after typing stops (debounce), cancel outdated requests, and let browsers and the CDN cache popular prefixes for some minutes. Ignore replies that arrive out of order.

**Sharding.** By prefix is uneven, since many more words start with "s" than "x". Combine rare prefixes and split common ones, or copy the whole index everywhere if it fits.

**Safety.** Filter offensive or private suggestions. Only suggest what many different people searched for, as one person's search could contain a name or phone number.

**Personal results.** Merge the user's own recent searches on the device.

## Push further

How would you handle typing mistakes? Languages without spaces?

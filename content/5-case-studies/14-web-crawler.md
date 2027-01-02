# Design a web crawler

**Difficulty:** medium. **The hard part:** being fast overall while polite to each site, and avoiding traps.

## Requirements

**Functional**

- It can start from a list of pages, and find more by following links.
- It can store each page, and come back later to see whether it changed.

**Non-functional**

- At most one request every few seconds for each site, and it obeys `robots.txt`. This rule is stronger than speed.
- 1 billion pages a month.
- It survives the crash of any machine without starting again. Losing a few pages is fine, because it will come back.

**Out of scope:** searching the pages, and pages that need a login.

## Estimates

1 billion ÷ 2.6 million seconds ≈ 390 pages/s. At 100 KB each, 100 TB a month. Fetching is mostly waiting, so a few machines with asynchronous I/O are enough. Parsing and spare capacity add some more.

## Design

```text
Seeds -> Frontier (URL queues) -> Fetchers -> Object storage
             ^                        |
             |                     Parser
             +--- filter, dedupe <--- links
```

## Deep dives

**The frontier** needs both priority and politeness.
- *Front queues* order by importance.
- *Back queues* hold one site each, and each has a "next allowed time".

A worker takes a site whose time has come, fetches one page, then sets its next time. Fetch speed per site stays low while total speed is high. Assign each site to one machine by hashing its name, so no coordination is needed.

**robots.txt.** Before the first page of a site, fetch its `robots.txt` and keep it for up to a day. If the file does not exist (404), you may crawl. If the server fails (5xx), do not crawl for now.

**Duplicate URLs.** Normalise first (lowercase host, remove fragments and tracking parameters). Then check a Bloom filter. A false positive skips a page, which is usually acceptable.

**Duplicate content.** The same article appears at many addresses. Compare hashes for exact copies, and **SimHash** for near copies.

**Traps.** An endless calendar creates infinite pages. Limit depth and pages per site, and watch for sites with many pages and little new content.

**DNS** is a hidden bottleneck at this speed. Run a caching resolver.

**Revisiting.** Estimate how often each page changes. News may need minutes, and an archive needs months. Use `If-Modified-Since` and ETags to avoid downloading what has not changed.

**JavaScript pages** need a real browser, which costs far more. Use one only where the plain HTML is empty.

**Safety.** Links may point to internal addresses (SSRF), or to enormous files. Block private ranges, and limit size and time.

## Failure

Save the frontier regularly. Fetching a page twice after a crash is harmless.

## Push further

How do you find a new article within a minute of publication?

# Design an ad click counter

**Difficulty:** hard. **The hard part:** counting quickly and exactly, as the counts become invoices.

## Requirements

**Functional**

- An advertiser can see the clicks on each ad, minute by minute.
- The billing team gets the exact total of each day.

**Non-functional**

- The dashboard is at most 1 minute behind.
- The billing total is exact, even with repeated and late events. A click that was accepted is never lost.
- The person who clicks waits under 100 ms at p99 to be sent on. 99.99%.
- Assumed: 10,000 clicks a second, 50,000 at the peak.

**Out of scope:** showing the ads, and detecting organised fraud.

## Estimates

10,000/s is 864 million a day. At 200 bytes, about 173 GB a day of raw events. Cheap enough to keep, so **keep them**.

## Design

```text
Click -> Collector -> Kafka -> Stream processor -> OLAP store -> Dashboard
   |                    |
   +-> redirect         +--> Object storage (raw) --> nightly batch --> Billing
```

## Deep dives

**Record, redirect, count later.** The user should reach the advertiser at once. Record the event durably in the log, redirect, and count later.

**Event time and lateness.** Use one-minute windows by event time. Wait a little for late events, show early results, and correct them later. Billing closes after a day or more.

**Duplicates.** Give each ad **impression** a signed ID. Count at most one click per ID, by keeping IDs seen recently in the processor's state. The signature also stops people sending clicks for ads that were never shown. Bots that load real ads need the fraud checks below.

**Exactly-once results.** The processor checkpoints its state and its log position together. Output rows are keyed by `(ad_id, minute)` and **replaced**, not added to, so writing again after a crash does no harm.

**Hot ads.** One ad in a major event gets a large share. Split its key into `ad_id#0..9`, choosing the part by a **hash of the impression ID**, so that both copies of a repeated click reach the same place. Sum each part, and combine in a second step.

**Dashboards.** A columnar store such as ClickHouse, with per-minute data rolled up into hours and days. Check how your store replaces a row: ClickHouse's `ReplacingMergeTree` does it later, in the background, so ask for the newest version when you query (`FINAL`).

**Fraud.** Simple filters in the stream, deeper analysis in batch. Billing uses the filtered result.

**Two paths.** The stream is for speed, and the nightly batch over raw events is for truth. Compare them: a growing difference is an early warning of a bug.

## Push further

An advertiser disputes an invoice from three months ago. What do you show them?

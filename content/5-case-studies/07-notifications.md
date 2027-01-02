# Design a notification system

**Difficulty:** medium. **The hard part:** sending the right things once, through unreliable providers.

## Requirements

- Push, SMS and email, sent by many internal teams.
- User preferences, quiet hours and unsubscribe.
- Security codes within seconds. Marketing can wait.
- 100 million a day, with large campaigns.

## Estimates

About 1,200/s on average. A campaign to 20 million users in 30 minutes is about 11,000/s. **Therefore:** queues, with urgent traffic kept apart.

## Design

```text
Services -> Notification API -> checks (preferences, limits, duplicates)
                                   |
                     +-------------+-------------+
                  urgent queue   normal queue   bulk queue
                     |             |              |
                     +-- own workers per queue and channel --+
                                   |
                     Apple / Google / SMS / email providers
                                   |
                     delivery reports -> status store
```

## Deep dives

**Priority.** Use separate queues and workers. In a shared queue, a campaign of 20 million messages would delay login codes by half an hour.

**Duplicates.** Each request has an ID such as `order_123_shipped`. Record it before sending. If a worker crashes between calling the provider and recording success, you cannot be sure. Choose: for codes, risk a duplicate. For marketing, risk missing one.

**Provider failure.** Retry with backoff, use a circuit breaker per provider, and have a second provider for SMS and email.

**Expiry.** A login code delivered 20 minutes late is useless, and "your driver is here" is worse than useless. Give each message a deadline and drop it afterwards.

**Too many.** Limit per user per day, and combine: "Ana and 12 others liked your post".

**Bad addresses.** Remove device tokens and emails that the provider reports as invalid, or your sender reputation suffers.

**Preferences** are checked when sending, not only when queueing, since someone may unsubscribe in between.

## Push further

How do you send at 9 a.m. in each user's own time zone, including when clocks change?

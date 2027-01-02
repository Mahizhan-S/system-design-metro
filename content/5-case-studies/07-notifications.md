# Design a notification system

**Difficulty:** medium. **The hard part:** sending the right things once, through unreliable providers.

## Requirements

**Functional**

- Other teams can send a message to a user by push, SMS or email, with one call.
- A user can choose what they want, set quiet hours, and unsubscribe.

**Non-functional**

- A login code is handed to the provider within 5 seconds at p99. Marketing may take an hour.
- An accepted notification is never lost, and is rarely sent twice.
- One broken provider does not stop the others.
- Assumed: 100 million a day, and campaigns to 20 million people.

**Out of scope:** writing and testing the texts, and measuring how well a campaign sells.

## Estimates

About 1,200/s on average. A campaign to 20 million users in 30 minutes is about 11,000/s. **Therefore:** queues, with urgent traffic kept apart.

## API and data

```text
POST /v1/notifications   { "id": "order_123_shipped", "user_id": "u7", "type": "order",
                           "priority": "normal", "expires_at": "..." }   -> 202 Accepted
PUT  /v1/users/{id}/preferences
```

`notifications(id PRIMARY KEY, user_id, type, status, expires_at)`

`preferences(user_id, type, channel, allowed)` and `devices(user_id, token, platform)`

`202` means "accepted, not yet sent". The sending team chooses the ID, so sending the same request twice is harmless.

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

# Design a chat app

**Difficulty:** medium to hard. **The hard part:** reliable, ordered delivery over millions of open connections.

## Requirements

- One-to-one and group chats (up to 500), with history on several devices.
- Delivered in under 500 ms when online, and by push notification when not.
- No lost messages. Same order for everyone in a conversation.

## Estimates

50 million daily users × 40 messages = 2 billion a day, about 23,000/s. At 10 million online at once and 100,000 connections per server, you need about 100 connection servers, plus spare.

## Design

```text
Ana <--WebSocket--> Gateway 1 --> Chat service --> Messages DB
                                       |
                            Session store: Bo is on Gateway 7
                                       |
Bo  <--WebSocket--> Gateway 7 <--------+--> Push service (when Bo is offline)
```

## Sending a message

1. Ana's phone creates a `client_msg_id` and sends.
2. The chat service gives it the next number **in that conversation** and saves it.
3. Only then does Ana see "sent".
4. The service finds Bo's gateways and delivers. Bo's phone confirms, and Ana sees "delivered".

If Ana's connection drops before step 3, her phone resends with the same ID and the server ignores the duplicate.

## Deep dives

**Order.** Phone clocks cannot be trusted. Number messages per conversation, with one shard owning each. A global order is neither needed nor affordable.

**Missed messages.** Push delivery may fail, so the **database is the truth**. Each device remembers, for each chat, the last number it has without a gap, and on reconnect asks for everything after it. A gap in the numbers means: fetch again. If Bo's phone does not confirm a message within a few seconds, the server sends it again. This one rule fixes most delivery problems.

**Storage.** Partition by `(conversation_id, bucket)`, sorted by message number, in a wide-column store. The bucket is the message number divided by 10,000, rounded down. So "everything after 41" leads straight to the right partition, and no partition grows for ever.

**Groups.** With 500 members, one message means up to 500 deliveries. For very large channels, members fetch when they open the channel.

**Gateway crash.** 100,000 phones reconnect at once. Use random delays and spread them over the others.

**Unread messages.** Do not mark each message as read for each person. Store one number: the last message that user has read in that chat. Unread is the newest number minus that one. Opening a chat starts from there.

**Mentions** ("@bo") are rarer and matter more. Counting them by searching all messages on startup is slow, so keep a counter per user and chat. Increase it when a message mentions them, and reset it when they read.

**Presence** ("online") is noisy. Heartbeat every 30 seconds with an expiring key, and send updates only to people looking at that chat.

**End-to-end encryption.** The server carries what it cannot read, so server-side search and moderation are largely lost. Use the established Signal protocol.

## Push further

How do read receipts work in a group of 500 without 500 writes per message?

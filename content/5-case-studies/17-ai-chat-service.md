# Design an AI chat service

**Difficulty:** hard. **The hard part:** scarce GPUs, long requests and limited memory.

Read [Designing AI systems](../4-advanced/23-ai-systems.md) first.

## Requirements

- Chat with a model, with streamed answers and saved history.
- First word within 1 second at p95, then faster than reading speed.
- Free and paid users. 10 million daily users, 10 messages each.

## Estimates

100 million messages a day is about 1,160/s. At 500 output tokens, that is 580,000 tokens/s on average and about 1.7 million at a 3x peak. If one GPU server produces 10,000 tokens/s (an assumption: measure your model and hardware), you need about 170 at peak, plus spare. This counts output only. Input is often several times larger, because each turn sends the history again. Reading it is cheaper per token, and prefix caching removes much of it, but measure it too. **Therefore:** GPU efficiency is the main cost, and everything else is small.

## Design

```text
Client <--SSE-- Chat service --> Conversations DB
                    |
                 Safety checks, token limits
                    |
                 Priority queue --> Router --> GPU servers
                                   (by cached prefix and load)
```

## Deep dives

**Streaming.** SSE suits one-way text. Save partial output with a position number, so a client that loses its connection can continue instead of paying for a new answer. If the user presses stop, cancel the work on the GPU immediately.

**Routing.** Round robin is poor here, as requests vary enormously. Prefer a server that already has this conversation's **prefix cached**, unless it is overloaded. This trades locality against balance.

**Queueing.** When demand exceeds GPUs, paid users go first, with a guaranteed minimum for free ones. Show that they are waiting, limit the queue, and consider a smaller model at peak.

**Long conversations.** Each turn sends the whole history, so cost grows with each message. Summarise or drop the oldest parts, but rarely and in large steps: each cut empties the cache from that point on. Keep the system prompt at the start unchanged.

**Scaling.** New GPU servers take minutes to load large models, and capacity may not be available. Keep spare, scale on queue time and not GPU utilisation, and schedule batch work in quiet hours.

**Limits** by tokens, per user and per period. Reserve an estimate at the start and correct it at the end.

**Safety.** Check input and output. Streaming complicates this, as words are already on screen: check in small segments, and be able to withdraw.

**Privacy.** Conversations are sensitive. Encrypt, limit staff access, and make deletion complete. Keep one user's cached data from ever reaching another.

## Metrics

Time to first token, time per token, queue time, tokens per second per GPU, cache hit rate, cost per conversation.

## Push further

How would you release a new model version when "better" is a matter of opinion?

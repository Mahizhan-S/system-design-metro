# 26. Decisions, risk and people

**Level:** advanced. **Needs:** [Thinking like an architect](24-thinking-like-an-architect.md).

> **Source.** The decision traps and risk storming come from *Fundamentals of Software Architecture*, 2nd edition (Richards and Ford). ADRs were introduced by Michael Nygard. The wording and examples are my own.

The best design fails if nobody agrees to it, remembers it or builds it.

## Three ways decisions go wrong

1. **Never deciding,** for fear of being wrong. Decide at the last *responsible* moment: once you know enough, and before waiting blocks the team.
2. **Deciding again and again,** because nobody recorded why. Give a technical reason **and** a business one: cost, time to market, user satisfaction or strategy.
3. **Losing the decision** in an email thread. Keep it in one place, and send only the link.

## Architecture decision records

One short page per decision, kept in the code repository:

```text
# 12. Publish order events through an outbox

Status:   Accepted (replaces 7)
Context:  Order events were lost when the app crashed between saving and publishing.
          Options: two-phase commit, outbox table, accept the loss.
Decision: We will write events to an outbox table in the order transaction.
Reasons:  No lost events. Needs no new infrastructure. Support spends 6 hours a week
          on missing orders today.
Consequences:
          + Every saved order produces an event.
          - Events may be repeated, so consumers must be idempotent.
          - One more process to monitor.
Check:    Alert when the oldest unpublished row is over 60 seconds old.
```

- Write "we will", not "we think it might be best".
- Always list what gets worse. An ADR with no drawbacks is advertising.
- Never rewrite an accepted record. Write a new one that replaces it.

## Measuring risk

> risk = impact (1 to 3) × likelihood (1 to 3)

1 to 2 is low, 3 to 4 is medium, 6 to 9 is high. Judge the impact first. For technology nobody on the team has used, assume 9.

| | Checkout | Search | Reports |
|---|---|---|---|
| Availability | **6** | 2 | 1 |
| Data integrity | **9** | 1 | 4 |
| Scalability | 3 | **6** | 2 |

### Risk storming

1. **Alone:** each person marks risks on the diagram. Working separately matters, or the first speaker sets everyone's opinion.
2. **Together:** compare. The interesting places are where people **disagree**: one person says 1 and another says 9 because they know something.
3. **Reduce:** change the design, and price it. "A second cache costs $300 a month, and cuts this risk from 9 to 3" is a choice the business can make.

Invite senior developers, not only architects.

## Diagrams people understand

- State the level: whole system, services, or the inside of one.
- Label every arrow with what flows, and whether it waits for an answer.
- Include a key. Never let colour alone carry meaning.
- One diagram, one message.

## Working with people

- **Give the reason first.** "Because card data must stay isolated, calls go through the gateway" is accepted more easily than "calls must go through the gateway".
- **Let evidence decide.** When an argument goes in circles, run a small test.
- **Turn demands into costs.** "You need five nines" becomes "that means at most 26 seconds down a month, at about triple the cost. Which parts truly need it?"
- **Match your involvement** to the team. New, large or junior teams need more, and experienced ones need space.
- **Keep writing code,** but stay off the critical path, or you become the bottleneck. Bug fixes, proofs of concept and tooling are good choices.
- **Breadth over depth.** Knowing five possible solutions is more useful here than mastering one. Twenty minutes a day on something unfamiliar adds up.

## Check yourself

1. Write the missing line: "We chose gRPC between pricing and checkout." What would a future engineer need?
2. Impact is 3 and likelihood 2. What is the risk, and who decides what to do?
3. In risk storming, why mark risks alone first?

<details><summary>Answers</summary>

1. The reason, such as meeting a latency target, and the drawback accepted. Otherwise someone will replace it for consistency and break the target.
2. 6, high. You propose options with costs, and the business owner decides.
3. To avoid groupthink. Disagreement reveals hidden knowledge.

</details>

**Next:** [Doing the right thing](27-doing-the-right-thing.md)

# Workflows that survive a crash

**Level:** advanced. **Needs:** [Transactions across services, and idempotency](14-transactions-and-idempotency.md).

"Charge the card, book the courier, wait two days, ask for a review." Easy to write as five lines of code. But servers restart. What happens when yours dies between line two and line three?

## The do-it-yourself way

You add a `status` column, a job that looks for stuck orders, a retry counter, and a timer table. Then the same again for refunds. Soon most of your code is about surviving, and little is about orders.

## Durable execution

A **workflow engine** writes down the result of every finished step. After a crash, another machine runs your function again **from the top**, but finished steps are not repeated. Their saved results are handed back at once, until the code reaches the first step that was not done.

```python
def order(o):
    payment = step(charge_card, o)      # saved: "paid, id 81"
    parcel  = step(book_courier, o)     # crash here? resume here
    sleep(days=2)                       # survives restarts too
    step(ask_for_review, o)
```

It reads like ordinary code. Temporal, Restate, DBOS and AWS Lambda durable functions work this way, each with its own details. AWS Step Functions has the same goal, but you draw the steps as a state machine instead of writing ordinary code.

## The two rules you must follow

**1. The function must do the same thing each time it is replayed.** No reading the clock, no random numbers, no direct network calls inside it. Put those in steps, so that their result is saved. If a replay takes a different path, the saved history no longer fits.

**2. Every step must be safe to repeat.** The engine may crash **after** the card was charged and **before** writing that down. So it will charge again, unless you send an idempotency key. No engine can remove this gap for calls to outside services. It can only promise to run the step **at least once**.

## Changing the code while it runs

Some workflows last for weeks. If you insert a new step at the top, old ones replaying their history no longer match. Engines offer versions: old workflows finish on the old code, and new ones start on the new. Plan for it before the first long workflow, not after.

## Do you need one?

| Situation | Use |
|---|---|
| One quick job after a request | A queue |
| Everything fits in one database | One transaction |
| A nightly chain of data jobs | A scheduler such as Airflow |
| Many steps, several services, long waits, money | A workflow engine |

An engine is one more important system to run. For two steps, the [outbox](14-transactions-and-idempotency.md) is enough.

**AI agents** made this topic popular again. An agent may run for an hour, calling slow and costly tools. Losing all of it to a restart hurts, so saving each step is worth it.

## Check yourself

1. The engine crashed just after your step charged a card. What stops a second charge?
2. Your workflow contains `if now() > deadline`. What is wrong?
3. A customer cancels while the workflow sleeps for two days. What should you have planned?

<details><summary>Answers</summary>

1. The idempotency key you sent to the payment provider. The engine alone cannot know.
2. On replay, the clock gives a different answer and the code may take another path. Use the engine's own clock, or read the time in a step.
3. A way to send a message to a running workflow, and the compensating steps to run: refund, and cancel the courier.

</details>

**Go deeper:** [Temporal: what a workflow is](https://docs.temporal.io/workflows) (free). Durable execution is new in the second edition of *Designing Data-Intensive Applications*, in the chapter on encoding and evolution.

**Next:** [15. Reliability](15-reliability.md)

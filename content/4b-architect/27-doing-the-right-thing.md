# Doing the right thing

**Level:** everyone. **Needs:** nothing, and sooner is better.

A design can be fast, reliable, cheap, and still do harm. Nobody else in the room knows what the system really stores and decides. So part of the duty is yours.

## When software decides about people

Loans, jobs, insurance, bail. One "no" from a person is bad luck. The same "no" from the same model used by every bank is a locked door.

**Learning from the past repeats the past.** If a company mostly hired men, a model trained on its records will learn to prefer men. Deleting the "gender" column is not enough, because other columns give it away: a postcode can stand for income or race, and a school for gender.

A much-argued example is COMPAS, a score used in American courts. [ProPublica found](https://www.propublica.org/article/machine-bias-risk-assessments-in-criminal-sentencing) that among people who did **not** reoffend within two years, Black defendants were almost twice as likely as white defendants to have been marked as higher risk (45% against 23%). The maker disagreed, and pointed to a different measure of fairness. Both sides had real numbers. Deciding what "fair" means is a human choice, and should be made openly.

**Loops make it worse.** A low credit score costs someone a job. Without the job, they miss payments. The score falls, and looks as if it had been right all along.

Before shipping a decision-maker, ask:

1. Who is hurt when it is wrong, and how would we find out?
2. Can the person see why, and reach a human who can change it?
3. Does it work equally well for each group? Did we measure?
4. Who is responsible? "The algorithm" is not an answer.

## Data is a burden too

Companies call data an asset. Think of it also as something dangerous to store. It can be stolen, demanded by a court, or sold with the company to owners you never chose.

A quick test: replace the word "data" with "**surveillance**". "Our surveillance-driven company collects surveillance to improve…" If that sounds wrong, look again at what you gather.

Agreement is thin if nobody reads the terms, and there is no real way to refuse.

## What you can design

| Principle | In your system |
|---|---|
| Collect less | No field without a named use |
| Keep it briefly | An expiry date on every table, set on day one |
| One purpose | Data given for delivery is not for advertising |
| Be able to forget | Know every copy: caches, logs, backups, models, partners |
| Let few people look | Access by role, and a record of who looked at what |
| Blur it | Counts per town, not the steps of one person |

European law (the GDPR) asks for much of this: [limited purpose, minimal data, limited storage](https://gdpr-info.eu/art-5-gdpr/), and a [right to be forgotten](https://gdpr-info.eu/art-17-gdpr/), with exceptions. Other places have their own rules. Ask someone qualified. This page is not legal advice.

Notice how this clashes with "keep every event forever" from [One log, many views](../4-advanced/20b-one-log-many-views.md). Settle that on the first day, not when the first request arrives.

## Saying it out loud

You will seldom be asked to build something evil. More often it is a small step that nobody thought about. So ask in the design review, in the same calm voice as for latency: "**who could this hurt?**" Write the answer in the [decision record](26-decisions-risk-and-people.md).

Factories once ran without safety rules, and it was called progress. Rules came later, after much harm. We are early in the same story, and we get to write some of it.

## Check yourself

1. You remove "race" from the training data. Is the model now fair?
2. Marketing wants to keep all location history "in case it is useful". What do you ask?
3. A user asks to be deleted. Name four places people forget.

<details><summary>Answers</summary>

1. Not by that alone. Other columns can stand in for it. Measure the results for each group.
2. What for, for how long, did people agree to it, and what happens if it leaks? If there is no named use, do not collect it.
3. Backups, logs, the search index, the warehouse, caches, exports to partners, and trained models.

</details>

**Go deeper:** [Machine Bias](https://www.propublica.org/article/machine-bias-risk-assessments-in-criminal-sentencing) (free). The last chapter of the second edition of *Designing Data-Intensive Applications*, "Doing the Right Thing", covers bias, responsibility, surveillance and consent, and prompted this lesson.

**Next:** [The design method](../5-case-studies/00-the-method.md)

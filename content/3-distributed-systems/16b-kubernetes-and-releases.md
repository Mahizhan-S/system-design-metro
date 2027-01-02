# Kubernetes and careful releases

**Level:** intermediate. **Needs:** [From your laptop to the user](../2-building-blocks/10c-from-laptop-to-production.md).

You have forty containers on ten machines. One machine dies at night. Who starts its containers somewhere else? That is the job of Kubernetes.

## One idea: say what you want

You do not tell Kubernetes what to do. You tell it how things **should be**: "8 copies of v42". It compares that with what is running, and keeps correcting the difference. One copy dies, so it starts another. You change 8 to 12, so it starts four.

This is called **desired state**, and everything else follows from it.

| Word | Meaning |
|---|---|
| **Pod** | One running copy of your app (one or more containers that belong together) |
| **Deployment** | How many pods, and which version |
| **Service** | One fixed name for pods that come and go. Others call the name, and it finds a healthy pod |
| **Request** | How much CPU and memory a pod needs. Decides which machine has room |
| **Limit** | The most it may use. Too much memory and it may be killed. Too much CPU and it is slowed down |

## Is it alive? Is it ready?

Kubernetes asks each pod two different questions:

- **Ready?** If not, it gets no traffic for now.
- **Alive?** If not, it is restarted.

Mixing them up causes famous outages. Suppose "alive?" also checks the database. The database gets slow, every pod says "no", and all of them restart at once. Now you have two problems. **Alive should test only the process itself.**

A third check, the **startup** probe, gives slow starters time before the other two begin.

## More pods when it is busy

The autoscaler uses one simple sum:

> new number = current number × measured ÷ target, rounded up

4 pods at 90% CPU, with a target of 60%: 4 × 90 ÷ 60 = **6 pods**.

It looks about every 15 seconds, but it waits a few minutes before removing pods, so that it does not go up and down all day. New pods still need time to start, so a sudden crowd arrives faster than they do. Keep some room.

## Four ways to release

| Method | How | Trade-off |
|---|---|---|
| **Rolling** | Replace a few pods at a time | Cheap, and the default. Both versions run together for a while |
| **Blue-green** | Start a complete second set, then switch everyone | Going back is instant. Double the machines for a while |
| **Canary** | Give the new version 1% of users, compare, then more | The safest. Needs enough traffic and good measurements |
| **Feature flag** | Ship the code switched off, and turn it on for some people | Release without deploying. Old flags pile up, so give each an end date |

In all four, old and new code use the **same database** for a while. So database changes must suit both: [expand, then contract](../2-building-blocks/10b-changing-data-safely.md).

Kubernetes does rolling by itself. With 8 pods and the default settings, there are never more than 10 and never fewer than 6 ready. If the new pods never become ready, it stops there and reports it. It does **not** go back by itself. You or your release tool must do that.

Changes to configuration cause outages too. Release them with the same care.

## Comparing a canary fairly

Compare the new version with the old one **at the same moment**, not with yesterday. Yesterday had other traffic.

Decide beforehand what will stop the release, such as "twice as many errors as the old version for 5 minutes". And 1% of very little traffic proves nothing: with 200 visits an hour, 1% is two visits.

## Do you need Kubernetes?

Often not. It is a large system to learn and keep up to date. For a few services and a small team, a managed container service gives you restarts, scaling and rolling releases with much less work.

It makes sense with many services, several teams, and people who can look after it. Some things it does not do:

- It does not make an app scalable. If the app keeps data in its own memory, ten copies make ten different answers.
- It does not scale your database. Twelve pods may overload it faster than eight did.
- It does not protect secrets by itself. By default its Secrets are stored without encryption, so switch that on or use a secrets manager.

## Check yourself

1. 5 pods run at 80% CPU, and the target is 50%. How many pods will there be?
2. The database is slow, and all pods restart again and again. What was probably wrong?
3. Your canary shows 0.5% errors. Yesterday you had 0.3%. Do you stop?

<details><summary>Answers</summary>

1. 5 × 80 ÷ 50 = 8.
2. The "alive?" check asks the database. It should test only the process.
3. First look at the old version right now. If it also shows 0.5%, the new version is probably not the reason.

</details>

**Go deeper (free):** [Kubernetes concepts](https://kubernetes.io/docs/concepts/overview/), [Canarying releases](https://sre.google/workbook/canarying-releases/) from Google, and Martin Fowler's site on [blue-green deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html) and [feature toggles](https://martinfowler.com/articles/feature-toggles.html).

**Next:** [17. Running systems in production](17-running-in-production.md)

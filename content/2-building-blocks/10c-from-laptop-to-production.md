# From your laptop to the user

**Level:** beginner. **Needs:** [Changing data without breaking it](10b-changing-data-safely.md).

Your program works on your laptop. How does it reach a server on the other side of the world, and how do you change it on a busy Tuesday without anyone noticing?

## "It works on my machine"

A program needs more than your code: a language version, libraries, some system files. Your laptop has them. The server has slightly different ones, so it breaks there.

The cure is to pack all of it together:

- An **image** is a sealed package: your code and everything it needs to run. It never changes.
- A **container** is a running copy of an image. You can start ten from the same image.
- A **registry** is the shelf where images are stored, each with a version.

A container is not a small computer. It shares the operating system core of its host, so it starts quickly and weighs little. It is also less separated than a real virtual machine.

**Nothing inside a container is safe.** When it is replaced, its files go too. Keep data in a database or in file storage.

## The road

```text
Your code -> Repository -> Pipeline: build, test -> Image v42 -> Staging -> Production
```

A machine walks this road for every change. People forget steps, and machines do not.

- **Continuous integration (CI):** everyone merges small changes often, and each one is built and tested automatically.
- **Continuous delivery (CD):** every version that passes *could* go live at the press of a button.
- **Continuous deployment:** it does go live, without the button.

A red test stops the road. That is its job.

## Build once

The image that you tested is the image that you run. Do not build a fresh one for production, because then you are running something nobody has tested.

What differs is only the **configuration**: the database address, the log level, which features are on. Keep it outside the image. A good test: could you publish your code today without giving away a password?

| Environment | For | Remember |
|---|---|---|
| Development | Your own experiments | Break it freely |
| Staging | A last check, set up like production | It has no real crowd and no real data, so it cannot prove everything |
| Production | Real users | Every change arrives by the road above |

## Secrets

Passwords and keys do not belong in the code, the image or the logs. Keep them in a **secrets manager**, which hands them to the program when it starts, and replace them regularly.

If a password was ever committed, deleting it does not help. It is still in the history. **Change the password.**

## Servers as text

Clicking servers together in a web page works once. Six months later nobody knows what was clicked.

With **infrastructure as code** (Terraform is a well-known tool), you describe servers, networks and permissions in files. You review them like code. The tool shows a **plan** of what will change, and then does it. Nobody changes things by hand afterwards, or the files no longer tell the truth.

Two words you will see there: a **region** is a place, such as Frankfurt. A **zone** is one or more separate buildings in that region. Using two zones protects you from a fire in one.

## When it goes wrong

Errors rise after a release. Do not search for the bug first. **Go back to the previous image**, and then search in peace.

Going back does not undo changes to the **database**. If v42 removed a column, v41 will fail without it. So add first and remove much later, as in [expand, then contract](10b-changing-data-safely.md).

Bigger systems send a new version to only a few users at first. You will see how in [Kubernetes and careful releases](../3-distributed-systems/16b-kubernetes-and-releases.md).

## How much of this do you need?

One person with a small site: a repository, automatic tests, and a hosting service that publishes each change. That is the whole road, and it takes an afternoon. This site works exactly like that. Add the other parts when something hurts.

## Check yourself

1. Why build the image only once?
2. Version 2 dropped a column. You go back to version 1. What happens?
3. Someone committed a password, then deleted it in the next commit. Is it safe?

<details><summary>Answers</summary>

1. So that what you tested is exactly what you run.
2. Version 1 fails, because it still needs the column. Drop columns only in a later release.
3. No. It is in the history. Replace the password.

</details>

**Go deeper (free):** [What is a container?](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/) from Docker, and [The Twelve-Factor App](https://12factor.net/), a short and famous list of rules.

**Next:** [11. Replication](../3-distributed-systems/11-replication.md)

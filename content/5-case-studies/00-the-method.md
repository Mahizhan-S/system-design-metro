# The design method

**Use this for interviews and for real design documents.** Timings assume a 45-minute interview.

## The six steps

| Step | Minutes | What you produce |
|---|---|---|
| 1. Requirements | 5 | 3 core features, 3 to 4 quality targets, what is out of scope |
| 2. Estimates | 3 | Only the numbers that will change a decision |
| 3. Data and API | 5 | Main entities and 3 to 5 endpoints |
| 4. High-level design | 10 | Boxes and arrows that satisfy every feature |
| 5. Deep dives | 17 | The 2 or 3 hardest parts, with alternatives |
| 6. Wrap-up | 5 | Failures, monitoring, what you would do next |

### 1. Requirements

Ask questions that change the design:
- Who uses it, and how many?
- Is it mostly reads or writes?
- How fresh must data be? What may never be lost?
- What is explicitly not included?

Turn adjectives into numbers. "Fast" becomes "p99 below 200 ms".

### 2. Estimates

Requests per second, storage, and bandwidth if media is involved. End each with "therefore".

### 3. Data and API

List entities and the **main queries**. The queries will choose your database and shard key.

### 4. High-level design

Go through the features one at a time, tracing each request aloud. Begin simple, and get something complete before improving any part.

### 5. Deep dives

Find what is hard about **this** system. There are usually two or three things:

| System | The hard part |
|---|---|
| Ticket booking | Selling a seat once under extreme demand |
| News feed | Fan-out, and celebrities |
| Chat | Delivery and order across many connections |
| Payments | Never charging twice |
| Ride hailing | Constantly moving locations |
| Video | Transcoding and delivery cost |

Offer two options, choose one, and say what you give up.

### 6. Wrap-up

What fails first at 10x? What happens if each part dies? Which three metrics would be on your dashboard?

## What differs by level

| | Expected |
|---|---|
| Junior | A working design, with help. Knows what the parts do |
| Mid-level | Complete design, explains main choices, one good deep dive |
| Senior | Leads the conversation, finds the hard parts alone, quantifies trade-offs |
| Staff and above | Questions the problem, covers migration, cost, operations and team structure |

## Common mistakes

- Drawing before asking.
- Naming products rather than reasons. "Kafka, because several teams need to replay these events" beats "Kafka".
- Sharding at 50 requests per second.
- Describing only the day when everything works.
- Staying silent. The interviewer can only judge what you say.
- Defending a choice after learning it is wrong. Changing your mind for a good reason scores well.

## How to use the case studies

Each one is short on purpose. **Design it yourself for 30 minutes first**, on paper or [Excalidraw](https://excalidraw.com/). Then read, and write down what you missed. That list is your study plan.

# 23. Designing AI systems

**Level:** advanced. **Needs:** [Caching](../2-building-blocks/07-caching.md), [Queues and streams](../2-building-blocks/09-queues-and-streams.md) and [Files and search](../2-building-blocks/10-files-and-search.md).

Systems built around large language models use everything you have learned, with unusual numbers: requests take seconds, hardware is scarce, answers vary, and cost depends on the length of text.

## How a model serves a request

Text becomes **tokens** (roughly three quarters of an English word each). Then:

1. **Prefill:** read the whole prompt, in parallel. Sets the **time to first token** (TTFT). Limited by computing power.
2. **Decode:** produce one token at a time. Sets the **time per output token**. Limited mostly by memory bandwidth.

So stream the output. Users judge the wait by the first word.

### The KV cache

To avoid re-reading everything for each new token, the model keeps intermediate values in GPU memory. The size per token is:

> 2 × layers × KV heads × head size × bytes per value

For a model with 32 layers, 8 KV heads, a head size of 128 and 2-byte values, that is 128 KB per token. An 8,000-token conversation takes about 1 GB. **Memory, not computing, often limits how many users fit on a GPU.**

### Batching

GPUs are efficient only on many requests at once. Waiting for a batch to finish wastes space, as short answers sit idle while long ones continue. **Continuous batching** adds and removes requests at every step ([Orca](https://www.usenix.org/conference/osdi22/presentation/yu)). **PagedAttention** stores the KV cache in small blocks, like an operating system's memory pages, which wastes far less ([vLLM](https://arxiv.org/abs/2309.06180)).

Other levers:
- **Prefix caching:** reuse work for a shared opening, such as a long system prompt. Put fixed text first and variable text last.
- **Quantisation:** fewer bits per number, for less memory and slightly lower quality.
- **Speculative decoding:** a small model guesses ahead and the large one checks.
- **Separate prefill and decode** machines, so long prompts do not interrupt others' output.

[Anatomy of vLLM](https://vllm.ai/blog/anatomy-of-vllm) walks through a real engine.

## Retrieval-augmented generation (RAG)

Models do not know your private or recent data. [RAG](https://arxiv.org/abs/2005.11401) finds relevant text and adds it to the prompt.

```text
Prepare:  documents -> split into chunks -> embed -> vector index + keyword index
Answer:   question -> search both -> rerank -> best few chunks + question -> model -> answer with sources
```

- **Chunks:** too small loses context, too large adds noise. Start at a few hundred tokens, split on headings, and measure.
- **Hybrid search:** vectors find meaning, and keywords (BM25) find exact names and codes. Use both.
- **Reranking:** a slower, more accurate model orders the top 50 or so and keeps the best few.
- **Permissions:** filter by what the user may see **before** the text reaches the model. Telling the model to keep a secret is not access control.
- **Freshness:** update the index through CDC, and handle deletions.

### Vector search

Exact comparison with millions of vectors is slow, so use approximate search. **[HNSW](https://arxiv.org/abs/1603.09320)** builds layers of links and walks from far to near: fast and accurate, but it needs a lot of memory. One million vectors of 1,536 4-byte numbers is 6 GB before links. **IVF** groups vectors into clusters and searches the nearest few: less memory, and usually lower accuracy at the same speed.

Each has a dial trading accuracy (**recall**) for speed. Measure on your own data.

## Agents

An agent lets the model call tools in a loop. Design for its weaknesses:

- Limit steps, time and money per task.
- Make tools idempotent, as calls will be repeated.
- Save progress after each step so a crash can resume.
- Require human approval for actions that cannot be undone.
- **Prompt injection:** text from web pages, emails or files may contain instructions. Treat model output as untrusted input. Do not give one agent private data, untrusted content and a way to send data out, all together.

## Reliability and cost

- Limit by **tokens**, not only by requests.
- Send easy questions to a small model and hard ones to a large one.
- Cache exact repeats. Be careful with "similar question" caches: a near match can be a wrong answer, or another user's.
- Have a fallback model. Test it, since prompts behave differently.

## Evaluation

You cannot check generated text with `assertEquals`. Keep a set of real questions with known good answers and run it on every change of prompt, model or index. Measure retrieval **separately** from generation: if the right text was never found, no prompt will help. Add user feedback and sampled human review.

## Classic machine learning systems

Recommendations usually run as a funnel: **retrieve** hundreds of candidates from millions cheaply, **rank** them with a better model, then apply rules. Common faults are **training-serving skew** (features computed differently in the two places; a feature store helps) and **drift** (the world changes, so monitor and retrain).

## Check yourself

1. TTFT is bad but output speed is fine. Where do you look?
2. Your RAG bot gives wrong answers. What do you check first?
3. Why limit by tokens rather than requests?

<details><summary>Answers</summary>

1. Queueing, long prompts, and missing prefix caching.
2. Whether the right chunk was retrieved at all.
3. One request can cost a thousand times more than another.

</details>

**Next:** [24. Thinking like an architect](../4b-architect/24-thinking-like-an-architect.md)

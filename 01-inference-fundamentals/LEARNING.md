# Phase 01 · Inference fundamentals and model compression

Weeks 1–5. Everything to study in this phase, week by week: goals, lessons in study order, practice and self-check. To tick lessons and take the quizzes, open this same content in [`web/`](../web/).

---

## Week 1 · Performance anatomy, memory and SLOs

**Goals:** master TTFT, TPOT, ITL and throughput; size VRAM (weights + KV-cache) for a given context and batch; define target SLOs and the cost-per-million-tokens formula; publish this repo and its benchmark template.

**Time budget:** about 10 hours (about 6 h of reading and video, about 4 h of hands-on work). Resources are listed in study order. Items marked *optional* are for going deeper. The four case studies add about 6 hours. The research assignments are optional.

| Day | Block | Hours |
|---|---|---|
| 1 | Goal 1: performance metrics | 2.5 |
| 2 | Goal 2: memory, VRAM and KV-cache | 2.5 |
| 3 | Goal 3: SLOs and cost per million tokens | 2 |
| 4 | Goal 4: repo and first real benchmark | 3 |

All links checked on 2026-12-09.

---

### Goal 1 · Master TTFT, TPOT, ITL and throughput

By the end you should be able to define each metric, say what drives it (prefill, decode, queueing), and explain why raising concurrency increases total throughput but worsens per-user latency.

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [LLM Inference Benchmarking: Fundamental Concepts](https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts) (NVIDIA, 2025) | Article | The best starting point: defines TTFT, ITL/TPOT, E2E, TPS and RPS, and explains why tools compute them differently. | 30 min |
| 2 | [Key metrics for LLM inference](https://bentoml.com/llm/inference-optimization/llm-inference-metrics) (LLM Inference Handbook, BentoML) | Guide | Short recap, including goodput and the latency/throughput trade-off. | 20 min |
| 3 | [NIM Benchmarking: Metrics](https://docs.nvidia.com/nim/benchmarking/llm/latest/metrics.html) (NVIDIA docs) | Docs | Exact formulas, e.g. ITL = (E2E − TTFT) / (output tokens − 1). | 15 min |
| 4 | [Mastering LLM Inference Optimization: From Theory to Cost-Effective Deployment](https://www.youtube.com/watch?v=9tvJ_GYJA-o) (Mark Moyou, NVIDIA, AI Engineer World's Fair 2024) | Video | Prefill vs decode, KV-cache, metrics and cost in one talk. Bridges goals 1 and 2. | 35 min |
| 5 | [LLM Inference Performance Engineering: Best Practices](https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices) (Databricks) | Article | Why decode is memory-bandwidth bound and how batch size affects latency. | 30 min |
| 6 | [Reproducible Performance Metrics for LLM Inference](https://anyscale.com/blog/reproducible-performance-metrics-for-llm-inference) (Anyscale) | Article, optional | How to measure reproducibly and compare providers. | 20 min |
| 7 | [Performance benchmarking methodology](https://artificialanalysis.ai/methodology/performance-benchmarking) (Artificial Analysis) | Methodology, optional | How a public reference benchmark measures output speed and TTFT. | 15 min |

**Practice (30 min):** read [`docs/metrics.md`](../docs/metrics.md). Then explain in your own words the difference between TPOT and ITL in `vllm bench serve`, and why LLMPerf and AIPerf numbers are not directly comparable.

#### Case study · The assistant became slow after a release (75 min)

You are on call. Since yesterday's release, users say that the assistant "takes ages to start". The release made the application add more documents to each prompt. The model is Llama 3.1 8B in BF16 on one 48 GB L40S, and 5 requests arrive per second, the same as before.

| Metric | Before | After |
|---|---|---|
| Prompt tokens, average | 1,200 | 5,800 |
| Output tokens, average | 250 | 250 |
| TTFT p50 / p95 | 0.4 s / 1.1 s | 4.8 s / 8.8 s |
| TPOT p50 | 32 ms | 34 ms |
| ITL p99 | 90 ms | 310 ms |
| Requests running | 40 | 36 |
| Requests waiting | 0 | 35 and growing |
| KV-cache usage | 26% | 99% |
| Output throughput | 1,250 tok/s | 1,000 tok/s |

The KV pool of this server holds about 219,000 tokens.

**Tasks:**

1. Separate the metrics that got worse from those that hardly moved. What does that tell you about prefill, decode and the queue?
2. Calculate how many tokens each request occupies, and how many requests fit in the pool, before and after.
3. A request takes about 9 s once it is running. Calculate how many requests per second the server can finish now, and compare it with those arriving.
4. Explain why ITL p99 got worse while TPOT hardly changed.
5. Propose one measure for the next hour and two for the next weeks. Estimate the effect of each one.
6. Write the incident report in one page: impact, timeline, cause, fix and how to detect it earlier.

**A good answer:**

- Identifies the KV-cache as the limit and proves it with the calculation.
- Explains why the queue will never empty by itself.
- Does not propose "a bigger GPU" without saying what it would solve.
- Adds an alert on a metric that gives warning *before* users notice.

<details>
<summary>Model answer</summary>

**Reading:** TPOT is stable, so decode is healthy. TTFT has exploded and there are requests waiting, so the problem comes before the first token: queue and prefill.

**Memory:** each request used to occupy 1,200 + 250 = 1,450 tokens, and 40 of them took 58,000, or 26% of the pool. Now each one takes 6,050, so only 219,000 / 6,050 ≈ **36 fit**. That is exactly the number running, with the pool at 99%.

**Capacity:** 36 requests / 9 s = **4 per second**, and 5 arrive. The queue grows by about one request per second and will not empty until traffic falls. Throughput drops to 4 × 250 = 1,000 tok/s.

**ITL:** the prefill of long prompts interrupts the decode of the running requests. These are a few long pauses, so they show in the p99 of ITL and are diluted in TPOT.

| Measure | When | Expected effect |
|---|---|---|
| Undo the change, or limit the added text so that the prompt is about 3,000 tokens | Next hour | 3,250 tokens per request, so about 67 fit. About 45 are needed (5 per second × 9 s). |
| KV-cache in FP8 | Weeks | Doubles the pool: about 72 requests of the current size. Check quality first. |
| Second replica | Weeks | Doubles capacity, and cost. |
| Prefix caching | Weeks | Helps only with the part of the prompt that is repeated, such as the system prompt. |

**Alerts:** KV-cache usage above 85% for five minutes, and requests waiting above zero for one minute. Both should fire before most users notice. Add prompt length to the release tests.

</details>

#### Research · Does TTFT grow in a straight line with the prompt? (3 h)

**Question:** on an idle server, what is the relation between prompt length and TTFT, and does TPOT stay constant?

**Hypothesis to test:** TTFT = *a* + *b* × prompt tokens, where *b* is the prefill time per token, and TPOT rises only slightly.

You can run it on your computer with LM Studio, Ollama or llama.cpp. You do not need to rent a GPU.

**Tasks:**

1. Write down hardware, model, precision, server and version.
2. Prepare different prompts of 250, 500, 1,000, 2,000, 4,000 and 8,000 tokens. Make each one start differently, so that the prefix cache does not help.
3. Measure TTFT and TPOT with a fixed output of 100 tokens, 10 times per length, in random order and one request at a time.
4. Fit the line, and report *a*, *b* with its interval and the residuals per length.
5. Use *b* to predict TTFT at 6,000 tokens, then measure it. How far off were you?
6. Write it up in two pages with one chart of TTFT and another of TPOT against prompt length.

**A good answer:**

- Shows all the points, not only the means.
- Looks at the residuals. A pattern in them means that a straight line is not the right model.
- Explains *a* and *b* in physical terms.
- Says that with several requests at once the result would change, because queueing appears.

---

### Goal 2 · Size VRAM (weights + KV-cache) for a given context and batch

By the end you should be able to compute by hand, from a model's `config.json`, how much memory the weights and the KV-cache take, and how many concurrent sequences fit on a GPU.

```
weights  = parameters × bytes_per_parameter
KV-cache = 2 × layers × kv_heads × head_dim × bytes × context × batch
```

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Mastering LLM Techniques: Inference Optimization](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization) (NVIDIA) | Article | Prefill vs decode, the KV-cache formula with a worked example (Llama 2 7B, about 2 GB at 4k tokens), and why decode is bound by memory bandwidth. | 40 min |
| 2 | [All About Transformer Inference](https://jax-ml.github.io/scaling-book/inference) (How To Scale Your Model, Google DeepMind) | Book chapter | The most rigorous treatment: KV-cache size, arithmetic intensity, and when batching stops being free. Read the KV-cache and latency sections. | 90 min |
| 3 | [vLLM: Easy, Fast, and Cheap LLM Serving with PagedAttention](https://vllm.ai/blog/2023-06-20-vllm) (vLLM) | Blog | Why fragmented memory used to limit batch size, and how PagedAttention fixes it. | 15 min |
| 4 | [LLM Memory Calculator](https://sebastianraschka.com/llm-architecture-gallery/memory-calculator/) (Sebastian Raschka) | Calculator | Weights and KV-cache by model, context, batch and precision. Use it to check your hand calculations. | 15 min |
| 5 | [Model memory estimator](https://huggingface.co/docs/accelerate/usage_guides/model_size_estimator) (Hugging Face Accelerate) | Tool | Exact weight size of any Hub model without downloading it. | 10 min |
| 6 | [Conserving memory](https://docs.vllm.ai/en/latest/configuration/conserving_memory/) (vLLM docs) | Docs | The real knobs that control memory: `gpu_memory_utilization`, `max_model_len`, `max_num_seqs`. | 15 min |
| 7 | [Optimization and tuning](https://docs.vllm.ai/en/stable/configuration/optimization) (vLLM docs) | Docs, optional | What to tune once the model fits: preemption, chunked prefill and parallelism. | 20 min |
| 8 | [Efficient Memory Management for LLM Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (Kwon et al., SOSP 2023) | Paper, optional | The vLLM paper. | 60 min |
| 9 | [Efficiently Scaling Transformer Inference](https://arxiv.org/abs/2211.05102) (Pope et al., MLSys 2023) | Paper, optional | Google's classic paper on latency, memory and parallelism in inference. | 60 min |

**Practice (45 min):**

1. Open the `config.json` of Llama 3.1 8B and compute by hand the KV-cache KiB per token. You should get 128 KiB in BF16.
2. Repeat with [`tools/vram_calc.py`](../tools/vram_calc.py) for one 48 GB L40S with 16 sequences of 8k tokens.
3. Start vLLM with that model and compare the `GPU KV cache size: N tokens` log line with your calculation. Record the difference in this folder's README.

#### Case study · Which GPU do you ask for? (90 min)

A consultancy firm will serve an internal assistant on Qwen2.5 14B (14.8B parameters, 48 layers, 8 KV heads, head dimension 128). It must handle **40 conversations at once** with a context of 6,144 tokens each. You have to justify the purchase request. Prices are illustrative.

| Option | Memory | Price |
|---|---|---|
| 1 × L40S | 48 GB | 1.09 USD/h |
| 2 × L40S | 96 GB | 2.18 USD/h |
| 1 × H100 | 80 GB | 2.69 USD/h |

Assume that 90% of the memory is usable, with 1.5 GiB of overhead per GPU.

**Tasks:**

1. Calculate by hand the size of the weights in BF16 and FP8, and the KV-cache per token in BF16 and FP8.
2. For each GPU option, calculate how many conversations fit with: everything in BF16, weights in FP8, and weights and KV-cache in FP8.
3. Check your figures with [`tools/vram_calc.py`](../tools/vram_calc.py).
4. Rule out the options that do not reach 40, and calculate the monthly cost of the rest (730 h).
5. Recommend one, with a plan B in case FP8 loses too much quality. How would you find out?
6. Explain in a paragraph, for someone in purchasing, why the most expensive GPU is not automatically the best.

**A good answer:**

- Shows the calculation step by step, with units.
- Notices which option falls just short of 40.
- Makes the cheap option depend on a quality test with a limit agreed beforehand.
- Remembers that this is the worst case, since few conversations fill their context, and that fitting in memory does not guarantee the latency SLO.

<details>
<summary>Model answer</summary>

**Weights:** 14.8 × 10⁹ × 2 bytes = 27.6 GiB in BF16, and 13.8 GiB in FP8.

**KV per token:** 2 × 48 × 8 × 128 × 2 bytes = 192 KiB in BF16, and 96 KiB in FP8. One conversation of 6,144 tokens takes 1.125 GiB in BF16.

**Usable memory:** 41.7 GiB on one L40S, 83.4 on two and 70.5 on one H100.

| Option | BF16 | Weights in FP8 | Weights and KV in FP8 | Cost per month |
|---|---|---|---|---|
| 1 × L40S | 12 ✗ | 24 ✗ | **49 ✓** | 796 USD |
| 2 × L40S | **49 ✓** | more | more | 1,591 USD |
| 1 × H100 | 38 ✗ | **50 ✓** | more | 1,964 USD |

**Recommendation:** one L40S with weights and KV-cache in FP8, at half the price of the next option. The condition is that quality on your own test set does not fall below the agreed limit.

**Plan B:** two L40S in BF16, which need no quantization at all. The H100 in BF16 holds 38 conversations in the worst case and costs more, so it does not win here. It could win if the latency SLO were very strict, because its memory is much faster.

**Before signing:** load test with 40 real conversations, checking p95 of TTFT and TPOT. Fitting is necessary, not sufficient.

</details>

#### Research · How accurate is the VRAM calculator? (4 h)

**Question:** how much does the KV pool predicted by `vram_calc.py` differ from the one vLLM reports, and where does the difference come from?

**Hypothesis to test:** the error is below 10%, and nearly all of it comes from the fixed overhead of 1.5 GiB, which is a planning value.

It needs a rented GPU for about an hour. Prepare everything beforehand.

**Tasks:**

1. Choose four configurations that change one thing at a time: the model, the precision or `gpu_memory_utilization`.
2. Write down the prediction for each one *before* starting the server.
3. Start vLLM and record the line `GPU KV cache size: N tokens`, together with the version and the full command.
4. Calculate the relative error, and the overhead that would make each prediction exact.
5. Decide whether one corrected overhead works for all four, or whether it depends on the model.
6. Propose the change to the calculator, and test it on a fifth configuration that you did not use to adjust it.

**A good answer:**

- Records predictions before measurements.
- Changes one variable at a time.
- Tests the correction on new data.
- Includes the raw logs, so that anyone can check the figures.

---

### Goal 3 · Define target SLOs and the cost-per-million-tokens formula

By the end you should be able to justify TTFT and TPOT SLOs per use case, and compute cost per million tokens from **goodput** (the highest throughput that still meets the SLO), not from peak throughput.

```
USD per M tokens = (USD per GPU-hour × num_GPUs) / (tok/s at the goodput point × 3600 × utilization) × 1,000,000
```

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Service Level Objectives](https://sre.google/sre-book/service-level-objectives/) (Google SRE Book, ch. 4) | Book chapter | The basics of SLI, SLO and SLA, and why percentiles beat means. | 45 min |
| 2 | [Implementing SLOs](https://sre.google/workbook/implementing-slos/) (Google SRE Workbook, ch. 2) | Book chapter | How to choose SLIs, set targets and use error budgets. You will need it in the Kubernetes phase with Prometheus. | 60 min |
| 3 | [Service Level Objectives](https://blog.vllm.ai/guidellm/main/guides/service_level_objectives) (GuideLLM guide, vLLM) | Guide | Concrete targets per use case, all at p99. For example, chat at TTFT ≤ 200 ms and ITL ≤ 50 ms, or RAG at TTFT ≤ 300 ms and ITL ≤ 100 ms. | 15 min |
| 4 | [MLPerf Inference v5.0](https://developer.nvidia.com/blog/nvidia-blackwell-delivers-massive-performance-leaps-in-mlperf-inference-v5-0) (NVIDIA) and [AMD MLPerf results](https://www.amd.com/en/blogs/2024/engineering-insights-unveiling-mlperf-results-on.html) | Articles | Industry benchmark limits. Llama 2 70B server: TTFT ≤ 2 s and TPOT ≤ 200 ms. Interactive: TTFT ≤ 450 ms and TPOT ≤ 40 ms. | 15 min |
| 5 | [DistServe](https://arxiv.org/abs/2401.09670) (Zhong et al., OSDI 2024) | Paper | Defines goodput under TTFT/TPOT SLOs. The introduction and section 2 are enough. | 30 min |
| 6 | [How Much Does Your LLM Inference Cost?](https://developer.nvidia.com/blog/llm-inference-benchmarking-how-much-does-your-llm-inference-cost) (NVIDIA, 2025) | Article | The full method: latency/throughput curve, pick the point that meets the SLO, size instances, and derive cost per million tokens. | 30 min |
| 7 | [Revisiting SLOs and System Level Metrics in LLM Serving](https://arxiv.org/html/2410.14257v2) (Wang et al., 2024) | Paper, optional | A critique of current metrics, which can reward tricks such as delaying tokens, and a proposed SLO tied to reading speed. | 30 min |
| 8 | [RunPod GPU pricing](https://www.runpod.io/gpu-cloud/pricing) | Reference | The hourly price that goes into the formula. Always record the date you checked it. | 5 min |

The SLOs proposed in [`docs/slos-and-cost.md`](../docs/slos-and-cost.md) (TTFT p95 ≤ 2 s and TPOT p95 ≤ 100 ms for the *standard* tier) are looser than GuideLLM's. After resources 3 and 4, decide whether to tighten them or keep both tiers for comparison.

**Practice (30 min):** using the example in [`docs/slos-and-cost.md`](../docs/slos-and-cost.md) (A100 at 2.09 USD/h, 2,500 tok/s), compute cost per million tokens by hand at utilization 1.0 and 0.4. You should get 0.23 and 0.58 USD. Then compare with the per-million output-token price of a commercial API for a model of the same size.

#### Case study · Pay for an API or run your own GPUs? (2 h)

The technical director of an online shop asks you: "Do we stay with the API or run our own model?". The traffic is RAG: 16 input tokens for each output token. Prices are illustrative.

| Data | Value |
|---|---|
| Output tokens per month | 600 million |
| Input tokens per month | 9,600 million |
| API price | 0.10 USD per million input, 0.40 USD per million output |
| GPU price | 1.09 USD/h |
| Output throughput of one GPU while meeting the SLO | 1,500 tok/s |
| Hours with traffic | 10 h per day, 22 days per month |
| Peak traffic | 3 times the average of those hours |
| Maintenance, if you run it yourself | 400 USD per month |

**Tasks:**

1. Calculate the monthly cost of the API, and its cost per million *output* tokens with the input included.
2. Calculate the average and peak tokens per second during working hours, and how many GPUs the peak needs.
3. Calculate the cost of running your own with the GPUs on 24 h a day, and only during working hours.
4. Find the monthly volume from which each of those two ways is cheaper than the API. Remember that GPUs come in whole units and that the peak grows with the volume.
5. Compare your real cost per million with the ideal one, at utilization 1.0. Explain the gap.
6. List what the calculation leaves out, for and against each option.
7. Write the recommendation in one page, with the figure that would make you change your mind.

**A good answer:**

- Sizes for the peak, not for the average.
- Includes input tokens in the API cost. With RAG they are most of the bill.
- Gives a break-even volume, not only an answer for today, and adds GPUs as the volume grows.
- Separates facts, assumptions and opinions.

<details>
<summary>Model answer</summary>

**API:** 9,600 × 0.10 + 600 × 0.40 = 960 + 240 = **1,200 USD per month**, or 2.00 USD per million output tokens.

**Load:** 600 million / (220 h × 3,600) ≈ 758 tok/s on average and 2,273 at the peak. One GPU gives 1,500, so **two are needed**.

| Option | GPUs | Maintenance | Total per month |
|---|---|---|---|
| Own, 24 h a day | 1,591 USD | 400 USD | 1,991 USD |
| Own, only working hours | 480 USD | 400 USD | **880 USD** |
| API | | | 1,200 USD |

**From what volume?** With a peak of 3 times the average, each GPU covers 396 million output tokens per month.

- *24 h a day:* a GPU costs 796 USD per month, or 2.01 USD per million even when it is full. The API costs 2.00, so this way **never pays off**, at any volume.
- *Only working hours:* a full GPU costs 0.61 USD per million. With one GPU it pays off from 320 million. At 396 million a second GPU is needed and the API wins again, until 440 million. From there on, your own is always cheaper.

**Real against ideal cost:** 480 / 600 = 0.80 USD per million, against an ideal of 1.09 / 5.4 = 0.20. It is four times higher because the two GPUs work at only 25% of their capacity on average: they are there for the peak.

**Left out.** In favour of the API: no on-call duty, better models over time, no fixed cost, and no second replica for failures. In favour of your own: control of the data, a fixed version of the model, fine-tuning, and protection against price rises.

**Recommendation:** running your own only pays if the GPUs are switched off outside working hours, and then it saves about 320 USD a month. That margin is small compared with the risk and with the work to set it up. Stay with the API for now, and look at it again at about 1,000 million output tokens a month, when three GPUs would save about 880 USD, or if a data requirement forces it.

A different answer is valid if you justify it: for example, running your own now because the customer data cannot leave the company.

</details>

#### Research · How much does a stricter SLO cost? (3 h)

**Question:** how does cost per million tokens change as the TPOT limit is tightened, and is there a point where it shoots up?

**Hypothesis to test:** cost rises slowly at first and then abruptly, because below a certain limit only very small batches pass.

Use the sweep from the practice of goal 4. If you have not done it yet, leave this one for later.

**Tasks:**

1. Take the results of your sweep: throughput and p95 of TTFT and TPOT at each concurrency.
2. For TPOT limits of 30, 40, 50, 75, 100 and 150 ms, find the highest throughput that passes. Keep the TTFT limit fixed.
3. Calculate cost per million at each limit and draw it.
4. Repeat with p50 and p99 instead of p95. How much does the choice of percentile change the cost?
5. Add as references the limits of MLPerf and of GuideLLM that you read about in the lessons.
6. Conclude: if a client asks for 50 ms instead of 100 ms, how much more would you charge?

**A good answer:**

- Remembers that the sweep has few levels, so the curve goes in steps, and adds levels near the jump.
- Labels the chart so that it can be understood without the text.
- Turns the result into a business decision.
- States that it is valid for one model, one GPU and one type of request.

---

### Goal 4 · Publish the repo and its benchmark template

By the end you should have `k8s-llmops-lab` published and a first real benchmark run with the template. It becomes the baseline for week 2's quantization work.

| # | Resource | Type | Why read it | Time |
|---|---|---|---|---|
| 1 | [Fast & Efficient LLM Inference with vLLM](https://www.deeplearning.ai/short-courses/fast-efficient-llm-inference-with-vllm/) (DeepLearning.AI and Red Hat, free) | Course with labs | In 1.5 h you quantize, serve with vLLM and benchmark with GuideLLM against p95/p99 SLOs. The bridge between theory and this repo. | 90 min |
| 2 | [vllm bench serve](https://docs.vllm.ai/en/v0.32.0/cli/bench/serve/) (vLLM docs, CLI) | Docs | The flags used by `run_sweep.sh`: `--max-concurrency`, `--goodput`, `--percentile-metrics`, `--ignore-eos`. | 20 min |
| 3 | [GuideLLM](https://github.com/vllm-project/guidellm) (vLLM project) | Tool | The alternative with automatic sweeps and HTML reports. Use it to cross-check `vllm bench serve` results. | 20 min |
| 4 | [How to deploy and benchmark vLLM with GuideLLM on Kubernetes](https://developers.redhat.com/articles/2025/12/24/how-deploy-and-benchmark-vllm-guidellm-kubernetes) (Red Hat Developer, 2025) | Tutorial | The benchmark as a Job inside the cluster. A preview of phase 3. | 30 min |
| 5 | [llm-d benchmark tools](https://llm-d.ai/docs/architecture/Components/benchmark) (llm-d) | Docs, optional | How llm-d automates deployment, load and reproducible reports. The reference for phase 4. | 15 min |
| 6 | [Licensing a repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) (GitHub Docs) | Docs | How GitHub detects the Apache 2.0 license and what it means for people reusing your code. | 10 min |

**Practice (90 min):**

1. Create the empty public repo and push the prepared content.
2. Rent an RTX 4090 or an L40S and start vLLM with Llama 3.1 8B Instruct or Qwen2.5 7B Instruct.
3. Run [`benchmarks/scripts/run_sweep.sh`](../benchmarks/scripts/run_sweep.sh) with the example config.
4. Fill in [`benchmarks/TEMPLATE.md`](../benchmarks/TEMPLATE.md) as the report `01-baseline-bf16`.
5. Add the first row to the results table in the main README.

#### Case study · Review a benchmark before buying (90 min)

A supplier wants to sell your company an optimisation service. It sends this report as proof:

> *Our FP8 version is 2.1× faster than your BF16 and cuts the cost by half. We measured 3,150 tok/s against 1,500 tok/s. The average latency was excellent in both cases. The tests were done on our servers with the latest version of vLLM. For BF16 we used the figure that you published in March.*

When you ask for details, they add: FP8 was measured at concurrency 128 and BF16 at 32, each test ran once, answers ended when the model decided, and the raw files were not kept.

**Tasks:**

1. List every problem you find. For each one, explain how it can change the result and in whose favour.
2. Separate the problems that invalidate the conclusion from those that only make it less precise.
3. Design the correct test: what is kept the same, what changes, at which levels, how many repetitions and what is reported.
4. Say which evidence about *quality* is missing, and how you would measure it.
5. Write the reply to the supplier in one page. It must be polite and specific, and must say what would convince you.

**A good answer:**

- Finds at least seven problems.
- Does not conclude that FP8 is worse. It concludes that this report does not prove anything.
- Asks for a test that the supplier can really do.
- Uses the fields of [`benchmarks/TEMPLATE.md`](../benchmarks/TEMPLATE.md) as a checklist.

<details>
<summary>Model answer</summary>

| Problem | Effect |
|---|---|
| Different concurrency, 128 against 32 | **Invalidates it.** Throughput rises with concurrency in any precision, so this alone could explain the difference. |
| Different dates, and probably different vLLM versions | **Invalidates it.** Part of the gain may come from the engine. |
| Different servers | **Invalidates it.** The GPU, the driver or the load may not match. |
| No SLO | **Invalidates the cost claim.** Cost is calculated at the goodput point, not at any throughput. |
| Free output length | Serious. If one version answers more briefly, it does a different job. |
| Mean latency only, with no figures | Serious. It hides the tail. "Excellent" is not a measurement. |
| One repetition | Makes it less precise. There is no way to know the noise. |
| No raw files | Nobody can check it. |
| No price, provider or date | The cost cannot be reproduced. |
| No quality measurement | It may be faster and answer worse. |

**Correct test:** same GPU, same version of vLLM, same day, 4,096 input and 256 output tokens with `--ignore-eos`, and a warm-up that is discarded. Sweep both precisions from 1 to 128, find the goodput point of each one under the `standard` tier and repeat it at least three times, alternating BF16 and FP8. Report p50, p95 and p99, the median and the spread, the price with its date and the JSON files.

**Quality:** the same evaluation set for both versions, with one general test and one from your own business, and a maximum loss agreed beforehand.

**What would convince you:** that, under the same conditions, the cost at the goodput point falls by more than the variation between repetitions, with no loss of quality above the agreed limit.

</details>

#### Research · How much noise does your benchmark have? (4 h)

**Question:** if you repeat exactly the same benchmark, how much does the result change, and what is the smallest improvement that you can detect?

**Hypothesis to test:** within one session the variation is below 2%, and it is larger between sessions or between machines.

**Tasks:**

1. Choose one configuration and one concurrency level, the goodput point if you have it.
2. Repeat it 10 times without restarting the server, and then 5 more times restarting it each time.
3. If you can, repeat it on another day or on another machine of the same type.
4. For throughput and for the p95 of TTFT and TPOT, calculate the mean, the standard deviation and the coefficient of variation (CV) of each group.
5. Calculate how many repetitions per variant you need to detect a difference *d*, with the approximation *n* ≈ 16 × (CV / *d*)².
6. Propose a rule for this repo: how many repetitions, and from what difference a result counts as an improvement.

**A good answer:**

- Separates variation within a session from variation between sessions.
- Shows every run in the chart.
- Interprets the formula correctly: with a CV of 2%, detecting 3% takes about 7 repetitions per variant, and detecting 1.5% takes about 28.
- Compares the result with the repo's current rule of three repetitions, and says whether it is enough.

---

### Self-check

If you can answer these without looking, the topic is done.

- [ ] Why does TTFT grow with prompt length while TPOT barely changes?
- [ ] Why is decode bound by memory bandwidth rather than compute at small batch sizes?
- [ ] If concurrency goes from 16 to 64, what happens to total throughput, TPOT and TTFT? When does throughput stop rising?
- [ ] How much KV-cache does one token of Llama 3.1 70B take in BF16 and in FP8? Why does GQA cut it by 8×?
- [ ] How many 32k-token sequences fit on two 80 GB H100s with that model in FP8?
- [ ] Why is cost per million tokens computed from goodput rather than peak throughput?
- [ ] Why is an SLO set at p95 or p99 rather than on the mean?
- [ ] What happens to cost per million tokens if the GPU only runs at 40% of its capacity over the day?

---

## Week 2 · Practical quantization

**Goals:** choose between FP8, AWQ, GPTQ and GGUF (INT4); quantize an 8B–14B model and measure quality vs speed; quantize the KV-cache (`--kv-cache-dtype fp8`).

**Tools:** LLM Compressor, AutoAWQ, vLLM, lm-evaluation-harness.

_Lessons to be added._

---

## Week 3 · Structured pruning

**Goals:** prune layers and attention heads (e.g. 8B to 4B) and recover quality with short training.

**Tools:** NVIDIA Minitron / Model Optimizer, LLM Compressor, MergeKit.

_Lessons to be added._

---

## Week 4 · Teacher → student distillation

**Goals:** generate synthetic data with a large model and train a 3B–8B student for a specific task.

**Tools:** vLLM batch generation, TRL, distilabel.

_Lessons to be added._

---

## Week 5 · Inference engines and phase benchmark

**Goals:** serve the compressed models on vLLM and SGLang; load tests and prefix-cache hit rate.

**Tools:** vLLM, SGLang, GuideLLM, `vllm bench serve`.

_Lessons to be added._

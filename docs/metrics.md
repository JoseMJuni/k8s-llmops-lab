# Inference performance metrics

Every benchmark in this repo reports the same metrics, measured on the client side against an OpenAI-compatible endpoint with streaming enabled.

| Metric | Definition | Unit | What drives it |
|---|---|---|---|
| **TTFT** (time to first token) | Request sent → first non-empty token received. Includes queueing, prefill and network. | ms | Prompt length, prefill compute, queue depth, prefix-cache hits |
| **TPOT** (time per output token) | `(E2E − TTFT) / (output_tokens − 1)`, computed per request, then aggregated. | ms/token | Decode step time: memory bandwidth, batch size, model size |
| **ITL** (inter-token latency) | Time between two consecutive streamed tokens, aggregated over all token gaps of all requests. | ms | Same as TPOT, plus scheduler stalls (e.g. a prefill of another request interrupting decode) |
| **E2E latency** | Request sent → last token received. `E2E = TTFT + TPOT × (output_tokens − 1)` | s | All of the above |
| **Output throughput** | Output tokens of all completed requests / benchmark wall time | tok/s | Batch size the KV-cache allows, decode efficiency |
| **Total throughput** | (Input + output tokens) / wall time | tok/s | Same, plus prefill efficiency |
| **Request throughput** | Completed requests / wall time | req/s | Workload shape |
| **Goodput** | Requests per second that **meet all SLOs** (TTFT, TPOT, E2E) | req/s | The number that matters for cost |

## Notes that avoid wrong comparisons

- **TPOT vs ITL.** Many tools treat them as synonyms. In `vllm bench serve`, TPOT is a per-request average (each request weighs the same), while ITL is per token gap (long requests weigh more). They diverge when chunked prefill or preemption causes stalls; report both.
- **TTFT excluded from TPOT.** NVIDIA AIPerf and `vllm bench serve` exclude the first token from TPOT. LLMPerf includes it. Always state which tool produced a number.
- **Per-user vs system throughput.** Per-user speed is about `1 / TPOT`. System throughput rises with concurrency until the GPU saturates; after that, only latency grows.
- **Percentiles, not means.** SLOs are stated on p95 (or p99). Report p50, p95 and p99.
- **Fixed output length.** Use `--ignore-eos` with fixed `--random-output-len` so runs are comparable across models.
- **Warm-up.** Discard the first run after a server start (CUDA graph capture, cold prefix cache).

## Load models

- **Closed loop (`--max-concurrency N`)**: N users each send the next request when the previous one ends. Best for "how many concurrent users per GPU".
- **Open loop (`--request-rate R`)**: Poisson arrivals at R req/s regardless of the server. Closer to production; reveals queueing.

This repo sweeps closed-loop concurrency (1, 2, 4, … 128) first, then confirms the chosen point with open-loop rate.

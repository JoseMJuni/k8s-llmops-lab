# SLOs and cost per million tokens

## Target SLOs

Each benchmark is evaluated against one SLO tier. A configuration **passes** when the p95 of every latency metric is under the limit and the error rate is under 1%.

| Tier | Use case | TTFT p95 | TPOT p95 | Per-user speed | Default workload (in / out tokens) |
|---|---|---|---|---|---|
| `interactive` | Chat, copilots, voice | ≤ 500 ms | ≤ 50 ms | ≥ 20 tok/s | 512 / 256 |
| `standard` (default) | RAG, assistants, internal tools | ≤ 2 s | ≤ 100 ms | ≥ 10 tok/s | 4096 / 256 |
| `batch` | Summarization, extraction, offline jobs | no limit | no limit | n/a | 8192 / 512, E2E p95 ≤ 120 s |

Why these numbers:
- MLPerf Inference uses TTFT ≤ 2 s / TPOT ≤ 200 ms for the Llama 2 70B *server* scenario and TTFT ≤ 450 ms / TPOT ≤ 40 ms for the *interactive* scenario. `standard` keeps the 2 s TTFT and tightens TPOT to 100 ms; `interactive` is close to MLPerf interactive.
- People read at roughly 5–8 tokens/s, so ≥ 10 tok/s keeps streaming ahead of the reader.
- p95 instead of p99 because lab runs are a few hundred requests; p99 is reported but not gated.

Availability-style SLOs (for the Kubernetes phases, measured from Prometheus over 30 days): 99.5% of requests succeed (non-5xx) and 99% meet the tier's latency limits. The 0.5% / 1% are the error budgets.

## Cost per million tokens

The headline number of every report. It uses **goodput**: the highest throughput at which the SLO still passes, not the peak throughput.

```
cost_per_Mtok_output = (gpu_price_per_hour × num_gpus) / (output_tok_per_s_at_SLO × 3600 × utilization) × 1,000,000
```

- `gpu_price_per_hour`: on-demand price of one GPU (record provider, GPU model and date in the report).
- `num_gpus`: all GPUs serving the replica (TP × replicas).
- `output_tok_per_s_at_SLO`: output throughput of the highest concurrency level that passes the tier.
- `utilization`: share of the hour the system actually runs at that load. `1.0` for benchmark numbers (best case); use real traffic (e.g. 0.3–0.6) for production estimates.

Also report the **blended** cost, using total (input + output) tokens/s in the denominator. Prefill-heavy workloads (RAG) look much cheaper per total token than per output token; showing both avoids misleading comparisons with API price lists, which charge input and output separately.

### Example

A100 PCIe 80 GB at 2.09 USD/h, 1 GPU, 2,500 output tok/s at SLO:

```
2.09 / (2500 × 3600) × 1e6 = 0.232 USD per million output tokens   (utilization 1.0)
0.232 / 0.4                = 0.58  USD per million output tokens   (utilization 0.4)
```

`benchmarks/scripts/summarize.py` computes both numbers for every run.

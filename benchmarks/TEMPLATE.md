# <Experiment title>

> **Result in one line:** <e.g. FP8 serves Llama 3.1 8B at 0.15 USD/M output tokens under the standard SLO on one L40S, 38% cheaper than BF16.>

| | |
|---|---|
| Phase / week | <01 / week 2> |
| Date (UTC) | <YYYY-MM-DD> |
| Question | <What decision does this benchmark inform?> |
| SLO tier | <interactive / standard / batch> (TTFT p95 ≤ … ms, TPOT p95 ≤ … ms) |

## Setup

| Item | Value |
|---|---|
| Model (HF id, revision) | |
| Precision (weights / KV-cache) | |
| Engine and version | <vLLM 0.x.y / SGLang 0.x.y> |
| Server flags | `<full command line>` |
| GPU (type × count), driver, CUDA | |
| Platform | <bare VM / Kubernetes version, node type> |
| Provider and price | <RunPod, 1.09 USD/GPU-h, checked YYYY-MM-DD> |
| Benchmark tool and version | <vllm bench serve 0.x.y> |
| Workload | <random, input 4096, output 256, ignore-eos, 200 prompts/level> |
| Load model | <closed-loop concurrency 1…128 / open-loop rate R req/s> |

## VRAM budget

| Weights (GiB) | KV per token (KiB) | KV pool reported by engine (tokens) | Max concurrency at full context |
|---|---|---|---|
| | | | |

Calculator: `python tools/vram_calc.py …` → <paste output>. Difference vs engine log: <…>.

## Results

<paste summary.md table>

**Goodput point:** concurrency …, … output tok/s, … USD/M output tokens (… USD/M total tokens).

Charts: throughput vs TTFT p95, throughput vs TPOT p95 (one line per variant).

## Comparison

| Variant | Goodput point (concurrency) | Output tok/s at SLO | TTFT p95 | TPOT p95 | USD / M output tokens | Quality (if relevant) |
|---|---|---|---|---|---|---|
| Baseline | | | | | | |
| <Variant> | | | | | | |

## Findings

1. <What changed and why (bandwidth, KV capacity, prefill cost, …).>
2. <Surprises, failed runs, preemptions, OOMs.>

## Reproduce

```bash
<exact commands, including server start>
```

Raw results: `benchmarks/results/<label>/<timestamp>/`

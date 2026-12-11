# Benchmarks

Every number published from this repo comes from this folder, with its config, raw results and environment snapshot.

## Layout

```
benchmarks/
├── configs/    one .env file per experiment (model, workload, SLO tier, GPU price)
├── scripts/    run_sweep.sh (vllm bench serve sweep), summarize.py (SLO check + cost/Mtok)
├── results/    raw JSON per run: results/<label>/<UTC timestamp>/c<concurrency>.json
└── reports/    one Markdown report per experiment, written from TEMPLATE.md
```

## Method

1. Start the server (vLLM, SGLang, or the Kubernetes gateway) and record its exact flags in the report.
2. Copy `configs/example-llama31-8b-standard.env`, edit it, then run:
   ```bash
   pip install vllm   # provides the `vllm bench serve` client
   benchmarks/scripts/run_sweep.sh benchmarks/configs/<experiment>.env
   ```
3. The script runs a discarded warm-up, sweeps closed-loop concurrency with fixed input/output lengths (`--ignore-eos`), saves JSON per level and writes `summary.md` / `summary.csv`.
4. The **goodput point** is the highest-throughput level that meets the SLO tier at p95 with < 1% errors. Cost per million tokens is computed there (see [`docs/slos-and-cost.md`](../docs/slos-and-cost.md)).
5. Copy `TEMPLATE.md` to `reports/<phase>-<short-name>.md`, fill it in and link it from the phase README.

## Rules

- Same workload, same tool, same tool version for anything you compare.
- Report p50 / p95 / p99, not only means.
- Record GPU price with provider and date; prices change.
- Repeat the goodput point 3 times; report the median and the spread.
- Commit raw results. A chart without its JSON is not a result.

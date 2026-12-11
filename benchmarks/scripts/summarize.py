#!/usr/bin/env python3
"""Summarize `vllm bench serve --save-result` JSON files into a Markdown table and CSV.

For every concurrency level it checks the SLO tier (p95) and computes cost per
million tokens. The best passing level is the configuration's goodput point.

Usage:
  python benchmarks/scripts/summarize.py <results_dir> --tier standard --gpu-price 1.09 --num-gpus 1
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

# Keep in sync with docs/slos-and-cost.md
TIERS = {
    "interactive": {"p95_ttft_ms": 500, "p95_tpot_ms": 50},
    "standard": {"p95_ttft_ms": 2000, "p95_tpot_ms": 100},
    "batch": {"p95_e2el_ms": 120_000},
}
MAX_ERROR_RATE = 0.01


def cost_per_mtok(price_per_hour: float, num_gpus: int, tok_per_s: float, utilization: float = 1.0) -> float:
    """USD per million tokens at a sustained token rate."""
    if tok_per_s <= 0:
        return float("inf")
    return price_per_hour * num_gpus / (tok_per_s * 3600 * utilization) * 1e6


def load_row(path: Path, tier: str, price: float, gpus: int, utilization: float) -> dict:
    d = json.loads(path.read_text())
    completed = d.get("completed", 0)
    total = d.get("num_prompts") or completed + d.get("failed", 0) or completed
    error_rate = 1 - completed / total if total else 1.0
    limits = TIERS[tier]
    violations = [k for k, lim in limits.items() if d.get(k) is None or d[k] > lim]
    passed = not violations and error_rate <= MAX_ERROR_RATE
    out_tps = d.get("output_throughput", 0.0)
    tot_tps = d.get("total_token_throughput", 0.0)
    return {
        "file": path.name,
        "concurrency": d.get("max_concurrency"),
        "completed": completed,
        "error_rate": round(error_rate, 4),
        "req_per_s": round(d.get("request_throughput", 0.0), 2),
        "output_tok_s": round(out_tps, 1),
        "total_tok_s": round(tot_tps, 1),
        "ttft_p50_ms": d.get("median_ttft_ms") or d.get("p50_ttft_ms"),
        "ttft_p95_ms": d.get("p95_ttft_ms"),
        "ttft_p99_ms": d.get("p99_ttft_ms"),
        "tpot_p50_ms": d.get("median_tpot_ms") or d.get("p50_tpot_ms"),
        "tpot_p95_ms": d.get("p95_tpot_ms"),
        "itl_p95_ms": d.get("p95_itl_ms"),
        "e2el_p95_ms": d.get("p95_e2el_ms"),
        "goodput_req_s": d.get("request_goodput"),
        "slo_pass": passed,
        "violations": ",".join(violations),
        "usd_per_Mtok_output": round(cost_per_mtok(price, gpus, out_tps, utilization), 4),
        "usd_per_Mtok_total": round(cost_per_mtok(price, gpus, tot_tps, utilization), 4),
    }


def fmt(v):
    if isinstance(v, float):
        return f"{v:,.1f}" if abs(v) >= 10 else f"{v:.3f}"
    return "" if v is None else str(v)


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("results_dir", type=Path)
    p.add_argument("--tier", choices=sorted(TIERS), default="standard")
    p.add_argument("--gpu-price", type=float, required=True, help="USD per GPU-hour")
    p.add_argument("--num-gpus", type=int, default=1)
    p.add_argument("--utilization", type=float, default=1.0)
    a = p.parse_args(argv)

    files = sorted(a.results_dir.glob("c*.json"), key=lambda f: int(f.stem[1:]) if f.stem[1:].isdigit() else 0)
    if not files:
        print(f"no c*.json files in {a.results_dir}", file=sys.stderr)
        return 1
    rows = [load_row(f, a.tier, a.gpu_price, a.num_gpus, a.utilization) for f in files]

    with open(a.results_dir / "summary.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

    cols = ["concurrency", "req_per_s", "output_tok_s", "ttft_p95_ms", "tpot_p95_ms", "itl_p95_ms",
            "error_rate", "slo_pass", "usd_per_Mtok_output", "usd_per_Mtok_total"]
    print(f"SLO tier: {a.tier} {TIERS[a.tier]} | price {a.gpu_price} USD/h x {a.num_gpus} GPU | "
          f"utilization {a.utilization}\n")
    print("| " + " | ".join(cols) + " |")
    print("|" + "---|" * len(cols))
    for r in rows:
        print("| " + " | ".join(fmt(r[c]) for c in cols) + " |")

    passing = [r for r in rows if r["slo_pass"]]
    print()
    if passing:
        best = max(passing, key=lambda r: r["output_tok_s"])
        print(f"**Goodput point:** concurrency {best['concurrency']}, {best['output_tok_s']} output tok/s, "
              f"**{best['usd_per_Mtok_output']} USD/M output tokens** "
              f"({best['usd_per_Mtok_total']} USD/M total tokens).")
    else:
        print("**No concurrency level meets the SLO.**")
    return 0


if __name__ == "__main__":
    sys.exit(main())

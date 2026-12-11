#!/usr/bin/env python3
"""VRAM and KV-cache sizing for decoder-only LLM serving.

Usage examples:
  python tools/vram_calc.py --preset llama-3.1-8b --context 8192 --batch 16
  python tools/vram_calc.py --preset llama-3.1-70b --weight-dtype fp8 --kv-dtype fp8 \
      --context 32768 --batch 8 --gpu-mem-gib 80 --num-gpus 2
  python tools/vram_calc.py --params-b 14 --layers 48 --kv-heads 8 --head-dim 128 \
      --context 4096 --batch 32 --gpu-mem-gib 48

Formulas (see docs/vram-sizing.md):
  weights_bytes     = params * bytes_per_param(weight_dtype)
  kv_bytes_per_tok  = 2 * layers * kv_heads * head_dim * bytes_per_elem(kv_dtype)
  kv_bytes          = kv_bytes_per_tok * context * batch
  usable_bytes      = gpu_mem * num_gpus * gpu_mem_utilization - overhead
  max_kv_tokens     = (usable_bytes - weights_bytes) / kv_bytes_per_tok
  max_concurrency   = max_kv_tokens / context   (worst case: every sequence at full context)

Architecture values come from each model's config.json on Hugging Face:
  num_hidden_layers, num_key_value_heads, head_dim (or hidden_size / num_attention_heads).
"""
from __future__ import annotations

import argparse
import sys

GIB = 1024**3

# Bytes per parameter. INT4 formats carry extra scales/zeros; 0.5625 ~ 4.5 bits/param
# is a reasonable planning number for group size 128.
DTYPE_BYTES = {
    "fp32": 4.0,
    "bf16": 2.0,
    "fp16": 2.0,
    "fp8": 1.0,
    "int8": 1.0,
    "int4": 0.5625,
}

# Values from the public config.json files of each model.
PRESETS = {
    "llama-3.1-8b": dict(params_b=8.03, layers=32, kv_heads=8, head_dim=128),
    "llama-3.1-70b": dict(params_b=70.6, layers=80, kv_heads=8, head_dim=128),
    "qwen2.5-7b": dict(params_b=7.62, layers=28, kv_heads=4, head_dim=128),
    "qwen2.5-14b": dict(params_b=14.8, layers=48, kv_heads=8, head_dim=128),
    "mistral-7b-v0.3": dict(params_b=7.25, layers=32, kv_heads=8, head_dim=128),
}


def parse_args(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--preset", choices=sorted(PRESETS))
    p.add_argument("--params-b", type=float, help="parameters in billions")
    p.add_argument("--layers", type=int)
    p.add_argument("--kv-heads", type=int, help="num_key_value_heads (GQA)")
    p.add_argument("--head-dim", type=int)
    p.add_argument("--weight-dtype", default="bf16", choices=sorted(DTYPE_BYTES))
    p.add_argument("--kv-dtype", default="bf16", choices=["fp32", "bf16", "fp16", "fp8"])
    p.add_argument("--context", type=int, required=True, help="tokens per sequence (prompt + output)")
    p.add_argument("--batch", type=int, default=1, help="concurrent sequences")
    p.add_argument("--gpu-mem-gib", type=float, help="memory per GPU in GiB (e.g. 24, 48, 80)")
    p.add_argument("--num-gpus", type=int, default=1, help="tensor-parallel GPUs")
    p.add_argument("--gpu-mem-utilization", type=float, default=0.90, help="vLLM --gpu-memory-utilization")
    p.add_argument("--overhead-gib", type=float, default=1.5,
                   help="per-GPU activations, CUDA graphs, NCCL buffers (planning value)")
    args = p.parse_args(argv)

    if args.preset:
        for k, v in PRESETS[args.preset].items():
            if getattr(args, k) is None:
                setattr(args, k, v)
    missing = [k for k in ("params_b", "layers", "kv_heads", "head_dim") if getattr(args, k) is None]
    if missing:
        p.error("missing " + ", ".join("--" + m.replace("_", "-") for m in missing) + " (or use --preset)")
    return args


def compute(a) -> dict:
    weights = a.params_b * 1e9 * DTYPE_BYTES[a.weight_dtype]
    kv_per_tok = 2 * a.layers * a.kv_heads * a.head_dim * DTYPE_BYTES[a.kv_dtype]
    kv_total = kv_per_tok * a.context * a.batch
    out = dict(weights=weights, kv_per_tok=kv_per_tok, kv_total=kv_total, required=weights + kv_total)
    if a.gpu_mem_gib:
        usable = (a.gpu_mem_gib * GIB * a.gpu_mem_utilization - a.overhead_gib * GIB) * a.num_gpus
        free_for_kv = usable - weights
        out.update(usable=usable, free_for_kv=free_for_kv,
                   max_kv_tokens=max(free_for_kv, 0) / kv_per_tok,
                   fits=out["required"] <= usable)
        out["max_concurrency"] = out["max_kv_tokens"] / a.context
    return out


def main(argv=None) -> int:
    a = parse_args(argv)
    r = compute(a)
    print(f"Model: {a.preset or 'custom'}  params={a.params_b}B  layers={a.layers}  "
          f"kv_heads={a.kv_heads}  head_dim={a.head_dim}")
    print(f"Weights ({a.weight_dtype}):            {r['weights'] / GIB:8.2f} GiB")
    print(f"KV-cache per token ({a.kv_dtype}):     {r['kv_per_tok'] / 1024:8.1f} KiB")
    print(f"KV-cache for {a.batch} x {a.context} tokens: {r['kv_total'] / GIB:8.2f} GiB")
    print(f"Weights + KV-cache:              {r['required'] / GIB:8.2f} GiB")
    if "usable" in r:
        print(f"Usable on {a.num_gpus} x {a.gpu_mem_gib:g} GiB "
              f"(util={a.gpu_mem_utilization}, overhead={a.overhead_gib} GiB/GPU): {r['usable'] / GIB:.2f} GiB")
        if r["free_for_kv"] <= 0:
            print("Weights alone do not fit. Use a smaller dtype or more GPUs.")
            return 1
        print(f"Max KV tokens in pool:           {r['max_kv_tokens']:10,.0f}")
        print(f"Max concurrency at full context: {r['max_concurrency']:10.1f}")
        print("FITS" if r["fits"] else "DOES NOT FIT at the requested batch/context")
    return 0


if __name__ == "__main__":
    sys.exit(main())

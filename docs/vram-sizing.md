# VRAM sizing: weights + KV-cache

## Formulas

```
weights_bytes      = params × bytes_per_param
kv_bytes_per_token = 2 × num_layers × num_kv_heads × head_dim × bytes_per_kv_elem
kv_bytes           = kv_bytes_per_token × context_tokens × concurrent_sequences
usable_bytes       = gpu_mem × gpu_memory_utilization − runtime_overhead   (per GPU, × TP GPUs)
max_kv_tokens      = (usable_bytes − weights_bytes) / kv_bytes_per_token
max_concurrency    ≈ max_kv_tokens / context_tokens      (worst case, all sequences at full length)
```

- The `2` is keys + values.
- `num_kv_heads` is `num_key_value_heads` in `config.json`. With grouped-query attention (GQA) it is much smaller than the number of query heads, which is why modern models have small KV-caches.
- `head_dim` is `head_dim` in `config.json`, or `hidden_size / num_attention_heads`.
- With tensor parallelism, weights and KV-cache are split across GPUs, but each GPU pays its own runtime overhead.
- vLLM pre-allocates the whole KV pool at start-up (PagedAttention) and logs `GPU KV cache size: N tokens` and the resulting maximum concurrency. Compare that log line with the calculator.

| dtype | bytes/param (planning) |
|---|---|
| BF16 / FP16 | 2 |
| FP8 / INT8 | 1 |
| INT4 (AWQ/GPTQ, group 128) | ~0.56 (4 bits + scales) |

## Worked examples (`tools/vram_calc.py`)

| Model | Weights | KV/token | Scenario | Result |
|---|---|---|---|---|
| Llama 3.1 8B, BF16 | 14.96 GiB | 128 KiB | 16 × 8k on 1 × L40S 48 GB | needs 31 GiB, fits; pool ≈ 219k tokens ≈ 26 sequences at 8k |
| Llama 3.1 8B, BF16 | 14.96 GiB | 128 KiB | 16 × 8k on 1 × RTX 4090 24 GB | does not fit; pool ≈ 42k tokens ≈ 5 sequences at 8k |
| Llama 3.1 70B, FP8 weights + FP8 KV | 65.75 GiB | 160 KiB | 8 × 32k on 2 × H100 80 GB (TP=2) | needs 106 GiB, fits; ≈ 15 sequences at 32k |

```bash
python tools/vram_calc.py --preset llama-3.1-8b --context 8192 --batch 16 --gpu-mem-gib 48
python tools/vram_calc.py --preset llama-3.1-70b --weight-dtype fp8 --kv-dtype fp8 \
    --context 32768 --batch 8 --gpu-mem-gib 80 --num-gpus 2
```

## Rules of thumb

- Weights set the floor; KV-cache sets the concurrency. Halving KV bytes (FP8 KV-cache) roughly doubles concurrent sequences at the same context.
- Decode is memory-bandwidth bound: at small batch, TPOT ≈ (weights_bytes + KV read per step) / HBM bandwidth. Quantizing weights lowers TPOT; batching raises throughput without raising TPOT much until compute saturates.
- Real requests rarely use the full context, so measured concurrency is usually higher than the worst case above. Check `vllm:kv_cache_usage_perc` (named `gpu_cache_usage_perc` in older versions) and preemption counters during load tests.

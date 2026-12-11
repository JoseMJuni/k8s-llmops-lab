#!/usr/bin/env bash
# Concurrency sweep with `vllm bench serve` against any OpenAI-compatible endpoint.
# Usage: benchmarks/scripts/run_sweep.sh benchmarks/configs/<experiment>.env
set -euo pipefail
CONFIG=${1:?usage: run_sweep.sh <config.env>}
# shellcheck disable=SC1090
source "$CONFIG"

case "$SLO_TIER" in
  interactive) GOODPUT="ttft:500 tpot:50" ;;
  standard)    GOODPUT="ttft:2000 tpot:100" ;;
  batch)       GOODPUT="e2el:120000" ;;
  *) echo "unknown SLO_TIER=$SLO_TIER" >&2; exit 1 ;;
esac

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT="benchmarks/results/${LABEL}/${STAMP}"
mkdir -p "$OUT"
cp "$CONFIG" "$OUT/config.env"

# Environment snapshot for reproducibility
{
  echo "date_utc=$STAMP"
  echo "vllm_version=$(python -c 'import vllm; print(vllm.__version__)' 2>/dev/null || echo unknown)"
  curl -s "$BASE_URL/version" 2>/dev/null && echo
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null || true
} > "$OUT/env.txt"

# Warm-up (discarded)
vllm bench serve --backend openai --base-url "$BASE_URL" --model "$MODEL" --tokenizer "$TOKENIZER" \
  --dataset-name random --random-input-len "$INPUT_LEN" --random-output-len "$OUTPUT_LEN" \
  --ignore-eos --num-prompts 20 --max-concurrency 4 > /dev/null

for C in $CONCURRENCY_LEVELS; do
  echo ">>> concurrency=$C"
  # shellcheck disable=SC2086
  vllm bench serve --backend openai --base-url "$BASE_URL" --model "$MODEL" --tokenizer "$TOKENIZER" \
    --dataset-name random --random-input-len "$INPUT_LEN" --random-output-len "$OUTPUT_LEN" \
    --ignore-eos --num-prompts "$NUM_PROMPTS_PER_LEVEL" --max-concurrency "$C" \
    --percentile-metrics ttft,tpot,itl,e2el --metric-percentiles 50,95,99 \
    --goodput $GOODPUT \
    --save-result --result-dir "$OUT" --result-filename "c${C}.json"
done

python benchmarks/scripts/summarize.py "$OUT" --tier "$SLO_TIER" \
  --gpu-price "$GPU_PRICE_PER_HOUR" --num-gpus "$NUM_GPUS" | tee "$OUT/summary.md"

# k8s-llmops-lab

Reproducible LLM inference platform on Kubernetes: quantization, vLLM/SGLang, KV-cache-aware routing with llm-d and LMCache, GPU autoscaling, and observability, with benchmarks on latency and cost per token.

## The question this repo answers

> For a given model and SLO, what is the cheapest way to serve it, and how much does each technique (quantization, prefix caching, KV-cache-aware routing, disaggregation, autoscaling) actually save?

Every experiment reports the same two things:
- whether it meets a latency SLO (TTFT and TPOT at p95), and
- its **cost per million tokens** at the highest load that still meets that SLO.

## Structure

Each phase folder has a `LEARNING.md` with all its weeks: goals, lessons, practice and self-check.

| Folder | Weeks | Topic |
|---|---|---|
| [`00-generative-ai-basics`](00-generative-ai-basics/) | 0 | What generative AI and LLMs are, types, prompting, RAG and fine-tuning (optional) |
| [`01-inference-fundamentals`](01-inference-fundamentals/) | 1–5 | Metrics, VRAM sizing, quantization, pruning, distillation, vLLM vs SGLang |
| [`02-multi-lora-serving`](02-multi-lora-serving/) | 6–7 | LoRA/QLoRA, MLflow, multi-LoRA serving |
| [`03-kubernetes-gpu-observability`](03-kubernetes-gpu-observability/) | 8–10 | GPU Operator, DCGM, Prometheus/Grafana |
| [`04-kv-cache-aware-routing`](04-kv-cache-aware-routing/) | 11–15 | Gateway API Inference Extension, llm-d, LMCache, P/D disaggregation, autoscaling |
| [`05-ragops-eval-safety`](05-ragops-eval-safety/) | 16–19 | RAG, evaluation, guardrails |
| [`06-agents-pipelines`](06-agents-pipelines/) | 20–21 | Agent traffic, automated pipelines |
| [`07-capstone`](07-capstone/) | 22 | End-to-end platform and final report |
| [`benchmarks/`](benchmarks/) | all | Configs, scripts, raw results, reports |
| [`docs/`](docs/) | all | Metric definitions, VRAM sizing, SLOs and cost model, cross-phase references |
| [`tools/`](tools/) | all | `vram_calc.py` |
| [`web/`](web/) | all | Learning route: lessons, progress and quizzes in the browser, [online](https://josemjuni.github.io/k8s-llmops-lab/) |

## Quick start

```bash
# Size a deployment
python tools/vram_calc.py --preset llama-3.1-8b --context 8192 --batch 16 --gpu-mem-gib 48

# Benchmark a running OpenAI-compatible server
cp benchmarks/configs/example-llama31-8b-standard.env benchmarks/configs/my-run.env
benchmarks/scripts/run_sweep.sh benchmarks/configs/my-run.env
```

## Definitions used everywhere

- [Metrics: TTFT, TPOT, ITL, throughput, goodput](docs/metrics.md)
- [VRAM sizing: weights + KV-cache](docs/vram-sizing.md)
- [SLO tiers and cost per million tokens](docs/slos-and-cost.md)
- [Cross-phase references](docs/resources.md)

## Results

| Date | Experiment | SLO tier | Goodput point | USD / M output tokens | Report |
|---|---|---|---|---|---|
| | | | | | |

## License

[Apache 2.0](LICENSE)

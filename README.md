> **📘 交互式中文源码精讲站 · V1.0（Cobalt Blueprint）**
>
> - **在线阅读**：https://carljings.top/nanovllm/（6 大篇 · 16 章逐行精讲 · 9 台钴蓝铜版 SVG 交互仪器 · 21 文件行号源码浏览器 · 8 道 LLM Infra 手撕题）
> - **双子星姊妹站（训练侧）**：[MiniMind 训练全链路学习手册](https://carljings.top/minimind/)（38 章 · 23 台仪器 · [carljings/minimind-site](https://github.com/carljings/minimind-site)） · [同类开源项目全景地图](https://carljings.top/minimind/#/read/c-07-6)
> - **开源仓库**：https://github.com/carljings/nanovllm-site （MIT，基于 [`GeeeekExplorer/nano-vllm @ bb823b3`](https://github.com/GeeeekExplorer/nano-vllm) 扩展；原项目 21 个 Python 文件保持零改动）
> - **本地构建**：`cd learning-site && npm ci && npm run build`（详见 [learning-site/DESIGN.md](learning-site/DESIGN.md) 与 [learning-site/DEPLOYMENT.md](learning-site/DEPLOYMENT.md)）
>
> 如果这份学习手册对你有帮助，欢迎点亮 **Star ⭐** 并关注 [@carljings](https://github.com/carljings)！

---

<p align="center">
<img width="300" src="assets/logo.png">
</p>

<p align="center">
<a href="https://trendshift.io/repositories/15323" target="_blank"><img src="https://trendshift.io/api/badge/repositories/15323" alt="GeeeekExplorer%2Fnano-vllm | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
</p>

# Nano-vLLM

A lightweight vLLM implementation built from scratch.

## Key Features

* 🚀 **Fast offline inference** - Comparable inference speeds to vLLM
* 📖 **Readable codebase** - Clean implementation in ~ 1,200 lines of Python code
* ⚡ **Optimization Suite** - Prefix caching, Tensor Parallelism, Torch compilation, CUDA graph, etc.

## Installation

```bash
pip install git+https://github.com/GeeeekExplorer/nano-vllm.git
```

## Model Download

To download the model weights manually, use the following command:
```bash
huggingface-cli download --resume-download Qwen/Qwen3-0.6B \
  --local-dir ~/huggingface/Qwen3-0.6B/ \
  --local-dir-use-symlinks False
```

## Quick Start

See `example.py` for usage. The API mirrors vLLM's interface with minor differences in the `LLM.generate` method:
```python
from nanovllm import LLM, SamplingParams
llm = LLM("/YOUR/MODEL/PATH", enforce_eager=True, tensor_parallel_size=1)
sampling_params = SamplingParams(temperature=0.6, max_tokens=256)
prompts = ["Hello, Nano-vLLM."]
outputs = llm.generate(prompts, sampling_params)
outputs[0]["text"]
```

## Benchmark

See `bench.py` for benchmark.

**Test Configuration:**
- Hardware: RTX 4070 Laptop (8GB)
- Model: Qwen3-0.6B
- Total Requests: 256 sequences
- Input Length: Randomly sampled between 100–1024 tokens
- Output Length: Randomly sampled between 100–1024 tokens

**Performance Results:**
| Inference Engine | Output Tokens | Time (s) | Throughput (tokens/s) |
|----------------|-------------|----------|-----------------------|
| vLLM           | 133,966     | 98.37    | 1361.84               |
| Nano-vLLM      | 133,966     | 93.41    | 1434.13               |


## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=GeeeekExplorer/nano-vllm&type=Date)](https://www.star-history.com/#GeeeekExplorer/nano-vllm&Date)
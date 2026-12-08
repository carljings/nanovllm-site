// Nano-vLLM 学习手册内容编译器：
// - 编译 learning-site/chapters/<part>/c-XX-Y.md（6 大篇 16 篇精编章节）
// - 收集仓库全部 21 个真实 Python 源码文件（~1,450 行）并复制到 public/source/ 供站内行号浏览
import { readFile, writeFile, mkdir, cp, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const site = path.join(root, 'learning-site');

const groups = [
  {
    id: 'overview',
    dir: '01-overview',
    number: '01',
    roman: 'I',
    title: '引擎全景与配置契约',
    short: '全景与配置',
    subtitle: '1,450 行代码如何实现比肩官方 vLLM 的吞吐',
    description: '建立 Nano-vLLM 端到端数据流地图，拆解 example.py、bench.py、Config、SamplingParams 与 LLMEngine 入口。',
    icon: 'layers',
  },
  {
    id: 'scheduler',
    dir: '02-scheduler',
    number: '02',
    roman: 'II',
    title: '序列状态机与调度引擎',
    short: '调度与分页',
    subtitle: 'Continuous Batching、xxhash 前缀缓存与显存抢占',
    description: '逐行剖析 Sequence、BlockManager（256-tok 物理页 + 引用计数）与 Scheduler 的 Prefill/Decode 调度闭环。',
    icon: 'server',
  },
  {
    id: 'runner',
    dir: '03-runner',
    number: '03',
    roman: 'III',
    title: '多进程执行器与 CUDA Graph',
    short: '执行器与图',
    subtitle: 'SharedMemory 零拷贝 IPC、显存探测与图回放',
    description: '深入 ModelRunner 的 NCCL 多卡编排、KV Cache 显存探测、slot_mapping 构造与逆序 CUDA Graph 内存池复用。',
    icon: 'gpu',
  },
  {
    id: 'kernels',
    dir: '04-kernels',
    number: '04',
    roman: 'IV',
    title: '张量并行层与 Triton 注意力',
    short: '并行与算子',
    subtitle: 'Megatron 列行切分、@torch.compile 与 Triton Kernel',
    description: '拆解 Column/Row/QKV/MergedColumnParallelLinear、RMSNorm/RoPE/SiluAndMul、Triton store_kvcache 与 flash_attn。',
    icon: 'code',
  },
  {
    id: 'model',
    dir: '05-model',
    number: '05',
    roman: 'V',
    title: 'Qwen3 模型与采样加载',
    short: '模型与采样',
    subtitle: '打包权重映射、Gumbel-Max 采样与 Context 上下文',
    description: '通读 qwen3.py 完整前向与 QK-Norm，理解 Gumbel-Max 无同步温度采样与 safetensors 权重分片加载器。',
    icon: 'spark',
  },
  {
    id: 'production',
    dir: '06-production',
    number: '06',
    roman: 'VI',
    title: '性能剖析、演进与面试手撕',
    short: '基准与面试',
    subtitle: '为什么能快过官方 vLLM？距离生产 V1 差在哪？',
    description: '复盘 RTX 4070 实测吞吐对比、横评 vLLM V1 / SGLang 生产差距，附 8 道 LLM Infra 高频手撕代码题。',
    icon: 'trend',
  },
];

const SOURCE_META = [
  { path: 'example.py', group: '入口与基准', role: '最小离线推理示例（Qwen3-0.6B）' },
  { path: 'bench.py', group: '入口与基准', role: '256 并发吞吐压测脚本（vs 官方 vLLM）' },
  { path: 'nanovllm/__init__.py', group: '入口与基准', role: '包导出入口（LLM, SamplingParams）' },
  { path: 'nanovllm/llm.py', group: '入口与基准', role: 'LLM 门面类（继承 LLMEngine）' },
  { path: 'nanovllm/config.py', group: '入口与基准', role: 'Config 全局配置与 256 块长断言' },
  { path: 'nanovllm/sampling_params.py', group: '入口与基准', role: 'SamplingParams 温度与最大生成长度' },
  { path: 'nanovllm/engine/sequence.py', group: '调度与分页引擎', role: 'Sequence 状态机、分块视图与 Pickle IPC 瘦身' },
  { path: 'nanovllm/engine/block_manager.py', group: '调度与分页引擎', role: 'BlockManager：xxhash 前缀缓存与引用计数页表' },
  { path: 'nanovllm/engine/scheduler.py', group: '调度与分页引擎', role: 'Scheduler：Continuous Batching 与显存抢占' },
  { path: 'nanovllm/engine/llm_engine.py', group: '调度与分页引擎', role: 'LLMEngine：多进程拉起与 step() 主循环' },
  { path: 'nanovllm/engine/model_runner.py', group: '多进程执行器', role: 'ModelRunner：SHM IPC、KV 分配与 CUDA Graph' },
  { path: 'nanovllm/layers/attention.py', group: '并行层与算子', role: 'Triton store_kvcache_kernel + flash_attn 双路径' },
  { path: 'nanovllm/layers/linear.py', group: '并行层与算子', role: 'Column / Row / QKV / MergedColumn 张量并行线性层' },
  { path: 'nanovllm/layers/embed_head.py', group: '并行层与算子', role: 'VocabParallelEmbedding 与 ParallelLMHead' },
  { path: 'nanovllm/layers/layernorm.py', group: '并行层与算子', role: '@torch.compile 融合 RMSNorm + Residual Add' },
  { path: 'nanovllm/layers/rotary_embedding.py', group: '并行层与算子', role: '预计算 RoPE cos/sin 缓存与复数旋转' },
  { path: 'nanovllm/layers/activation.py', group: '并行层与算子', role: '@torch.compile 融合 SiluAndMul（SwiGLU）' },
  { path: 'nanovllm/layers/sampler.py', group: '并行层与算子', role: '@torch.compile Gumbel-Max 无同步温度采样器' },
  { path: 'nanovllm/models/qwen3.py', group: '模型与工具', role: 'Qwen3ForCausalLM 完整实现与打包权重映射' },
  { path: 'nanovllm/utils/context.py', group: '模型与工具', role: '全局 Context 槽位（解耦注意力元数据传参）' },
  { path: 'nanovllm/utils/loader.py', group: '模型与工具', role: 'safetensors 流式加载与 packed_modules_mapping 路由' },
];

function stripQuotes(v) {
  const s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return s;
}

function parseFrontmatter(text, fileLabel) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) throw new Error(`缺少 frontmatter 开头: ${fileLabel}`);
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) throw new Error(`缺少 frontmatter 结尾: ${fileLabel}`);
  const header = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();
  const meta = {};
  let currentKey = null;
  for (const rawLine of header.split('\n')) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\s+-\s+/.test(line)) {
      if (!currentKey) throw new Error(`悬空列表项: ${fileLabel}: ${line}`);
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(stripQuotes(line.replace(/^\s+-\s+/, '')));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_]+):(.*)$/);
    if (!kv) throw new Error(`无法解析 frontmatter 行: ${fileLabel}: ${line}`);
    const key = kv[1];
    const val = kv[2].trim();
    if (val === '') {
      meta[key] = [];
      currentKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      meta[key] = inner ? inner.split(',').map(stripQuotes).filter(Boolean) : [];
      currentKey = null;
    } else {
      meta[key] = stripQuotes(val);
      currentKey = null;
    }
  }
  return { meta, body };
}

function stripMarkdownForSearch(md) {
  return md
    .replace(/^:::lab\s+.*$/gm, ' ')
    .replace(/```mermaid[\s\S]*?```/g, ' ')
    .replace(/```[\w-]*\n([\s\S]*?)```/g, ' $1 ')
    .replace(/<\/?[a-zA-Z][^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' $1 ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, ' $1 ')
    .replace(/`([^`]+)`/g, ' $1 ')
    .replace(/^[#>*\-\s|]+/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const numTuple = s => String(s || '0').split('.').map(n => Number(n) || 0);

const lessons = [];
for (const g of groups) {
  const dir = path.join(site, 'chapters', g.dir);
  let names = [];
  try {
    names = (await readdir(dir)).filter(n => n.endsWith('.md')).sort();
  } catch {
    continue;
  }
  const partLessons = [];
  for (const name of names) {
    const full = path.join(dir, name);
    const raw = await readFile(full, 'utf8');
    const { meta, body } = parseFrontmatter(raw, `${g.dir}/${name}`);
    const labsList = Array.isArray(meta.labs) && meta.labs.length
      ? meta.labs
      : (meta.lab ? [meta.lab] : []);
    const plain = stripMarkdownForSearch(body);
    const chars = plain.replace(/\s+/g, '').length;
    partLessons.push({
      id: meta.id,
      number: String(meta.num || ''),
      group: g.id,
      title: meta.title || name,
      subtitle: meta.subtitle || '',
      summary: meta.summary || '',
      level: meta.level || '核心',
      lab: labsList[0] || '',
      labs: labsList,
      sources: Array.isArray(meta.sources) ? meta.sources : [],
      takeaways: Array.isArray(meta.takeaways) ? meta.takeaways : [],
      minutes: Math.max(4, Math.round(chars / 480)),
      chars,
      markdown: body,
      searchText: plain.slice(0, 6000),
    });
  }
  partLessons.sort((a, b) => {
    const ta = numTuple(a.number), tb = numTuple(b.number);
    for (let i = 0; i < Math.max(ta.length, tb.length); i += 1) {
      const d = (ta[i] || 0) - (tb[i] || 0);
      if (d !== 0) return d;
    }
    return a.id.localeCompare(b.id);
  });
  lessons.push(...partLessons);
}

// Copy all 21 real Python source files into public/source/
const srcOut = path.join(site, 'public', 'source');
await mkdir(srcOut, { recursive: true });
const sources = [];
for (const item of SOURCE_META) {
  const srcPath = path.join(root, item.path);
  const st = await stat(srcPath);
  const txt = await readFile(srcPath, 'utf8');
  const lines = txt.length === 0 ? 0 : (txt.endsWith('\n') ? txt.slice(0, -1) : txt).split(/\r?\n/).length;
  const destPath = path.join(srcOut, item.path);
  await mkdir(path.dirname(destPath), { recursive: true });
  await cp(srcPath, destPath);
  sources.push({
    path: item.path,
    group: item.group,
    role: item.role,
    lines,
    bytes: st.size,
    origin: 'upstream',
    upstreamUrl: `https://github.com/GeeeekExplorer/nano-vllm/blob/main/${item.path}`,
  });
}

const totalCharsK = Math.round(lessons.reduce((s, l) => s + l.chars, 0) / 1000);
const totalSrcLines = sources.reduce((s, x) => s + x.lines, 0);

const payload = {
  version: '1.0.0',
  upstream: {
    repo: 'GeeeekExplorer/nano-vllm',
    commit: 'bb823b3',
    date: '2026-04-26',
    license: 'MIT',
  },
  groups,
  lessons,
  sources,
  legacyRedirects: {},
};

await writeFile(path.join(site, 'src', 'content.json'), JSON.stringify(payload), 'utf8');
console.log(`[Nano-vLLM V1.0] 已编译 ${lessons.length} 篇精编章节（${groups.length} 大篇，总计 ~${totalCharsK}k 字），${sources.length} 个源码文件（共 ${totalSrcLines} 行）。`);

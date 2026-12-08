// Nano-vLLM 交互实验室套件 Part 2（L06–L09）
// 零内联事件（严格 CSP 兼容），零生僻 Unicode 下标字符，共享 src/svg-plate.js。
import {
  nextPlateUid, esc, clamp, reduceMotion,
  plateDefs, plateChrome, plateWrap, createPulseRunner,
} from './svg-plate.js';

const GRAPH_BUCKETS = [1, 2, 4, 8, ...Array.from({ length: 32 }, (_, i) => (i + 1) * 16)];

// ---- L06: CUDA Graph 捕获桶与回放加速仪 ----
export function mountCudaGraphLab(container) {
  const uid = nextPlateUid('nvcg');
  let bs = 5;
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="cuda-graph">
    <div class="inst-toolbar">
      <label class="inst-temp-ctrl">
        <span>实时 Decode batch_size</span>
        <input type="range" min="1" max="140" step="1" value="5" data-cg-bs />
        <strong data-cg-bs-val>bs = 5</strong>
      </label>
      <div class="inst-toolbar-right">
        <div class="inst-seg" role="group" aria-label="快捷 batch">
          ${[1, 5, 13, 33, 64, 129].map(v => `<button type="button" data-cg-preset="${v}" aria-pressed="${v === bs}">${v}</button>`).join('')}
        </div>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-plate-svg role="img" aria-label="CUDA Graph 捕获桶对齐与内存池复用"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note">共 36 个桶：[1, 2, 4, 8, 16, 32, …, 512]</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">桶序列严格取自 <code>model_runner.py:234</code>；CPU/GPU 发射耗时为 Qwen3-0.6B 小 Batch 教学校准示意。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/model_runner.py?line=223">model_runner.py:223 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const slider = container.querySelector('[data-cg-bs]');
  const valEl = container.querySelector('[data-cg-bs-val]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 375;
    const bucket = GRAPH_BUCKETS.find(x => x >= bs) || 512;
    const pad = bucket - bs;
    const wastePct = (pad / bucket) * 100;
    const showBuckets = [1, 2, 4, 8, 16, 32, 48, 64, 80, 96, 112, 128, 144];
    const bw = 78, gap = 7;

    const bucketsSvg = showBuckets.map((b, i) => {
      const x = 44 + i * (bw + gap);
      const isHit = b === bucket;
      const fillH = Math.max(18, (Math.log2(b + 1) / Math.log2(145)) * 104);
      const y = 212 - fillH;
      const realH = isHit ? (bs / b) * fillH : 0;
      return `<g>
        <rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${fillH.toFixed(1)}" rx="2" class="${isHit ? 'lp-die-warm lp-is-active' : 'lp-die-muted'}" />
        ${isHit ? `<rect x="${x}" y="${(212 - realH).toFixed(1)}" width="${bw}" height="${realH.toFixed(1)}" rx="2" fill="var(--accent-ok)" opacity="0.85" />` : ''}
        <text x="${x + bw / 2}" y="229" text-anchor="middle" class="${isHit ? 'inst-micro-accent' : 'inst-micro-muted'}" style="font-size:8.6px;font-weight:${isHit ? 700 : 500}">bs=${b}</text>
        ${isHit ? `<text x="${x + bw / 2}" y="${(y - 8).toFixed(1)}" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:7.6px">★ 命中</text>` : ''}
      </g>`;
    }).join('');

    // Reversed capture arrow showing graph_pool reuse
    const poolArrow = `M 1110 88 L 84 88`;
    // Teaching latency comparison
    const eagerMs = 3.2 + bs * 0.055;
    const graphMs = 0.25 + bucket * 0.055;
    const sp = eagerMs / graphMs;

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L06', 'CUDA GRAPH BUCKETS & REVERSED MEMORY POOL REUSE', { rightTag: `bs=${bs} → 桶 ${bucket} (pad ${pad} 槽 = ${wastePct.toFixed(0)}%)` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">静态图桶对齐 <tspan class="inst-col-sub">(next(x for x in graph_bs if x &gt;= bs) · 展示前 13 桶)</tspan></text>

      <path d="${poolArrow}" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#${uid}-arr-accent)" data-pulse="accent" data-p-speed="0.4" data-p-r="2.3" />
      <rect x="444" y="75" width="310" height="22" rx="2" fill="var(--surface)" stroke="var(--accent-border)" />
      <text x="599" y="89" text-anchor="middle" class="inst-micro-accent" style="font-size:7.9px;font-weight:700">← reversed() 倒序捕获：共享最大图 graph_pool</text>

      ${bucketsSvg}

      <rect x="44" y="252" width="356" height="68" rx="3" class="lp-die-ok" />
      <text x="62" y="274" class="inst-micro-ok-bold" style="font-size:8.8px">有效槽位 [:bs] = [0 .. ${bs - 1}]</text>
      <text x="62" y="294" class="inst-micro-muted" style="font-size:8px">拷贝 input_ids / positions / slot_mapping / block_tables</text>
      <text x="62" y="309" class="inst-micro-ok" style="font-size:7.8px">replay 后只对 outputs[:${bs}] 调 compute_logits()</text>

      <rect x="422" y="252" width="356" height="68" rx="3" class="lp-die-warm" />
      <text x="440" y="274" class="inst-micro-warm-bold" style="font-size:8.8px">Padding 槽位 [${bs} .. ${bucket - 1}]（共 ${pad} 槽）</text>
      <text x="440" y="294" class="inst-micro-muted" style="font-size:8px">slot_mapping.fill_(-1) · context_lens.zero_()</text>
      <text x="440" y="309" class="inst-micro-warm" style="font-size:7.8px">Triton 遇到 slot == -1 直接 return，零 KV 污染</text>

      <rect x="800" y="252" width="356" height="68" rx="3" class="lp-die-accent" />
      <text x="818" y="274" class="inst-micro-accent" style="font-size:8.8px;font-weight:700">单步 Decode 耗时对比（教学示意）</text>
      <text x="818" y="294" class="inst-micro-muted" style="font-size:8.2px">Eager ${eagerMs.toFixed(2)} ms  vs  Graph ${graphMs.toFixed(2)} ms</text>
      <text x="818" y="310" class="inst-micro-ok-bold" style="font-size:8.4px">估计加速：${sp.toFixed(2)}×</text>

      <line x1="34" y1="338" x2="1166" y2="338" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="356" class="inst-micro-muted" style="font-size:8.1px">注意：bs 越小（如 1–16）CPU 发射占比越高，CUDA Graph 收益越惊人；bs &gt; 512 时自动回退 Eager 避免图显存膨胀。</text>`;

    valEl.textContent = `bs = ${bs}`;
    slider.value = String(bs);
    captionEl.innerHTML = `<strong>bs = ${bs} → 复用 <code>graphs[${bucket}]</code>：</strong>填充 <code>${pad}</code> 个 <code>-1</code> 保护槽（冗余 ${wastePct.toFixed(1)}%），省去 ~200+ 次 Python Kernel 发射，估计提速 <strong>${sp.toFixed(2)}×</strong>。`;
    container.querySelectorAll('[data-cg-preset]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.cgPreset) === bs)));
    runner.sync();
  }

  const onClick = e => {
    const p = e.target.closest('[data-cg-preset]');
    if (p) { bs = Number(p.dataset.cgPreset); draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  const onInput = e => { if (e.target === slider) { bs = Number(slider.value); draw(); } };
  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); container.removeEventListener('input', onInput); };
}

// ---- L07: 张量并行线性层与 AllReduce 消除 ----
export function mountTpLinearLab(container) {
  const uid = nextPlateUid('nvtp');
  let tp = 2;
  let blockKind = 'mlp'; // 'mlp' | 'attn'
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="tp-linear">
    <div class="inst-toolbar">
      <div class="inst-tabs" role="tablist" aria-label="子层类型">
        <button type="button" role="tab" data-tp-k="mlp" aria-selected="true">MLP (MergedCol + Row)</button>
        <button type="button" role="tab" data-tp-k="attn" aria-selected="false">Attention (QKVParallel + Row)</button>
      </div>
      <div class="inst-toolbar-right">
        <div class="inst-seg" role="group" aria-label="TP 卡数">
          ${[1, 2, 4].map(n => `<button type="button" data-tp-n="${n}" aria-pressed="${n === tp}">TP=${n}</button>`).join('')}
        </div>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-plate-svg role="img" aria-label="Megatron 列切行切张量并行数据流"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note">以 Qwen3-0.6B 为例：hidden=1024, inter=3072, 16Q:8KV (d_h=128)</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">对应 <code>nanovllm/layers/linear.py</code>：<code>ColumnParallel (tp_dim=0)</code>、<code>RowParallel (tp_dim=1, bias 仅 rank==0)</code>、<code>QKVParallel</code> 与 <code>MergedColumnParallel</code>。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/layers/linear.py?line=1">linear.py:1 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 375;
    const isMlp = blockKind === 'mlp';
    const laneH = tp === 1 ? 150 : tp === 2 ? 96 : 52;
    const gap = tp === 4 ? 8 : 16;
    const topY = 192 - (tp * laneH + (tp - 1) * gap) / 2;

    const colDim = isMlp ? `2×${3072 / tp}` : `${16 / tp}Q + ${8 / tp}K + ${8 / tp}V`;
    const midOp = isMlp ? 'SiluAndMul (本地零通信!)' : 'RoPE + FlashAttn (按头独立!)';
    const rowIn = isMlp ? `${3072 / tp}` : `${(16 / tp) * 128}`;

    const lanes = Array.from({ length: tp }, (_, r) => {
      const y = topY + r * (laneH + gap);
      const cy = y + laneH / 2;
      const small = tp === 4;
      return `<g>
        <path d="M 164 192 C 204 192, 210 ${cy}, 244 ${cy}" fill="none" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#${uid}-arr-accent)" data-pulse="accent" data-p-speed="0.6" data-p-r="2.2" />
        <rect x="248" y="${y}" width="212" height="${laneH}" rx="2.5" class="lp-die-accent" />
        <text x="354" y="${cy + (small ? -4 : -8)}" text-anchor="middle" class="inst-col-title" style="font-size:${small ? 8.6 : 9.8}px">GPU ${r} · ${isMlp ? 'MergedCol' : 'QKVParallel'}</text>
        <text x="354" y="${cy + (small ? 10 : 10)}" text-anchor="middle" class="inst-micro-accent" style="font-size:${small ? 7.4 : 8.2}px">tp_dim=0 · [${colDim}]</text>

        <path d="M 460 ${cy} L 510 ${cy}" fill="none" stroke="var(--accent-ok)" stroke-width="1.4" />
        <rect x="512" y="${y + (small ? 5 : 14)}" width="164" height="${laneH - (small ? 10 : 28)}" rx="2" class="lp-die-muted" />
        <text x="594" y="${cy + 3}" text-anchor="middle" class="inst-micro-muted" style="font-size:${small ? 7 : 7.8}px">${midOp}</text>

        <path d="M 676 ${cy} L 724 ${cy}" fill="none" stroke="var(--accent-ok)" stroke-width="1.4" />
        <rect x="726" y="${y}" width="194" height="${laneH}" rx="2.5" class="lp-die-ok" />
        <text x="823" y="${cy + (small ? -4 : -8)}" text-anchor="middle" class="inst-col-title" style="font-size:${small ? 8.6 : 9.8}px">GPU ${r} · RowParallel</text>
        <text x="823" y="${cy + (small ? 10 : 10)}" text-anchor="middle" class="inst-micro-ok" style="font-size:${small ? 7.2 : 8}px">[${rowIn}→1024] ${r === 0 ? '+bias' : '无bias'}</text>

        <path d="M 920 ${cy} C 958 ${cy}, 960 192, 992 192" fill="none" stroke="var(--accent-warm)" stroke-width="1.6" marker-end="url(#${uid}-arr-warm)" ${tp > 1 ? `data-pulse="warm" data-p-speed="0.6" data-p-r="2.2"` : ''} />
      </g>`;
    }).join('');

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L07', 'MEGATRON-STYLE TENSOR PARALLEL LINEAR LAYERS', { rightTag: `TP=${tp} · 仅 ${tp > 1 ? '1 次' : '0 次'} AllReduce` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">${isMlp ? 'SwiGLU MLP：gate_up_proj (列切) → SiluAndMul → down_proj (行切)' : 'Qwen3 GQA：qkv_proj (按头列切) → FlashAttn → o_proj (行切)'}</text>

      <rect x="44" y="150" width="120" height="84" rx="3" class="lp-die-muted" />
      <text x="104" y="185" text-anchor="middle" class="inst-col-title" style="font-size:10px">输入 X</text>
      <text x="104" y="203" text-anchor="middle" class="inst-micro-muted" style="font-size:8px">[N, 1024] 完整复制</text>

      ${lanes}

      <rect x="996" y="142" width="158" height="100" rx="3" class="${tp > 1 ? 'lp-die-warm lp-is-active' : 'lp-die-ok'}" />
      <text x="1075" y="176" text-anchor="middle" class="inst-col-title" style="font-size:10px">${tp > 1 ? 'AllReduce (SUM)' : '直出 Y'}</text>
      <text x="1075" y="196" text-anchor="middle" class="inst-micro-muted" style="font-size:8px">Y = Σ Y_r [N, 1024]</text>
      <text x="1075" y="216" text-anchor="middle" class="inst-micro-ok" style="font-size:7.6px">权重显存 ÷ ${tp}</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">细节避坑：RowParallelLinear.forward 中 bias 传 <code>self.bias if self.tp_rank == 0 else None</code>，否则 AllReduce 求和会把 bias 乘以 TP 倍！</text>`;

    captionEl.innerHTML = tp === 1
      ? '<strong>TP=1：</strong>退化为普通融合线性层（仍享受 <code>qkv_proj</code> 与 <code>gate_up_proj</code> 打包成单次 GEMM 的带宽红利）。'
      : `<strong>TP=${tp} 恒等式：</strong><code>(X·A₁)·B₁ + … + (X·A_${tp})·B_${tp} = X·(A·B)</code>；因为 <code>${isMlp ? 'SiluAndMul 逐元素' : 'Attention 按头独立'}</code>，中间<strong>无需任何跨卡同步</strong>！`;
    container.querySelectorAll('[data-tp-k]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tpK === blockKind)));
    container.querySelectorAll('[data-tp-n]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.tpN) === tp)));
    runner.sync();
  }

  const onClick = e => {
    const k = e.target.closest('[data-tp-k]');
    if (k) { blockKind = k.dataset.tpK; draw(); return; }
    const n = e.target.closest('[data-tp-n]');
    if (n) { tp = Number(n.dataset.tpN); draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

// ---- L08: Gumbel-Max 无同步温度采样仪 ----
const CANDIDATES = [
  { tok: '分页', logit: 4.2 },
  { tok: '缓存', logit: 3.7 },
  { tok: '并发', logit: 2.9 },
  { tok: '前缀', logit: 2.4 },
  { tok: '加速', logit: 1.5 },
  { tok: '内核', logit: 0.6 },
];

export function mountGumbelSamplerLab(container) {
  const uid = nextPlateUid('nvgs');
  let temp = 0.8;
  let exps = [0.92, 0.41, 1.38, 0.77, 1.85, 0.63]; // Exp(1) draws
  let history = [];
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="gumbel-sampler">
    <div class="inst-toolbar">
      <div class="lp-play-group">
        <button type="button" class="lp-btn is-primary" data-gs-draw>🎲 重新抽取 Exp(1) 并 argmax</button>
        <label class="inst-temp-ctrl">
          <span>温度 T</span>
          <input type="range" min="0.1" max="2.0" step="0.1" value="0.8" data-gs-t />
          <strong data-gs-t-val>0.8</strong>
        </label>
      </div>
      <div class="inst-toolbar-right">
        <span class="inst-meta-pill">@torch.compile · sampler.py:11</span>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 370" data-plate-svg role="img" aria-label="Gumbel-Max probs 除以 Exp(1) 采样竞赛图"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note" data-gs-hist>历史抽样：点击按钮开始</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">精确实现 <code>probs.div_(exponential_(1).clamp_min_(1e-10)).argmax(dim=-1)</code>；候选词 logits 为教学示例。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/layers/sampler.py?line=5">sampler.py:5 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const histEl = container.querySelector('[data-gs-hist]');
  const slider = container.querySelector('[data-gs-t]');
  const tVal = container.querySelector('[data-gs-t-val]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 370;
    const scaled = CANDIDATES.map(c => c.logit / temp);
    const maxS = Math.max(...scaled);
    const ws = scaled.map(s => Math.exp(s - maxS));
    const sumW = ws.reduce((a, b) => a + b, 0);
    const probs = ws.map(w => w / sumW);
    const scores = probs.map((p, i) => p / Math.max(1e-10, exps[i]));
    const maxScore = Math.max(...scores);
    const winIdx = scores.indexOf(maxScore);

    const rows = CANDIDATES.map((c, i) => {
      const y = 96 + i * 38;
      const isWin = i === winIdx;
      const pw = probs[i] * 260;
      const sw = (scores[i] / Math.max(maxScore, 0.01)) * 280;
      return `<g>
        <rect x="38" y="${y - 4}" width="1124" height="32" rx="2" fill="${isWin ? 'var(--accent-ok-soft)' : 'transparent'}" stroke="${isWin ? 'var(--accent-ok-border)' : 'none'}" />
        <text x="54" y="${y + 16}" class="inst-col-title" style="font-size:10px">${c.tok}</text>
        <text x="148" y="${y + 16}" text-anchor="end" class="inst-micro-muted" style="font-size:8.4px">${c.logit.toFixed(1)}</text>
        <text x="234" y="${y + 16}" text-anchor="end" class="inst-micro-accent" style="font-size:8.4px">${scaled[i].toFixed(2)}</text>

        <rect x="260" y="${y + 4}" width="260" height="16" rx="1.5" fill="var(--surface-subtle)" stroke="var(--rule)" />
        <rect x="260" y="${y + 4}" width="${pw.toFixed(1)}" height="16" rx="1.5" fill="var(--accent)" />
        <text x="528" y="${y + 16}" class="inst-micro-accent" style="font-size:8.4px">${(probs[i] * 100).toFixed(1)}%</text>

        <text x="642" y="${y + 16}" text-anchor="middle" class="inst-micro-warm" style="font-size:8.4px">÷ ${exps[i].toFixed(2)}</text>

        <rect x="708" y="${y + 4}" width="280" height="16" rx="1.5" fill="var(--surface-subtle)" stroke="var(--rule)" />
        <rect x="708" y="${y + 4}" width="${sw.toFixed(1)}" height="16" rx="1.5" fill="${isWin ? 'var(--accent-ok)' : 'var(--muted-soft)'}" />
        <text x="998" y="${y + 16}" class="${isWin ? 'inst-micro-ok-bold' : 'inst-micro-muted'}" style="font-size:8.4px">${scores[i].toFixed(3)} ${isWin ? '★ 胜出' : ''}</text>
      </g>`;
    }).join('');

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L08', 'GUMBEL-MAX EXPONENTIAL RACE · PROBS ÷ EXP(1)', { rightTag: `T=${temp.toFixed(1)} · 选中「${CANDIDATES[winIdx].tok}」` })}
      <text x="54" y="76" class="inst-micro-accent" style="font-size:8.2px;font-weight:700">候选词</text>
      <text x="148" y="76" text-anchor="end" class="inst-micro-muted" style="font-size:8.2px">logit z</text>
      <text x="234" y="76" text-anchor="end" class="inst-micro-accent" style="font-size:8.2px">z ÷ T</text>
      <text x="260" y="76" class="inst-micro-accent" style="font-size:8.2px;font-weight:700">softmax 概率 p</text>
      <text x="642" y="76" text-anchor="middle" class="inst-micro-warm" style="font-size:8.2px;font-weight:700">E ~ Exp(1)</text>
      <text x="708" y="76" class="inst-micro-ok-bold" style="font-size:8.2px">竞赛得分 p ÷ E → argmax</text>
      ${rows}
      <path d="M 560 ${108 + winIdx * 38} L 704 ${108 + winIdx * 38}" fill="none" stroke="var(--accent-ok)" stroke-width="1.2" opacity="0.5" data-pulse="ok" data-p-speed="0.8" data-p-r="2.4" />

      <line x1="34" y1="330" x2="1166" y2="330" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="349" class="inst-micro-muted" style="font-size:8.2px">数学定理：若 E_i ~ Exp(1) 独立同分布，则 P(argmax_i (p_i / E_i) = k) = p_k（精确等价多项分布，且无需 torch.multinomial 的前缀和同步！）。</text>`;

    tVal.textContent = temp.toFixed(1);
    captionEl.innerHTML = `<strong>本轮命中「${CANDIDATES[winIdx].tok}」：</strong>其真实概率 <code>${(probs[winIdx] * 100).toFixed(1)}%</code>，抽到随机指数 <code>E=${exps[winIdx].toFixed(2)}</code>，得分 <code>${scores[winIdx].toFixed(3)}</code> 夺冠！`;
    histEl.textContent = history.length ? `近 ${history.length} 次：${history.slice(-8).join(' · ')}` : '提示：temperature 不能为 0（防除零）';
    runner.sync();
  }

  const onClick = e => {
    if (e.target.closest('[data-gs-draw]')) {
      exps = CANDIDATES.map(() => -Math.log(Math.max(1e-6, Math.random())));
      const scaled = CANDIDATES.map(c => c.logit / temp);
      const m = Math.max(...scaled);
      const ws = scaled.map(s => Math.exp(s - m));
      const sw = ws.reduce((a, b) => a + b, 0);
      const sc = ws.map((w, i) => (w / sw) / exps[i]);
      history.push(CANDIDATES[sc.indexOf(Math.max(...sc))].tok);
      draw();
      return;
    }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  const onInput = e => { if (e.target === slider) { temp = Number(slider.value); draw(); } };
  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); container.removeEventListener('input', onInput); };
}

// ---- L09: KV Cache 显存探测与吞吐对照仪 ----
const NV_MODELS = [
  { id: 'q06', name: 'Qwen3-0.6B', layers: 28, kvHeads: 8, headDim: 128, weightGiB: 1.15, actPeakGiB: 0.45 },
  { id: 'q4',  name: 'Qwen3-4B',   layers: 36, kvHeads: 8, headDim: 128, weightGiB: 7.50, actPeakGiB: 1.10 },
  { id: 'q8',  name: 'Qwen3-8B',   layers: 36, kvHeads: 8, headDim: 128, weightGiB: 15.2, actPeakGiB: 1.60 },
];

export function mountKvBudgetLab(container) {
  const uid = nextPlateUid('nvkv');
  let mId = 'q06';
  let gpuGiB = 8;
  let util = 0.90;
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="kv-budget">
    <div class="inst-toolbar">
      <div class="inst-seg" role="group" aria-label="模型">
        ${NV_MODELS.map(m => `<button type="button" data-kv-m="${m.id}" aria-pressed="${m.id === mId}">${m.name}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <div class="inst-seg" role="group" aria-label="GPU 显存">
          ${[8, 16, 24, 48, 80].map(g => `<button type="button" data-kv-g="${g}" aria-pressed="${g === gpuGiB}">${g}G</button>`).join('')}
        </div>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-plate-svg role="img" aria-label="allocate_kv_cache 显存探测与 RTX 4070 吞吐实测"></svg>`)}
    <div class="inst-console lp-console-row">
      <label class="inst-temp-ctrl">
        <span>gpu_memory_utilization</span>
        <input type="range" min="0.50" max="0.95" step="0.05" value="0.90" data-kv-u />
        <strong data-kv-u-val>0.90</strong>
      </label>
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">公式严格对应 <code>model_runner.py:112-113</code>（BF16 2B, <code>block_size=256</code>）；右侧吞吐为上游 README 实测（RTX 4070 8G, Qwen3-0.6B, 256 seqs）。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/model_runner.py?line=103">model_runner.py:103 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const slider = container.querySelector('[data-kv-u]');
  const uVal = container.querySelector('[data-kv-u-val]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 375;
    const m = NV_MODELS.find(x => x.id === mId) || NV_MODELS[0];
    // block_bytes = 2 * L * 256 * num_kv_heads * head_dim * 2 (BF16)
    const blockBytes = 2 * m.layers * 256 * m.kvHeads * m.headDim * 2;
    const blockMiB = blockBytes / (1024 ** 2);
    const cudaCtxGiB = 0.55;
    const budgetGiB = gpuGiB * util;
    const usedGiB = m.weightGiB + cudaCtxGiB;
    const availGiB = budgetGiB - usedGiB - m.actPeakGiB;
    const numBlocks = Math.max(0, Math.floor((availGiB * (1024 ** 3)) / blockBytes));
    const totalTokens = numBlocks * 256;
    const oom = numBlocks === 0;

    // Stacked horizontal bar across x: 46..636 (width 590)
    const bw = 590;
    const wFrac = clamp(m.weightGiB / gpuGiB, 0, 1);
    const cFrac = clamp(cudaCtxGiB / gpuGiB, 0, Math.max(0, 1 - wFrac));
    const aFrac = clamp(m.actPeakGiB / gpuGiB, 0, Math.max(0, 1 - wFrac - cFrac));
    const kvGiB = (numBlocks * blockBytes) / (1024 ** 3);
    const kFrac = clamp(kvGiB / gpuGiB, 0, Math.max(0, 1 - wFrac - cFrac - aFrac));
    const utilX = 46 + util * bw;

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L09', 'ALLOCATE_KV_CACHE() PROBE & BENCH.PY THROUGHPUT', { dividers: [678], divTop: 64, divBot: 326, rightTag: `${m.name} @ ${gpuGiB}G · ${oom ? 'OOM!' : `${numBlocks} blocks`}` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">显存探测水位 <tspan class="inst-col-sub">(total×util − used − peak + current)</tspan></text>
      <text x="698" y="54" class="inst-col-no">02</text><text x="718" y="54" class="inst-col-title">上游实测吞吐 <tspan class="inst-col-sub">(RTX 4070 · 133,966 out tok)</tspan></text>

      <rect x="46" y="114" width="${bw}" height="46" rx="2.5" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <rect x="46" y="114" width="${(wFrac * bw).toFixed(1)}" height="46" fill="var(--accent)" />
      <rect x="${(46 + wFrac * bw).toFixed(1)}" y="114" width="${(cFrac * bw).toFixed(1)}" height="46" fill="var(--muted-soft)" />
      <rect x="${(46 + (wFrac + cFrac) * bw).toFixed(1)}" y="114" width="${(aFrac * bw).toFixed(1)}" height="46" fill="var(--accent-warm)" />
      <rect x="${(46 + (wFrac + cFrac + aFrac) * bw).toFixed(1)}" y="114" width="${(kFrac * bw).toFixed(1)}" height="46" fill="var(--accent-ok)" />
      <line x1="${utilX.toFixed(1)}" y1="98" x2="${utilX.toFixed(1)}" y2="174" stroke="var(--accent-warm)" stroke-width="1.8" stroke-dasharray="4 2" />
      <text x="${Math.min(620, utilX).toFixed(1)}" y="92" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:8px">util=${util.toFixed(2)} (${budgetGiB.toFixed(1)}G)</text>

      <rect x="46" y="190" width="10" height="10" rx="1.5" fill="var(--accent)" /><text x="62" y="199" class="inst-micro-muted" style="font-size:8px">权重 ${m.weightGiB}G</text>
      <rect x="166" y="190" width="10" height="10" rx="1.5" fill="var(--muted-soft)" /><text x="182" y="199" class="inst-micro-muted" style="font-size:8px">CUDA ${cudaCtxGiB}G</text>
      <rect x="286" y="190" width="10" height="10" rx="1.5" fill="var(--accent-warm)" /><text x="302" y="199" class="inst-micro-muted" style="font-size:8px">峰值激活差 ${m.actPeakGiB}G</text>
      <rect x="438" y="190" width="10" height="10" rx="1.5" fill="var(--accent-ok)" /><text x="454" y="199" class="inst-micro-ok-bold" style="font-size:8px">KV 池 ${kvGiB.toFixed(2)}G</text>

      <rect x="46" y="224" width="186" height="82" rx="3" class="lp-die-accent" />
      <text x="62" y="248" class="inst-micro-muted" style="font-size:8px">单块字节 (256 tok)</text>
      <text x="62" y="276" class="inst-col-title" style="font-size:19px;fill:var(--accent)">${blockMiB.toFixed(1)} MiB</text>
      <text x="62" y="295" class="inst-micro-muted" style="font-size:7.4px">2×${m.layers}L×256×${m.kvHeads}×${m.headDim}×2B</text>

      <rect x="248" y="224" width="186" height="82" rx="3" class="${oom ? 'lp-die-warm' : 'lp-die-ok'}" />
      <text x="264" y="248" class="inst-micro-muted" style="font-size:8px">num_kvcache_blocks</text>
      <text x="264" y="276" class="inst-col-title" style="font-size:19px;fill:var(--${oom ? 'accent-warm' : 'accent-ok'})">${oom ? 'OOM' : numBlocks}</text>
      <text x="264" y="295" class="inst-micro-muted" style="font-size:7.4px">${oom ? 'assert num_blocks > 0 失败' : `可容纳 ${totalTokens.toLocaleString()} tokens`}</text>

      <rect x="450" y="224" width="186" height="82" rx="3" class="lp-die-muted" />
      <text x="466" y="248" class="inst-micro-muted" style="font-size:8px">等效 2K 并发数</text>
      <text x="466" y="276" class="inst-col-title" style="font-size:19px">${Math.floor(totalTokens / 2048)} 条</text>
      <text x="466" y="295" class="inst-micro-muted" style="font-size:7.4px">每条 2,048 tok (8 块)</text>

      <!-- Right: Official README Benchmark -->
      <text x="718" y="114" class="inst-micro-ok-bold" style="font-size:9.2px">Nano-vLLM (1,450 行 · MIT)</text>
      <rect x="718" y="124" width="420" height="32" rx="2" fill="var(--accent-ok)" />
      <text x="734" y="144" class="lp-badge-ink" style="font-size:9.5px">1,434.13 tok/s  ·  93.41 s  (+5.3%)</text>

      <text x="718" y="186" class="inst-micro-accent" style="font-size:9.2px;font-weight:700">官方 vLLM (同等 bench.py 参数)</text>
      <rect x="718" y="196" width="${((1361.84 / 1434.13) * 420).toFixed(1)}" height="32" rx="2" fill="var(--accent)" opacity="0.82" />
      <text x="734" y="216" class="lp-badge-ink" style="font-size:9.5px">1,361.84 tok/s  ·  98.37 s  (基线)</text>

      <path d="M 718 140 L 1138 140" fill="none" stroke="var(--accent-ok)" stroke-width="0.5" opacity="0.15" data-pulse="ok" data-p-speed="0.7" data-p-r="2.4" />

      <rect x="718" y="250" width="420" height="58" rx="3" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <text x="734" y="272" class="inst-micro-accent" style="font-size:8.4px;font-weight:700">为什么 1,450 行离线压测能微超官方 vLLM？</text>
      <text x="734" y="291" class="inst-micro-muted" style="font-size:7.9px">无 HTTP/路由/复杂采样框架税 + 极薄 Python 调度 + 同款 FlashAttn/CUDA Graph。</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">高频面试题：公式里为什么要「+ current」？因为 used = total − free 已包含 PyTorch 当前分配的 current，不加回就会和 peak 里的 current 重复扣减！</text>`;

    uVal.textContent = util.toFixed(2);
    captionEl.innerHTML = oom
      ? `<strong>⚠ 触发断言失败：</strong><code>${m.name}</code> 在 <code>${gpuGiB}G</code>（util=${util.toFixed(2)}）下无剩余显存分配 KV Cache，请换更大显存 GPU 或提高 TP！`
      : `<strong>${m.name} @ ${gpuGiB}G：</strong>单块 <code>${blockMiB.toFixed(1)} MiB</code>，预分配 <strong>${numBlocks}</strong> 块（总容量 <strong>${totalTokens.toLocaleString()}</strong> tokens）。`;
    container.querySelectorAll('[data-kv-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kvM === mId)));
    container.querySelectorAll('[data-kv-g]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.kvG) === gpuGiB)));
    runner.sync();
  }

  const onClick = e => {
    const m = e.target.closest('[data-kv-m]');
    if (m) { mId = m.dataset.kvM; draw(); return; }
    const g = e.target.closest('[data-kv-g]');
    if (g) { gpuGiB = Number(g.dataset.kvG); draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  const onInput = e => { if (e.target === slider) { util = Number(slider.value); draw(); } };
  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); container.removeEventListener('input', onInput); };
}

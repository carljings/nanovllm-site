// Nano-vLLM 首页 4 态钴蓝铜版全景 SVG 交互仪器（FIG. 01A–D）
// 零内联事件（严格 CSP 兼容），共享 src/svg-plate.js 脉冲引擎与准星母题。
import {
  nextPlateUid, plateDefs, plateChrome, plateWrap, createPulseRunner, reduceMotion,
} from './svg-plate.js';

const MODES = [
  { id: 'loop',   label: '01 主循环 step()' },
  { id: 'prefix', label: '02 Prefix Cache' },
  { id: 'ipc',    label: '03 SHM + TP 多卡' },
  { id: 'graph',  label: '04 CUDA Graph' },
];

export function heroSceneMarkup() {
  return `<div class="inst-shell lp-shell" data-nv-hero>
    <div class="inst-toolbar">
      <div class="inst-tabs" role="tablist" aria-label="推理引擎全景模式">
        ${MODES.map((m, i) => `<button type="button" role="tab" data-nv-mode="${m.id}" aria-selected="${i === 0}">${m.label}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <span class="inst-meta-pill">21 文件 · 1,450 行 · MIT</span>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="false">Ⅱ 脉冲</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-hero-svg role="img" aria-label="Nano-vLLM 推理引擎四态铜版全景图"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-hero-caption aria-live="polite"></p>
      <span class="inst-micro-note">实测基准：RTX 4070 · Qwen3-0.6B · <strong>1,434.13 tok/s</strong> vs vLLM 1,361.84</span>
    </div>
  </div>`;
}

export function mountHeroScene(container) {
  if (!container) return () => {};
  const uid = nextPlateUid('nvh');
  const svg = container.querySelector('[data-hero-svg]');
  const captionEl = container.querySelector('[data-hero-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  let mode = 'loop';
  let paused = reduceMotion();
  pulseBtn.setAttribute('aria-pressed', String(paused));
  pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲';

  const runner = createPulseRunner(() => svg, () => paused);

  function renderLoop() {
    const W = 1200, H = 375;
    const nodes = [
      { x: 42,  w: 132, no: '01', name: 'Sequence',      sub: 'token_ids · status', file: 'sequence.py:14',      cls: 'lp-die-muted',  tone: 'accent' },
      { x: 204, w: 146, no: '02', name: 'Scheduler',     sub: 'waiting / running',  file: 'scheduler.py:10',     cls: 'lp-die-accent', tone: 'accent' },
      { x: 380, w: 152, no: '03', name: 'BlockManager',  sub: '256-tok · xxhash',   file: 'block_manager.py:25', cls: 'lp-die-ok',     tone: 'ok' },
      { x: 562, w: 152, no: '04', name: 'ModelRunner',   sub: 'SHM · slot_mapping', file: 'model_runner.py:15',  cls: 'lp-die-accent', tone: 'accent' },
      { x: 744, w: 156, no: '05', name: 'Qwen3 + Attn',  sub: 'Triton · FlashAttn', file: 'attention.py:43',     cls: 'lp-die-warm',   tone: 'warm' },
      { x: 930, w: 128, no: '06', name: 'Sampler',       sub: 'Gumbel-Max ÷Exp(1)', file: 'sampler.py:5',        cls: 'lp-die-ok',     tone: 'ok' },
      { x: 1084,w: 78,  no: 'OUT',name: 'token_id',      sub: 'append()',           file: 'llm_engine.py',       cls: 'lp-die-ok lp-is-active-ok', tone: 'ok' },
    ];
    const cy = 192;
    const boxes = nodes.map(n => `<g>
      <rect x="${n.x}" y="${cy - 48}" width="${n.w}" height="96" rx="3" class="${n.cls}" />
      <text x="${n.x + 12}" y="${cy - 28}" class="inst-micro-accent" style="font-size:8.2px;font-weight:700">${n.no}</text>
      <text x="${n.x + n.w / 2}" y="${cy + 2}" text-anchor="middle" class="inst-col-title" style="font-size:11px">${n.name}</text>
      <text x="${n.x + n.w / 2}" y="${cy + 19}" text-anchor="middle" class="inst-micro-muted" style="font-size:7.9px">${n.sub}</text>
      <text x="${n.x + n.w / 2}" y="${cy + 36}" text-anchor="middle" class="inst-micro-muted" style="font-size:7.2px;opacity:0.8">${n.file}</text>
    </g>`).join('');

    const wires = nodes.slice(0, -1).map((n, i) => {
      const nxt = nodes[i + 1];
      return `<path d="M ${n.x + n.w} ${cy} L ${nxt.x} ${cy}" fill="none" stroke="var(--${n.tone === 'accent' ? 'accent' : (n.tone === 'ok' ? 'accent-ok' : 'accent-warm')})" stroke-width="1.8" marker-end="url(#${uid}-arr-${n.tone})" data-pulse="${n.tone}" data-p-speed="0.72" data-p-r="2.4" data-p-phase="${(i * 0.14).toFixed(2)}" />`;
    }).join('');

    const retD = `M 1123 ${cy - 48} C 1123 84, 108 84, 108 ${cy - 48}`;
    const ctxD = `M 638 ${cy + 48} C 638 290, 822 290, 822 ${cy + 48}`;

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. 01A', 'NANO-VLLM END-TO-END STEP() ENGINE CIRCUIT', { rightTag: 'GeeeekExplorer/nano-vllm @ bb823b3' })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">单步自回归推理闭环 <tspan class="inst-col-sub">(LLMEngine.generate → step → postprocess)</tspan></text>
      <path d="${retD}" fill="none" stroke="url(#${uid}-return)" stroke-width="1.9" stroke-dasharray="5 3" marker-end="url(#${uid}-arr-accent)" data-pulse="ok" data-p-speed="0.24" data-p-count="2" data-p-r="2.8" />
      <rect x="498" y="69" width="236" height="22" rx="2" fill="var(--surface)" stroke="var(--accent-ok-border)" />
      <text x="616" y="83" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:8.2px">postprocess()：追加 token · 检查 EOS / max_tokens</text>
      ${boxes}${wires}
      <path d="${ctxD}" fill="none" stroke="var(--accent-warm)" stroke-width="1.4" stroke-dasharray="3 2" marker-end="url(#${uid}-arr-warm)" data-pulse="warm" data-p-speed="0.48" data-p-r="2.2" />
      <rect x="616" y="274" width="228" height="22" rx="2" fill="var(--surface)" stroke="var(--accent-warm-border)" />
      <text x="730" y="288" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:7.9px">set_context() 全局槽位免 28 层传参</text>
      <rect x="42" y="274" width="490" height="44" rx="2.5" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <text x="58" y="293" class="inst-micro-accent" style="font-size:8.4px;font-weight:700">核心设计哲学：零重型抽象，全靠 6 个紧凑类协作</text>
      <text x="58" y="309" class="inst-micro-muted" style="font-size:8px">Prefill 优先清空 waiting 队列 · Decode 显存不足时 LIFO 抢占回队 · 仅用 1,450 行实现全套优化</text>
      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">提示：点击下方 6 大篇任意章节即可对照逐行源码，或在 9 台铜版交互仪器中亲手推演每个模块。</text>`;
    captionEl.innerHTML = '<strong>端到端主循环：</strong>每调用一次 <code>LLMEngine.step()</code>，<code>Scheduler</code> 挑出一批 Prefill 或 Decode 序列，<code>ModelRunner</code> 写好 <code>Context</code> 并在 GPU 上前向 + Gumbel 采样，返回新词后再由 <code>postprocess()</code> 写回 <code>Sequence</code>。';
  }

  function renderPrefix() {
    const W = 1200, H = 375;
    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. 01B', 'CHAINED XXHASH64 PREFIX CACHING · BLOCK_SIZE = 256', { dividers: [458], divTop: 64, divBot: 326, rightTag: 'block_manager.py · O(1) 哈希查表' })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">三条并发请求（共享 512-tok 系统提示）</text>
      <text x="478" y="54" class="inst-col-no">02</text><text x="498" y="54" class="inst-col-title">物理 KV 显存池 <tspan class="inst-col-sub">(hash_to_block_id + ref_count)</tspan></text>

      ${[
        { y: 102, id: 'Seq #0', b0: 'h(SYS-A)', b1: 'h(A→SYS-B)', b2: '用户问法 1', tone: 'accent' },
        { y: 178, id: 'Seq #1', b0: 'h(SYS-A)', b1: 'h(A→SYS-B)', b2: '用户问法 2', tone: 'ok' },
        { y: 254, id: 'Seq #2', b0: 'h(SYS-A)', b1: 'h(A→SYS-B)', b2: '用户问法 3', tone: 'warm' },
      ].map((s, idx) => `<text x="42" y="${s.y + 24}" class="inst-col-title" style="font-size:9.8px">${s.id}</text>
        <rect x="98" y="${s.y}" width="102" height="38" rx="2" class="lp-die-ok" />
        <text x="149" y="${s.y + 22}" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:8.2px">${s.b0}</text>
        <rect x="208" y="${s.y}" width="110" height="38" rx="2" class="lp-die-ok" />
        <text x="263" y="${s.y + 22}" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:8.2px">${s.b1}</text>
        <rect x="326" y="${s.y}" width="104" height="38" rx="2" class="lp-die-${s.tone}" />
        <text x="378" y="${s.y + 22}" text-anchor="middle" class="inst-micro-muted" style="font-size:8.2px">${s.b2}</text>
        <path d="M 430 ${s.y + 19} C 474 ${s.y + 19}, 484 ${121}, 522 121" fill="none" stroke="var(--accent-ok)" stroke-width="1.3" opacity="0.7" data-pulse="ok" data-p-speed="0.45" data-p-r="2.1" data-p-phase="${(idx * 0.25).toFixed(2)}" />
        <path d="M 430 ${s.y + 19} C 490 ${s.y + 19}, 500 ${192 + idx * 46}, 824 ${192 + idx * 46}" fill="none" stroke="var(--${s.tone === 'accent' ? 'accent' : (s.tone === 'ok' ? 'accent-ok' : 'accent-warm')})" stroke-width="1.5" marker-end="url(#${uid}-arr-${s.tone})" data-pulse="${s.tone}" data-p-speed="0.56" data-p-r="2.2" />`
      ).join('')}

      <rect x="524" y="92" width="232" height="58" rx="3" class="lp-die-ok lp-is-active-ok" />
      <text x="542" y="114" class="inst-micro-ok-bold" style="font-size:9.6px">物理块 P#00 · SYS-A (256 tok)</text>
      <text x="542" y="133" class="inst-micro-muted" style="font-size:8.1px">ref_count = 3 · 命中零重算！</text>

      <rect x="524" y="166" width="232" height="58" rx="3" class="lp-die-ok lp-is-active-ok" />
      <text x="542" y="188" class="inst-micro-ok-bold" style="font-size:9.6px">物理块 P#01 · SYS-B (256 tok)</text>
      <text x="542" y="207" class="inst-micro-muted" style="font-size:8.1px">ref_count = 3 · prefix = hash(P#00)</text>

      <rect x="524" y="242" width="232" height="54" rx="3" fill="url(#${uid}-hatch)" stroke="var(--rule-strong)" />
      <text x="542" y="264" class="inst-micro-muted" style="font-size:9px;font-weight:700">物理块 P#04 · 已释放 LRU 复活区</text>
      <text x="542" y="281" class="inst-micro-muted" style="font-size:7.8px">ref_count = 0 但保留 hash 与 token_ids</text>

      ${[
        { y: 174, id: 'P#02', sub: 'Seq #0 独占尾块 (hash=-1 未满)', cls: 'lp-die-accent' },
        { y: 220, id: 'P#03', sub: 'Seq #1 独占尾块 (hash=-1 未满)', cls: 'lp-die-ok' },
        { y: 266, id: 'P#05', sub: 'Seq #2 独占尾块 (hash=-1 未满)', cls: 'lp-die-warm' },
      ].map(b => `<rect x="828" y="${b.y}" width="318" height="36" rx="2.5" class="${b.cls}" />
        <text x="844" y="${b.y + 22}" class="inst-col-title" style="font-size:8.8px">${b.id} · ${b.sub}</text>`).join('')}

      <rect x="828" y="92" width="318" height="62" rx="3" fill="var(--surface-subtle)" stroke="var(--accent-ok-border)" />
      <text x="846" y="116" class="inst-micro-ok-bold" style="font-size:9.2px">显存节省：9 逻辑块 → 仅 5 物理块（−44.4%）</text>
      <text x="846" y="136" class="inst-micro-muted" style="font-size:8px">额外校验 b.token_ids == token_ids 杜绝 64-bit 哈希碰撞</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">细节：compute_hash() 把上一块 8 字节小端 prefix 喂入 xxhash64，确保相同文本出现在不同位置不会误命中。</text>`;
    captionEl.innerHTML = '<strong>Prefix Caching：</strong><code>BlockManager</code> 以 <code>256</code> token 为一页计算链式 <code>xxhash64</code>；<code>deallocate()</code> 释放后仍保留哈希和内容，新请求到来时可直接从 <code>free_block_ids</code> <strong>原地复活</strong>！';
  }

  function renderIpc() {
    const W = 1200, H = 375;
    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. 01C', 'MULTI-GPU TENSOR PARALLEL · SHAREDMEMORY IPC & NCCL', { dividers: [586], divTop: 64, divBot: 326, rightTag: 'model_runner.py:41-89' })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">1 MiB SharedMemory("nanovllm") + Event 唤醒</text>
      <text x="606" y="54" class="inst-col-no">02</text><text x="626" y="54" class="inst-col-title">4 卡张量并行执行 + NCCL AllReduce</text>

      <rect x="44" y="96" width="166" height="84" rx="3" class="lp-die-accent lp-is-active" />
      <text x="127" y="124" text-anchor="middle" class="inst-col-title" style="font-size:11px">Rank 0 (主进程)</text>
      <text x="127" y="143" text-anchor="middle" class="inst-micro-muted" style="font-size:8px">Scheduler + write_shm()</text>
      <text x="127" y="160" text-anchor="middle" class="inst-micro-accent" style="font-size:7.8px">pickle([method, *args])</text>

      <rect x="266" y="96" width="286" height="84" rx="3" fill="var(--surface)" stroke="var(--accent-warm)" stroke-width="1.4" />
      <text x="409" y="117" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:9px">POSIX SharedMemory (size = 2^20 = 1 MiB)</text>
      <rect x="284" y="132" width="66" height="32" rx="2" class="lp-die-warm" />
      <text x="317" y="152" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:8px">buf[0:4] n</text>
      <rect x="356" y="132" width="178" height="32" rx="2" class="lp-die-accent" />
      <text x="445" y="152" text-anchor="middle" class="inst-micro-accent" style="font-size:8px">buf[4:n+4] pickle 字节流</text>

      <path d="M 210 138 L 266 138" fill="none" stroke="var(--accent)" stroke-width="1.8" marker-end="url(#${uid}-arr-accent)" data-pulse="accent" data-p-speed="0.7" data-p-r="2.4" />

      <rect x="44" y="218" width="508" height="82" rx="3" class="lp-die-ok" />
      <text x="64" y="242" class="inst-micro-ok-bold" style="font-size:9.2px">Sequence.__getstate__ IPC 极致瘦身（sequence.py）</text>
      <text x="64" y="262" class="inst-micro-muted" style="font-size:8.2px">• Prefill 步：完整传输 prompt token_ids（仅一次）</text>
      <text x="64" y="280" class="inst-micro-muted" style="font-size:8.2px">• Decode 步：not self.is_prefill 时只传 last_token（1 个 int），免重复序列化 4K 历史！</text>

      ${[0, 1, 2, 3].map(r => {
        const x = 620 + r * 134;
        return `<rect x="${x}" y="102" width="116" height="118" rx="3" class="${r === 0 ? 'lp-die-accent' : 'lp-die-muted'}" />
          <text x="${x + 58}" y="126" text-anchor="middle" class="inst-col-title" style="font-size:10px">GPU ${r}</text>
          <text x="${x + 58}" y="144" text-anchor="middle" class="inst-micro-muted" style="font-size:7.8px">Rank ${r} ${r === 0 ? '· Master' : '· Worker'}</text>
          <rect x="${x + 14}" y="158" width="88" height="20" rx="1.5" class="lp-die-accent" />
          <text x="${x + 58}" y="171" text-anchor="middle" class="inst-micro-accent" style="font-size:7.4px">ColParallel 1/4</text>
          <rect x="${x + 14}" y="185" width="88" height="20" rx="1.5" class="lp-die-ok" />
          <text x="${x + 58}" y="198" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:7.4px">RowParallel 1/4</text>
          ${r > 0 ? `<path d="M 552 152 C 580 152, ${x + 58} 76, ${x + 58} 102" fill="none" stroke="var(--accent-warm)" stroke-width="1.1" stroke-dasharray="3 2" data-pulse="warm" data-p-speed="0.52" data-p-r="2" />` : ''}
          <line x1="${x + 58}" y1="220" x2="${x + 58}" y2="262" stroke="var(--accent-ok)" stroke-width="1.4" />`;
      }).join('')}
      <path d="M 678 262 L 1080 262" fill="none" stroke="var(--accent-ok)" stroke-width="2.4" data-pulse="ok" data-p-speed="0.55" data-p-count="2" data-p-r="2.8" />
      <text x="879" y="284" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:8.6px">NCCL AllReduce (tcp://localhost:2333) · 每层仅 2 次</text>
      <text x="879" y="302" text-anchor="middle" class="inst-micro-muted" style="font-size:8px">退出时 close() → dist.barrier() → Rank 0 unlink() 零泄漏</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">仅 Rank 0 运行 Sampler 并返回 token_ids，Worker 进程常驻 loop() 等待 Event.wait()。</text>`;
    captionEl.innerHTML = '<strong>零拷贝多进程编排：</strong><code>world_size &gt; 1</code> 时用 1 MiB 共享内存 + <code>mp.Event</code> 替代慢速 ZMQ/Queue，搭配 <code>Sequence.__getstate__</code> 极速广播指令。';
  }

  function renderGraph() {
    const W = 1200, H = 375;
    const eagerKernels = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. 01D', 'CUDA GRAPH CAPTURE & REPLAY · ZERO LAUNCH OVERHEAD', { rightTag: 'model_runner.py:196-257' })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">PyTorch Eager（逐 Kernel 发射） vs CUDA Graph 整图回放</text>

      <text x="42" y="114" class="inst-micro-warm-bold" style="font-size:9.2px">Eager 模式</text>
      <text x="42" y="128" class="inst-micro-muted" style="font-size:7.6px">CPU 间隙 &gt; GPU</text>
      ${eagerKernels.map(k => {
        const x = 148 + k * 99;
        return `<rect x="${x}" y="94" width="44" height="22" rx="1.5" fill="url(#${uid}-hatch)" stroke="var(--rule)" />
          <text x="${x + 22}" y="108" text-anchor="middle" class="inst-micro-muted" style="font-size:6.8px">Python</text>
          <rect x="${x + 46}" y="118" width="48" height="22" rx="1.5" class="lp-die-warm" />
          <text x="${x + 70}" y="132" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:7px">K${k + 1}</text>`;
      }).join('')}

      <text x="42" y="200" class="inst-micro-ok-bold" style="font-size:9.2px">CUDA Graph</text>
      <text x="42" y="214" class="inst-micro-muted" style="font-size:7.6px">单次 replay()</text>
      <rect x="148" y="176" width="84" height="24" rx="2" class="lp-die-accent" />
      <text x="190" y="191" text-anchor="middle" class="inst-micro-accent" style="font-size:7.6px;font-weight:700">graph.replay()</text>
      ${eagerKernels.map(k => `<rect x="${242 + k * 49}" y="194" width="46" height="26" rx="1.5" class="lp-die-ok" />
        <text x="${265 + k * 49}" y="210" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:7.4px">K${k + 1}</text>`).join('')}
      <rect x="742" y="194" width="388" height="26" rx="2" fill="var(--accent-ok-soft)" stroke="var(--accent-ok)" stroke-dasharray="3 2" />
      <text x="936" y="210" text-anchor="middle" class="inst-micro-ok-bold" style="font-size:8.6px">← 省下 ~48% 小 Batch Decode 等待时间（教学示意） →</text>
      <path d="M 242 207 L 732 207" fill="none" stroke="var(--accent-ok)" stroke-width="0.6" opacity="0.2" data-pulse="ok" data-p-speed="0.85" data-p-r="2.6" />

      <rect x="44" y="252" width="540" height="62" rx="3" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <text x="62" y="274" class="inst-micro-accent" style="font-size:8.8px;font-weight:700">逆序捕获共享同一 graph_pool（model_runner.py:238）</text>
      <text x="62" y="294" class="inst-micro-muted" style="font-size:8px">graph_bs = [1, 2, 4, 8, 16, 32, …, 512] 倒序先捕 512 分配内存池，其余 35 个小图零额外显存复用！</text>

      <rect x="610" y="252" width="546" height="62" rx="3" fill="var(--surface-subtle)" stroke="var(--accent-warm-border)" />
      <text x="628" y="274" class="inst-micro-warm-bold" style="font-size:8.8px">Padding 安全护栏：slot_mapping.fill_(-1)</text>
      <text x="628" y="294" class="inst-micro-muted" style="font-size:8px">例如实到 bs=5 → 进 bs=8 图；后 3 槽填 -1，Triton store_kvcache_kernel 遇到 -1 直接 return 不脏写！</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">Prefill（变长大算力）与 bs &gt; 512 走 Eager 路径；compute_logits() 在 graph.replay() 之后只对前 bs 行计算。</text>`;
    captionEl.innerHTML = '<strong>CUDA Graph 加速：</strong>小模型（如 Qwen3-0.6B）在 Decode 时 CPU 发射 Python Kernel 比 GPU 算得还慢；逆序捕获 36 个静态图桶并共享 <code>graph.pool()</code>，一键回放消除气泡。';
  }

  function draw() {
    container.querySelectorAll('[data-nv-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.nvMode === mode)));
    if (mode === 'loop') renderLoop();
    else if (mode === 'prefix') renderPrefix();
    else if (mode === 'ipc') renderIpc();
    else renderGraph();
    runner.sync();
  }

  const onClick = e => {
    const m = e.target.closest('[data-nv-mode]');
    if (m) { mode = m.dataset.nvMode; draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) {
      paused = !paused;
      pulseBtn.setAttribute('aria-pressed', String(paused));
      pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲';
      runner.refreshPause();
    }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

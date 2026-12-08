// Nano-vLLM 交互实验室套件 Part 1（L01–L05）+ 统一注册与路由
// 全部常数严格对齐 GeeeekExplorer/nano-vllm @ bb823b3（block_size=256, max_num_seqs=512）
import {
  nextPlateUid, esc, clamp, reduceMotion,
  plateDefs, plateChrome, plateWrap, createPulseRunner,
} from './svg-plate.js';
import {
  mountCudaGraphLab, mountTpLinearLab, mountGumbelSamplerLab, mountKvBudgetLab,
} from './labs-part2.js';

export const labStages = [
  { id: 'sched',   roman: 'I',   title: '调度与显存分页',       sub: 'PART 02 · Sequence、BlockManager xxhash 前缀缓存与 Scheduler' },
  { id: 'runner',  roman: 'II',  title: '执行器、IPC 与 CUDA 图', sub: 'PART 03 · SharedMemory IPC、slot_mapping 与 CUDA Graph' },
  { id: 'kernels', roman: 'III', title: '并行算子、采样与吞吐', sub: 'PART 04–06 · TP 线性层、Gumbel-Max 与显存探测基准' },
];

export const experiments = [
  // Stage I (3)
  { id: 'seq-lifecycle',  stage: 'sched',   no: '01', title: 'Sequence 状态机与 Pickle IPC 瘦身', short: 'Sequence 状态机', tag: 'SEQUENCE / 256-TOK', description: '单步推进 WAITING → RUNNING → FINISHED，实时看分块边界与 Decode 零历史序列化。', lesson: 'c-02-1' },
  { id: 'block-prefix',   stage: 'sched',   no: '02', title: 'BlockManager 前缀缓存与 LRU 复活', short: 'Prefix Cache 页表', tag: 'XXHASH64 / REF_COUNT', description: '模拟多请求共享 256-tok 物理块，体验链式哈希命中、引用计数与释放后原地复活。', lesson: 'c-02-2' },
  { id: 'scheduler-cb',   stage: 'sched',   no: '03', title: 'Scheduler 调度与 LIFO 显存抢占', short: 'Continuous Batch', tag: 'SCHEDULER / PREEMPT', description: '逐步演练 schedule()：Prefill 优先入队、Decode 推进与显存不足时 LIFO 抢占。', lesson: 'c-02-3' },
  // Stage II (3)
  { id: 'shm-tp-ipc',     stage: 'runner',  no: '04', title: 'SharedMemory IPC 与 NCCL 多卡编排', short: 'SHM 多卡 IPC', tag: '1MIB SHM / EVENT', description: '切换 TP=1/2/4/8，追踪 Rank 0 4 字节小端帧头写入、Event 唤醒与 NCCL 同步。', lesson: 'c-03-1' },
  { id: 'slot-mapping',   stage: 'runner',  no: '05', title: 'slot_mapping 与 Triton KV 写入翻译', short: 'slot_mapping', tag: 'TRITON / FLASH_ATTN', description: '切换 Prefill / 前缀命中 / Decode，可视化逻辑 token 到物理槽位与 -1 防护。', lesson: 'c-03-2' },
  { id: 'cuda-graph',     stage: 'runner',  no: '06', title: 'CUDA Graph 捕获桶与回放加速仪', short: 'CUDA Graph', tag: 'REVERSED POOL / -1 PAD', description: '拖动实时 batch_size，观察向上对齐 36 个图桶、逆序内存池复用与气泡消除。', lesson: 'c-03-3' },
  // Stage III (3)
  { id: 'tp-linear',      stage: 'kernels', no: '07', title: '张量并行线性层与 AllReduce 消除', short: 'TP 线性层切分', tag: 'COLUMN / ROW / QKV', description: '切换 TP=1/2/4 与 MLP/QKV 模式，直观理解列切→激活→行切为何仅需 1 次通信。', lesson: 'c-04-1' },
  { id: 'gumbel-sampler', stage: 'kernels', no: '08', title: 'Gumbel-Max 无同步温度采样仪', short: 'Gumbel 采样器', tag: 'PROBS ÷ EXP(1)', description: '拖动温度 T 并随机抽取，实时对比 softmax(z/T) 与 probs / Exp(1) 竞赛最大值。', lesson: 'c-05-2' },
  { id: 'kv-budget',      stage: 'kernels', no: '09', title: 'KV Cache 显存探测与吞吐对照仪', short: 'KV 显存与基准', tag: 'ALLOCATE_KV / BENCH', description: '复现 allocate_kv_cache() 精确块数公式，对照 RTX 4070 上 vs 官方 vLLM 实测。', lesson: 'c-06-1' },
];

// ---- L01: Sequence 状态机与 Pickle IPC 瘦身 ----
function mountSeqLifecycleLab(container) {
  const uid = nextPlateUid('nvs');
  let promptLen = 580;
  let cachedBlocks = 1; // 0..2
  let genTokens = 0;
  let maxTokens = 4;
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="seq-lifecycle">
    <div class="inst-toolbar">
      <div class="inst-seg" role="group" aria-label="Prompt 长度">
        ${[180, 320, 580, 770].map(v => `<button type="button" data-sq-p="${v}" aria-pressed="${v === promptLen}">prompt=${v}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <div class="inst-seg" role="group" aria-label="前缀缓存命中块">
          ${[0, 1, 2].map(c => `<button type="button" data-sq-c="${c}" aria-pressed="${c === cachedBlocks}">命中 ${c} 块</button>`).join('')}
        </div>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 390" data-plate-svg role="img" aria-label="Sequence 状态机与分块 IPC 载荷"></svg>`)}
    <div class="inst-console lp-console-row">
      <div class="lp-play-group">
        <button type="button" class="lp-btn is-primary" data-sq-step>+1 append_token()</button>
        <button type="button" class="lp-btn" data-sq-reset>重置 WAITING</button>
      </div>
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">公式严格对应 <code>nanovllm/engine/sequence.py:72</code>：<code>block_size = 256</code>，<code>num_blocks = (num_tokens + 255) // 256</code>，<code>__getstate__</code> 在 <code>not self.is_prefill</code>（Decode 阶段）时仅传 <code>last_token</code>。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/sequence.py?line=14">sequence.py:14 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 390;
    const bs = 256;
    const fullPromptBlocks = Math.floor(promptLen / bs);
    const effCached = Math.min(cachedBlocks, fullPromptBlocks);
    const numCached = effCached * bs;
    const total = promptLen + genTokens;
    const numBlocks = Math.ceil(total / bs);
    const lastBlockNum = total - (numBlocks - 1) * bs;
    const status = genTokens === 0 ? 'WAITING' : (genTokens >= maxTokens ? 'FINISHED' : 'RUNNING');
    const isDecodeIpc = genTokens > 0;
    const prefillPayloadB = 48 + promptLen * 8;
    const decodePayloadB = 56; // 4 ints + block_table + single last_token

    const stNodes = [
      { id: 'WAITING', x: 52,  cls: status === 'WAITING' ? 'lp-die-warm lp-is-active' : 'lp-die-muted', sub: '刚 add_request()' },
      { id: 'RUNNING', x: 256, cls: status === 'RUNNING' ? 'lp-die-accent lp-is-active' : 'lp-die-muted', sub: '正在 Decode' },
      { id: 'FINISHED',x: 460, cls: status === 'FINISHED' ? 'lp-die-ok lp-is-active-ok' : 'lp-die-muted', sub: 'EOS / max_tokens' },
    ];
    const blocksSvg = Array.from({ length: numBlocks }, (_, i) => {
      const bx = 52 + i * 144;
      const fillCount = i === numBlocks - 1 ? lastBlockNum : bs;
      const pct = fillCount / bs;
      const isCached = i < effCached;
      const isFull = fillCount === bs;
      return `<g>
        <rect x="${bx}" y="220" width="128" height="72" rx="2.5" class="${isCached ? 'lp-die-ok' : (isFull ? 'lp-die-accent' : 'lp-die-warm')}" />
        <text x="${bx + 64}" y="241" text-anchor="middle" class="inst-col-title" style="font-size:9.2px">block(${i})</text>
        <rect x="${bx + 14}" y="250" width="100" height="12" rx="1.5" fill="var(--surface)" stroke="var(--rule)" />
        <rect x="${bx + 14}" y="250" width="${(100 * pct).toFixed(1)}" height="12" rx="1.5" fill="${isCached ? 'var(--accent-ok)' : (isFull ? 'var(--accent)' : 'var(--accent-warm)')}" />
        <text x="${bx + 64}" y="279" text-anchor="middle" class="inst-micro-muted" style="font-size:7.6px">${fillCount}/256 · ${isCached ? '缓存命中' : (isFull ? '可哈希' : '未满 -1')}</text>
      </g>`;
    }).join('');

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L01', 'SEQUENCE STATE MACHINE · 256-TOK BLOCKS & PICKLE IPC', { dividers: [668], divTop: 64, divBot: 340, rightTag: `status = ${status} · len = ${total}` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">生命周期状态机 &amp; 逻辑分块视图</text>
      <text x="688" y="54" class="inst-col-no">02</text><text x="708" y="54" class="inst-col-title">__getstate__ 共享内存 IPC 瘦身对比</text>

      ${stNodes.map(n => `<rect x="${n.x}" y="92" width="154" height="58" rx="3" class="${n.cls}" />
        <text x="${n.x + 77}" y="118" text-anchor="middle" class="inst-col-title" style="font-size:10.5px">${n.id}</text>
        <text x="${n.x + 77}" y="135" text-anchor="middle" class="inst-micro-muted" style="font-size:7.8px">${n.sub}</text>`).join('')}
      <path d="M 206 121 L 256 121" fill="none" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#${uid}-arr-accent)" ${status !== 'WAITING' ? 'data-pulse="accent" data-p-speed="0.6" data-p-r="2.3"' : ''} />
      <path d="M 410 121 L 460 121" fill="none" stroke="var(--accent-ok)" stroke-width="1.6" marker-end="url(#${uid}-arr-ok)" ${status === 'FINISHED' ? 'data-pulse="ok" data-p-speed="0.6" data-p-r="2.3"' : ''} />
      <path d="M 333 150 C 333 178, 129 178, 129 150" fill="none" stroke="var(--accent-warm)" stroke-width="1.1" stroke-dasharray="3 2" marker-end="url(#${uid}-arr-warm)" />
      <text x="231" y="170" text-anchor="middle" class="inst-micro-warm" style="font-size:7.6px">preempt() 显存不足回退</text>

      <text x="52" y="206" class="inst-micro-muted" style="font-size:8.4px">num_tokens=${total} (prompt ${promptLen} + completion ${genTokens}/${maxTokens}) · num_cached_tokens=${numCached} · num_blocks=${numBlocks}</text>
      ${blocksSvg}
      <text x="52" y="314" class="inst-micro-accent" style="font-size:8.2px">本步待算 Token：${genTokens === 0 ? `${promptLen - numCached} tok (跳过已缓存 ${numCached})` : `1 tok (last_token)`} · last_block_num_tokens = ${lastBlockNum}</text>

      <text x="708" y="108" class="inst-micro-warm-bold" style="font-size:8.8px">Prefill 步（首次传输完整 token_ids）</text>
      <rect x="708" y="118" width="420" height="28" rx="2" class="${!isDecodeIpc ? 'lp-die-warm lp-is-active' : 'lp-die-muted'}" />
      <text x="722" y="136" class="inst-micro-warm-bold" style="font-size:8.6px">≈ ${(prefillPayloadB / 1024).toFixed(2)} KiB (${promptLen} 个 int + 元数据)</text>

      <text x="708" y="178" class="inst-micro-ok-bold" style="font-size:8.8px">Decode 步（__getstate__ 仅传 last_token！）</text>
      <rect x="708" y="188" width="420" height="28" rx="2" fill="var(--surface-subtle)" stroke="var(--rule)" />
      <rect x="708" y="188" width="${Math.max(18, (decodePayloadB / prefillPayloadB) * 420).toFixed(1)}" height="28" rx="2" fill="var(--accent-ok)" />
      <text x="${(720 + Math.max(18, (decodePayloadB / prefillPayloadB) * 420)).toFixed(1)}" y="206" class="inst-micro-ok-bold" style="font-size:8.6px">≈ ${decodePayloadB} B（压缩 ${(prefillPayloadB / decodePayloadB).toFixed(1)}×！）</text>

      <rect x="708" y="242" width="420" height="72" rx="3" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <text x="724" y="264" class="inst-micro-accent" style="font-size:8.4px;font-weight:700">当前 __getstate__() 返回元组：</text>
      <text x="724" y="284" class="inst-micro-muted" style="font-size:7.9px">(num_tokens=${total}, num_prompt=${promptLen}, cached=${numCached},</text>
      <text x="724" y="300" class="inst-micro-ok" style="font-size:7.9px"> block_table=[0..${numBlocks - 1}], ${isDecodeIpc ? 'last_token=<1 int>' : `token_ids=[${promptLen} ints]`})</text>

      <line x1="34" y1="350" x2="1166" y2="350" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="368" class="inst-micro-muted" style="font-size:8.2px">这就是为什么 1 MiB SharedMemory 可以轻松承载 512 并发 Decode 序列的指令广播。</text>`;

    captionEl.innerHTML = status === 'FINISHED'
      ? `<strong>序列完成（FINISHED）：</strong>已生成 <code>${maxTokens}</code> 个 Token，<code>BlockManager.deallocate()</code> 将释放物理块引用。`
      : isDecodeIpc
        ? `<strong>Decode 第 ${genTokens} 步：</strong><code>__getstate__</code> 丢弃历史数组，IPC 体积缩小 <strong>${(prefillPayloadB / decodePayloadB).toFixed(1)}×</strong>！`
        : `<strong>Prefill 待命：</strong><code>prompt=${promptLen}</code> 需 <code>${numBlocks}</code> 块，前缀命中 <code>${effCached}</code> 块（省 <code>${numCached}</code> tok 重算）。`;
    container.querySelectorAll('[data-sq-p]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.sqP) === promptLen)));
    container.querySelectorAll('[data-sq-c]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.sqC) === cachedBlocks)));
    runner.sync();
  }

  const onClick = e => {
    const p = e.target.closest('[data-sq-p]');
    if (p) { promptLen = Number(p.dataset.sqP); genTokens = 0; draw(); return; }
    const c = e.target.closest('[data-sq-c]');
    if (c) { cachedBlocks = Number(c.dataset.sqC); draw(); return; }
    if (e.target.closest('[data-sq-step]')) { genTokens = Math.min(maxTokens, genTokens + 1); draw(); return; }
    if (e.target.closest('[data-sq-reset]')) { genTokens = 0; draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

// ---- L02: BlockManager 前缀缓存与 LRU 复活 ----
function mountBlockPrefixLab(container) {
  const uid = nextPlateUid('nvb');
  let step = 2; // 0: empty, 1: alloc A, 2: alloc B (hit!), 3: dealloc A&B (keep hash!), 4: alloc C (resurrect!)
  let paused = reduceMotion();

  const STEPS = [
    { label: '0 初始空池', desc: '8 块物理页全在 free_block_ids (deque)，hash=-1, ref=0。', seqs: [], blocks: Array.from({ length: 8 }, (_, i) => ({ id: i, ref: 0, h: '-1', tag: '空闲', st: 'free' })) },
    { label: '1 分配 Seq A', desc: 'Seq A (SYS+Q1, 3块)：未命中，从队头取出 P0(SYS0)、P1(SYS1)、P2(Q1尾块)。', seqs: ['Seq A → [P0, P1, P2] (0 命中)'], blocks: [{ id: 0, ref: 1, h: '0x9a1c', tag: 'SYS-0', st: 'used' }, { id: 1, ref: 1, h: '0x4f7e', tag: 'SYS-1', st: 'used' }, { id: 2, ref: 1, h: '-1', tag: 'A 尾块', st: 'tail' }, ...[3, 4, 5, 6, 7].map(i => ({ id: i, ref: 0, h: '-1', tag: '空闲', st: 'free' }))] },
    { label: '2 分配 Seq B (命中)', desc: 'Seq B (SYS+Q2, 3块)：P0/P1 链式 xxhash 命中且 token_ids 校验通过！ref_count 1→2，仅新分配 P3！', seqs: ['Seq A → [P0, P1, P2]', 'Seq B → [P0, P1, P3] (命中 512 tok!)'], blocks: [{ id: 0, ref: 2, h: '0x9a1c', tag: 'SYS-0 ★', st: 'hit' }, { id: 1, ref: 2, h: '0x4f7e', tag: 'SYS-1 ★', st: 'hit' }, { id: 2, ref: 1, h: '-1', tag: 'A 尾块', st: 'tail' }, { id: 3, ref: 1, h: '-1', tag: 'B 尾块', st: 'tail' }, ...[4, 5, 6, 7].map(i => ({ id: i, ref: 0, h: '-1', tag: '空闲', st: 'free' }))] },
    { label: '3 释放 A & B', desc: 'deallocate() 把 ref_count 减至 0 并归还 free_block_ids 队尾，但**刻意不清空 hash 与 token_ids**！', seqs: ['(无活跃请求 — P0/P1 带哈希躺进 free 队列)'], blocks: [{ id: 0, ref: 0, h: '0x9a1c', tag: 'SYS-0 潜伏', st: 'warm' }, { id: 1, ref: 0, h: '0x4f7e', tag: 'SYS-1 潜伏', st: 'warm' }, { id: 2, ref: 0, h: '-1', tag: '已释放', st: 'free' }, { id: 3, ref: 0, h: '-1', tag: '已释放', st: 'free' }, ...[4, 5, 6, 7].map(i => ({ id: i, ref: 0, h: '-1', tag: '空闲', st: 'free' }))] },
    { label: '4 Seq C 原地复活！', desc: 'Seq C 到来携带相同 SYS 前缀：从 hash_to_block_id 查到 P0/P1 仍在 free 池未被覆盖，_allocate_block() 直接移出 free 复活！', seqs: ['Seq C → [P0, P1, P4] (零重算复活 512 tok!)'], blocks: [{ id: 0, ref: 1, h: '0x9a1c', tag: 'SYS-0 复活!', st: 'hit' }, { id: 1, ref: 1, h: '0x4f7e', tag: 'SYS-1 复活!', st: 'hit' }, { id: 2, ref: 0, h: '-1', tag: '空闲', st: 'free' }, { id: 3, ref: 0, h: '-1', tag: '空闲', st: 'free' }, { id: 4, ref: 1, h: '-1', tag: 'C 尾块', st: 'tail' }, ...[5, 6, 7].map(i => ({ id: i, ref: 0, h: '-1', tag: '空闲', st: 'free' }))] },
  ];

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="block-prefix">
    <div class="inst-toolbar">
      <div class="inst-tabs" role="tablist" aria-label="缓存演练步骤">
        ${STEPS.map((s, i) => `<button type="button" role="tab" data-bp-st="${i}" aria-selected="${i === step}">${s.label}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-plate-svg role="img" aria-label="BlockManager 物理块池与 LRU 复活演示"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note">注：尾块不足 256 tok 时 hash = -1（不入表）</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">逻辑 100% 对齐 <code>nanovllm/engine/block_manager.py</code> 的 <code>compute_hash()</code>、<code>allocate()</code> 与 <code>deallocate()</code>（哈希十六进制为教学简写）。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/block_manager.py?line=25">block_manager.py:25 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 375;
    const st = STEPS[step];
    const usedCnt = st.blocks.filter(b => b.ref > 0).length;
    const freeCnt = 8 - usedCnt;

    const tiles = st.blocks.map((b, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const x = 44 + col * 196, y = 104 + row * 102;
      const cls = b.st === 'hit' ? 'lp-die-ok lp-is-active-ok' : b.st === 'used' ? 'lp-die-accent' : b.st === 'warm' ? 'lp-die-warm' : b.st === 'tail' ? 'lp-die-accent' : 'lp-die-muted';
      return `<rect x="${x}" y="${y}" width="178" height="82" rx="3" class="${cls}" />
        <text x="${x + 14}" y="${y + 24}" class="inst-col-title" style="font-size:10.5px">P#${b.id}</text>
        <text x="${x + 164}" y="${y + 24}" text-anchor="end" class="${b.ref > 0 ? 'inst-micro-ok-bold' : 'inst-micro-muted'}" style="font-size:8.6px">ref=${b.ref}</text>
        <text x="${x + 14}" y="${y + 47}" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">${esc(b.tag)}</text>
        <text x="${x + 14}" y="${y + 66}" class="inst-micro-muted" style="font-size:7.8px">hash: ${b.h} · ${b.ref > 0 ? 'used_set' : 'free_deque'}</text>`;
    }).join('');

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L02', 'BLOCKMANAGER · PHYSICAL KV POOL & LRU RESURRECTION', { dividers: [834], divTop: 64, divBot: 326, rightTag: `used ${usedCnt}/8 · free ${freeCnt}/8` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">8 块物理 KV 显存池 <tspan class="inst-col-sub">(每块 256 tokens)</tspan></text>
      <text x="854" y="54" class="inst-col-no">02</text><text x="874" y="54" class="inst-col-title">逻辑页表 &amp; 哈希索引</text>
      ${tiles}
      ${step === 2 || step === 4 ? `<path d="M 133 104 L 329 104" fill="none" stroke="var(--accent-ok)" stroke-width="1.6" stroke-dasharray="3 2" data-pulse="ok" data-p-speed="0.7" data-p-r="2.4" />` : ''}

      <rect x="854" y="104" width="302" height="96" rx="3" fill="var(--surface-subtle)" stroke="var(--rule-strong)" />
      <text x="870" y="126" class="inst-micro-accent" style="font-size:8.8px;font-weight:700">活跃序列 block_table</text>
      ${st.seqs.length ? st.seqs.map((t, k) => `<text x="870" y="${148 + k * 20}" class="inst-micro-ok" style="font-size:8.2px">• ${esc(t)}</text>`).join('') : `<text x="870" y="150" class="inst-micro-muted" style="font-size:8.2px">（暂无活跃请求）</text>`}

      <rect x="854" y="216" width="302" height="72" rx="3" class="${step >= 1 ? 'lp-die-ok' : 'lp-die-muted'}" />
      <text x="870" y="238" class="inst-micro-ok-bold" style="font-size:8.6px">hash_to_block_id 字典</text>
      <text x="870" y="257" class="inst-micro-muted" style="font-size:8px">${step >= 1 ? '0x9a1c → P#0   |   0x4f7e → P#1' : '{ }  (空)'}</text>
      <text x="870" y="274" class="inst-micro-muted" style="font-size:7.6px">${step === 3 ? '注意：释放后仍保留映射，等新块覆写时才失效！' : '命中前置条件：b.token_ids == token_ids'}</text>

      <line x1="34" y1="336" x2="1166" y2="336" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="354" class="inst-micro-muted" style="font-size:8.2px">FIFO free_block_ids 队头分配、队尾归还，天然实现零开销 LRU 淘汰——热点系统提示词很难被挤掉！</text>`;
    captionEl.innerHTML = `<strong>${st.label}：</strong>${st.desc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}`;
    container.querySelectorAll('[data-bp-st]').forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.bpSt) === step)));
    runner.sync();
  }

  const onClick = e => {
    const s = e.target.closest('[data-bp-st]');
    if (s) { step = Number(s.dataset.bpSt); draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

// ---- L03: Scheduler 调度与 LIFO 显存抢占 ----
function mountSchedulerCbLab(container) {
  const uid = nextPlateUid('nvsch');
  let tick = 0;
  let paused = reduceMotion();

  const TICKS = [
    { name: 'Step 1 · Prefill 优先', isPre: true, free: 2, waiting: ['S3 (3 blk)'], running: ['S1 (3 blk)', 'S2 (3 blk)'], note: 'S1/S2 先出 waiting 分配物理块并一起做 Prefill；S3 因仅剩 2 块不足 3 块留在 waiting。' },
    { name: 'Step 2 · Decode 推进',  isPre: false, free: 1, waiting: ['S3 (3 blk)'], running: ['S1 (4 blk)', 'S2 (3 blk)'], note: 'S1 刚好跨过 256 边界申请第 4 块成功（free 2→1）；本步无新 Prefill，直接批量 Decode。' },
    { name: 'Step 3 · 显存告急抢占!',isPre: false, free: 3, waiting: ['S2 (被抢占!)', 'S3 (3 blk)'], running: ['S1 (5 blk)'], note: 'S1 需要第 5 块但此时模拟 free=0！触发 LIFO preempt(running.pop())：踢出最晚入队的 S2，释放其 3 块并插回 waiting 队头（appendleft）！' },
    { name: 'Step 4 · S1 结束释放',  isPre: false, free: 8, waiting: ['S2 (重算)', 'S3 (3 blk)'], running: [], note: 'S1 命中 EOS 标记 FINISHED，postprocess() 释放全部 5 块物理页，显存池满血恢复 8/8！' },
    { name: 'Step 5 · S2/S3 恢复',   isPre: true, free: 2, waiting: [], running: ['S2 (3 blk)', 'S3 (3 blk)'], note: 'S2（位于 waiting 队头优先！）与 S3 同时 Prefill，S2 通过 recompute 恢复 KV Cache 继续生成。' },
  ];

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="scheduler-cb">
    <div class="inst-toolbar">
      <div class="inst-tabs" role="tablist" aria-label="调度步骤">
        ${TICKS.map((t, i) => `<button type="button" role="tab" data-sc-t="${i}" aria-selected="${i === tick}">S${i + 1}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <span class="inst-meta-pill">总物理池 = 8 blocks (教学规模)</span>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 370" data-plate-svg role="img" aria-label="Scheduler waiting/running 队列与 LIFO 抢占"></svg>`)}
    <div class="inst-console lp-console-row">
      <div class="lp-play-group">
        <button type="button" class="lp-btn" data-sc-nav="-1">← 上一步</button>
        <button type="button" class="lp-btn is-primary" data-sc-nav="1">下一步 →</button>
      </div>
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">对应 <code>nanovllm/engine/scheduler.py</code>：严格 Prefill/Decode 分步、<code>while not can_append: preempt(running.pop())</code> 与 <code>waiting.appendleft()</code>。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/scheduler.py?line=25">scheduler.py:25 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 370;
    const t = TICKS[tick];
    const used = 8 - t.free;
    const isPreempt = tick === 2;

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L03', 'CONTINUOUS BATCHING SCHEDULER & LIFO PREEMPTION', { dividers: [400, 820], divTop: 64, divBot: 320, rightTag: `${t.isPre ? 'PREFILL 步' : 'DECODE 步'} · free=${t.free}/8` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">waiting 队列 <tspan class="inst-col-sub">(deque)</tspan></text>
      <text x="420" y="54" class="inst-col-no">02</text><text x="440" y="54" class="inst-col-title">running 队列 <tspan class="inst-col-sub">(本步调度)</tspan></text>
      <text x="840" y="54" class="inst-col-no">03</text><text x="860" y="54" class="inst-col-title">物理块池水位 <tspan class="inst-col-sub">(8 blocks)</tspan></text>

      <rect x="44" y="96" width="320" height="156" rx="3" fill="var(--surface-subtle)" stroke="var(--rule-strong)" stroke-dasharray="3 3" />
      ${t.waiting.length ? t.waiting.map((w, i) => `<rect x="64" y="${116 + i * 58}" width="280" height="44" rx="2.5" class="${w.includes('抢占') ? 'lp-die-warm lp-is-active' : 'lp-die-muted'}" />
        <text x="204" y="${142 + i * 58}" text-anchor="middle" class="inst-col-title" style="font-size:10px">${esc(w)}</text>`).join('') : `<text x="204" y="178" text-anchor="middle" class="inst-micro-muted" style="font-size:9px">队列已清空 ✓</text>`}

      <path d="M 364 148 L 444 148" fill="none" stroke="var(--accent)" stroke-width="${t.isPre ? 2.2 : 1.1}" marker-end="url(#${uid}-arr-accent)" ${t.isPre ? 'data-pulse="accent" data-p-speed="0.7" data-p-r="2.6"' : ''} />
      <text x="404" y="138" text-anchor="middle" class="inst-micro-accent" style="font-size:7.6px">allocate</text>

      <path d="M 444 212 L 364 212" fill="none" stroke="var(--accent-warm)" stroke-width="${isPreempt ? 2.4 : 1}" stroke-dasharray="${isPreempt ? 'none' : '3 3'}" marker-end="url(#${uid}-arr-warm)" ${isPreempt ? 'data-pulse="warm" data-p-speed="0.85" data-p-r="2.8"' : ''} />
      <text x="404" y="229" text-anchor="middle" class="inst-micro-warm" style="font-size:7.6px">preempt!</text>

      <rect x="446" y="96" width="336" height="156" rx="3" fill="var(--surface-subtle)" stroke="${t.isPre ? 'var(--accent)' : 'var(--accent-ok)'}" />
      ${t.running.length ? t.running.map((r, i) => `<rect x="466" y="${116 + i * 58}" width="296" height="44" rx="2.5" class="${t.isPre ? 'lp-die-accent' : 'lp-die-ok'}" />
        <text x="614" y="${142 + i * 58}" text-anchor="middle" class="inst-col-title" style="font-size:10px">${esc(r)}</text>`).join('') : `<text x="614" y="178" text-anchor="middle" class="inst-micro-ok" style="font-size:9px">全部完成，等待下一批</text>`}

      <text x="446" y="280" class="inst-micro-muted" style="font-size:8.2px">当前模式：${t.name}</text>

      ${Array.from({ length: 8 }, (_, i) => {
        const bx = 860 + (i % 4) * 74, by = 110 + Math.floor(i / 4) * 66;
        const on = i < used;
        return `<rect x="${bx}" y="${by}" width="62" height="52" rx="2.5" class="${on ? (isPreempt ? 'lp-die-warm' : 'lp-die-ok') : 'lp-die-muted'}" />
          <text x="${bx + 31}" y="${by + 24}" text-anchor="middle" class="inst-col-title" style="font-size:9px">P${i}</text>
          <text x="${bx + 31}" y="${by + 40}" text-anchor="middle" class="inst-micro-muted" style="font-size:7.4px">${on ? '占用' : '空闲'}</text>`;
      }).join('')}
      <text x="860" y="264" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">已用 ${used}/8 · 剩余 ${t.free} 块</text>

      <line x1="34" y1="330" x2="1166" y2="330" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="349" class="inst-micro-muted" style="font-size:8.2px">为什么 vLLM V1 和 Nano-vLLM 默认都用 Recomputation 抢占而非 Swap 到 CPU？现代 GPU 重算短前缀往往比 PCIe 拷贝更快且代码极简！</text>`;
    captionEl.innerHTML = `<strong>${t.name}：</strong>${esc(t.note)}`;
    container.querySelectorAll('[data-sc-t]').forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.scT) === tick)));
    runner.sync();
  }

  const onClick = e => {
    const b = e.target.closest('[data-sc-t]');
    if (b) { tick = Number(b.dataset.scT); draw(); return; }
    const n = e.target.closest('[data-sc-nav]');
    if (n) { tick = (tick + Number(n.dataset.scNav) + TICKS.length) % TICKS.length; draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

// ---- L04: SharedMemory IPC 与 NCCL 多卡编排 ----
function mountShmTpIpcLab(container) {
  const uid = nextPlateUid('nvipc');
  let tp = 4;
  let method = 'run';
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="shm-tp-ipc">
    <div class="inst-toolbar">
      <div class="inst-seg" role="group" aria-label="tensor_parallel_size">
        ${[1, 2, 4, 8].map(n => `<button type="button" data-ipc-tp="${n}" aria-pressed="${n === tp}">TP=${n}</button>`).join('')}
      </div>
      <div class="inst-toolbar-right">
        <div class="inst-seg" role="group" aria-label="广播方法">
          <button type="button" data-ipc-m="run" aria-pressed="true">call("run", seqs, False)</button>
          <button type="button" data-ipc-m="exit" aria-pressed="false">call("exit")</button>
        </div>
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 370" data-plate-svg role="img" aria-label="ModelRunner SharedMemory IPC 与 NCCL 时序"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note">model_runner.py:41-89 · 端口 tcp://localhost:2333</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">完整还原 <code>SharedMemory(name="nanovllm", size=2**20)</code>、4 字节小端长度头与 <code>mp.Event</code> 信号机制。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/engine/model_runner.py?line=68">model_runner.py:68 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 370;
    const activeShm = tp > 1;
    const payload = method === 'run' ? '["run", [Seq#0..], False] · 312 B' : '["exit"] · 19 B';
    const lenHex = method === 'run' ? '38 01 00 00' : '13 00 00 00';
    const visibleRanks = Math.min(tp, 4);
    const workers = Array.from({ length: visibleRanks }, (_, i) => (tp === 8 && i === 3 ? 7 : i));

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L04', 'MODELRUNNER · SHAREDMEMORY FRAMING & EVENT FAN-OUT', { rightTag: `world_size = ${tp} · SHM ${activeShm ? '启用 (1 MiB)' : '跳过 (单卡直调)'}` })}
      <text x="34" y="54" class="inst-col-no">01</text><text x="54" y="54" class="inst-col-title">帧布局 &amp; 多进程唤醒时序 <tspan class="inst-col-sub">(method = "${method}")</tspan></text>

      <rect x="44" y="90" width="1112" height="62" rx="3" class="${activeShm ? 'lp-die-accent' : 'lp-die-muted'}" opacity="${activeShm ? 1 : 0.45}" />
      <text x="64" y="112" class="inst-micro-accent" style="font-size:8.8px;font-weight:700">SharedMemory("nanovllm") · 1,048,576 bytes</text>
      <rect x="64" y="120" width="146" height="24" rx="2" class="lp-die-warm" />
      <text x="137" y="136" text-anchor="middle" class="inst-micro-warm-bold" style="font-size:8px">buf[0:4] = ${lenHex}</text>
      <rect x="218" y="120" width="388" height="24" rx="2" fill="var(--surface)" stroke="var(--accent)" />
      <text x="412" y="136" text-anchor="middle" class="inst-micro-accent" style="font-size:8px">buf[4:n+4] = pickle.dumps(${payload})</text>
      <rect x="614" y="120" width="522" height="24" rx="2" fill="url(#${uid}-hatch)" stroke="var(--rule)" />
      <text x="875" y="136" text-anchor="middle" class="inst-micro-muted" style="font-size:7.6px">剩余空闲区（&gt; 99.9% 可用）</text>

      ${workers.map((rk, idx) => {
        const x = 64 + idx * 276;
        const isMaster = rk === 0;
        return `<rect x="${x}" y="198" width="236" height="106" rx="3" class="${isMaster ? 'lp-die-accent lp-is-active' : 'lp-die-ok'}" />
          <text x="${x + 18}" y="222" class="inst-col-title" style="font-size:10.5px">Rank ${rk} · GPU ${rk}</text>
          <text x="${x + 218}" y="222" text-anchor="end" class="inst-micro-muted" style="font-size:7.8px">${isMaster ? '主进程' : 'spawn 子进程'}</text>
          <text x="${x + 18}" y="246" class="inst-micro-muted" style="font-size:8px">${isMaster ? (activeShm ? '1. write_shm() + event.set()' : '1. 直接 getattr(self, method)') : '1. event.wait() 被唤醒'}</text>
          <text x="${x + 18}" y="264" class="inst-micro-muted" style="font-size:8px">${isMaster ? `2. 执行 self.${method}()` : `2. read_shm() → event.clear()`}</text>
          <text x="${x + 18}" y="282" class="inst-micro-ok" style="font-size:8px">${method === 'run' ? (isMaster ? '3. Sampler 返回 token_ids' : '3. 参与 AllReduce, 返回 None') : (isMaster ? '3. barrier() → shm.unlink()' : '3. shm.close() → break loop')}</text>
          ${activeShm && isMaster ? `<path d="M ${x + 118} 198 L ${x + 118} 152" fill="none" stroke="var(--accent)" stroke-width="1.8" marker-end="url(#${uid}-arr-accent)" data-pulse="accent" data-p-speed="0.7" data-p-r="2.4" />` : ''}
          ${activeShm && !isMaster ? `<path d="M ${x + 118} 152 L ${x + 118} 198" fill="none" stroke="var(--accent-ok)" stroke-width="1.6" marker-end="url(#${uid}-arr-ok)" data-pulse="ok" data-p-speed="0.65" data-p-r="2.4" data-p-phase="${(idx * 0.2).toFixed(2)}" />` : ''}`;
      }).join('')}
      ${tp === 8 ? `<text x="876" y="254" text-anchor="middle" class="inst-col-title" style="font-size:16px;fill:var(--muted)">…</text>` : ''}

      <line x1="34" y1="330" x2="1166" y2="330" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="349" class="inst-micro-muted" style="font-size:8.2px">初始化时通过 dist.barrier() 确保 Rank 0 创建完 SharedMemory 后，其余 Worker 才 attach，杜绝 FileNotFoundError 竞态。</text>`;

    captionEl.innerHTML = !activeShm
      ? '<strong>TP=1 单卡模式：</strong>完全跳过 <code>SharedMemory</code> 创建与序列化，<code>call()</code> 退化为零开销的普通 Python 方法调用。'
      : `<strong>TP=${tp} 多卡模式：</strong><code>Rank 0</code> 写入 <code>buf[0:n+4]</code> 并逐一触发 <code>${tp - 1}</code> 个 <code>mp.Event</code>，子进程零拷贝读取并同步进入 NCCL 通信。`;
    container.querySelectorAll('[data-ipc-tp]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.ipcTp) === tp)));
    container.querySelectorAll('[data-ipc-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ipcM === method)));
    runner.sync();
  }

  const onClick = e => {
    const t = e.target.closest('[data-ipc-tp]');
    if (t) { tp = Number(t.dataset.ipcTp); draw(); return; }
    const m = e.target.closest('[data-ipc-m]');
    if (m) { method = m.dataset.ipcM; draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

// ---- L05: slot_mapping 与 Triton KV 写入翻译 ----
function mountSlotMappingLab(container) {
  const uid = nextPlateUid('nvsm');
  let kind = 'prefill_hit'; // 'prefill' | 'prefill_hit' | 'decode'
  let paused = reduceMotion();

  container.innerHTML = `<div class="inst-shell lp-shell" data-experiment="slot-mapping">
    <div class="inst-toolbar">
      <div class="inst-tabs" role="tablist" aria-label="阶段模式">
        <button type="button" role="tab" data-sm-k="prefill" aria-selected="false">Prefill (无缓存)</button>
        <button type="button" role="tab" data-sm-k="prefill_hit" aria-selected="true">Prefill (前缀命中 1 块)</button>
        <button type="button" role="tab" data-sm-k="decode" aria-selected="false">Decode (+ CUDA Graph -1 填充)</button>
      </div>
      <div class="inst-toolbar-right">
        <button type="button" class="inst-icon-toggle" data-pulse-toggle aria-pressed="${paused}">${paused ? '▷ 脉冲' : 'Ⅱ 脉冲'}</button>
      </div>
    </div>
    ${plateWrap(`<svg class="inst-svg" viewBox="0 0 1200 375" data-plate-svg role="img" aria-label="slot_mapping 虚拟到物理槽位翻译"></svg>`)}
    <div class="inst-console lp-console-row">
      <p class="lp-console-caption" data-caption aria-live="polite"></p>
      <span class="inst-micro-note">示例使用 block_size = 256 · block_table = [P#3, P#7]</span>
    </div>
    <div class="inst-foot">
      <span class="inst-honesty">公式严格取自 <code>model_runner.py:151-181</code> 与 <code>attention.py:17-30</code>（<code>store_kvcache_kernel[(N,)]</code>，每 program 写 1 个 token）。</span>
      <span class="inst-foot-links"><a href="#/source/nanovllm/layers/attention.py?line=17">attention.py:17 ↗</a></span>
    </div>
  </div>`;

  const svg = container.querySelector('[data-plate-svg]');
  const captionEl = container.querySelector('[data-caption]');
  const pulseBtn = container.querySelector('[data-pulse-toggle]');
  const runner = createPulseRunner(() => svg, () => paused);

  function draw() {
    const W = 1200, H = 375;
    let rows = [];
    let attnCall = '';
    if (kind === 'prefill') {
      rows = [
        { q: 'tok[0]',   blk: 'P#3', off: 0,   slot: 768,  st: 'ok' },
        { q: 'tok[255]', blk: 'P#3', off: 255, slot: 1023, st: 'ok' },
        { q: 'tok[256]', blk: 'P#7', off: 0,   slot: 1792, st: 'accent' },
        { q: 'tok[299]', blk: 'P#7', off: 43,  slot: 1835, st: 'accent' },
      ];
      attnCall = 'flash_attn_varlen_func(q, k, v, cu_q=[0,300], cu_k=[0,300], block_table=None)';
    } else if (kind === 'prefill_hit') {
      rows = [
        { q: 'tok[0..255]', blk: 'P#3', off: '已缓存', slot: '跳过计算', st: 'skip' },
        { q: 'tok[256]',    blk: 'P#7', off: 0,       slot: 1792,      st: 'ok' },
        { q: 'tok[257]',    blk: 'P#7', off: 1,       slot: 1793,      st: 'ok' },
        { q: 'tok[299]',    blk: 'P#7', off: 43,      slot: 1835,      st: 'ok' },
      ];
      attnCall = 'cu_k(300) > cu_q(44) ⇒ flash_attn_varlen_func(q, k_cache, v_cache, block_table=[[3,7]])';
    } else {
      rows = [
        { q: 'Seq0 last (pos 300)', blk: 'P#7', off: 44, slot: 1836, st: 'ok' },
        { q: 'Seq1 last (pos 512)', blk: 'P#9', off: 0,  slot: 2304, st: 'accent' },
        { q: 'Pad 槽 #2 (bs→4)',    blk: '—',   off: '—',slot: -1,   st: 'pad' },
        { q: 'Pad 槽 #3 (bs→4)',    blk: '—',   off: '—',slot: -1,   st: 'pad' },
      ];
      attnCall = 'flash_attn_with_kvcache(q.unsqueeze(1), k_cache, v_cache, cache_seqlens, block_table)';
    }

    const rowSvg = rows.map((r, i) => {
      const y = 98 + i * 50;
      const isPad = r.st === 'pad', isSkip = r.st === 'skip';
      const tone = isPad ? 'warm' : isSkip ? 'muted' : r.st;
      return `<rect x="44" y="${y}" width="218" height="38" rx="2" class="${isPad ? 'lp-die-warm' : isSkip ? 'lp-die-muted' : `lp-die-${r.st}`}" />
        <text x="153" y="${y + 23}" text-anchor="middle" class="inst-col-title" style="font-size:9px">${r.q}</text>
        <path d="M 262 ${y + 19} L 340 ${y + 19}" fill="none" stroke="var(--${tone === 'accent' ? 'accent' : tone === 'ok' ? 'accent-ok' : tone === 'warm' ? 'accent-warm' : 'muted-soft'})" stroke-width="1.5" marker-end="url(#${uid}-arr-${tone})" ${!isSkip && !isPad ? `data-pulse="${tone}" data-p-speed="0.65" data-p-r="2.2"` : ''} />
        <rect x="344" y="${y}" width="248" height="38" rx="2" fill="var(--surface)" stroke="var(--rule-strong)" />
        <text x="468" y="${y + 23}" text-anchor="middle" class="inst-micro-muted" style="font-size:8.4px">${isPad ? 'fill_(-1) 静态图填充' : isSkip ? 'num_cached_tokens=256 跳过' : `${r.blk} × 256 + ${r.off}`}</text>
        <path d="M 592 ${y + 19} L 670 ${y + 19}" fill="none" stroke="var(--${tone === 'accent' ? 'accent' : tone === 'ok' ? 'accent-ok' : tone === 'warm' ? 'accent-warm' : 'muted-soft'})" stroke-width="1.5" marker-end="url(#${uid}-arr-${tone})" ${!isSkip && !isPad ? `data-pulse="${tone}" data-p-speed="0.65" data-p-r="2.2" data-p-phase="0.45"` : ''} />
        <rect x="674" y="${y}" width="180" height="38" rx="2" class="${isPad ? 'lp-die-warm' : isSkip ? 'lp-die-muted' : 'lp-die-ok'}" />
        <text x="764" y="${y + 23}" text-anchor="middle" class="${isPad ? 'inst-micro-warm-bold' : isSkip ? 'inst-micro-muted' : 'inst-micro-ok-bold'}" style="font-size:9px">slot = ${r.slot}</text>
        <path d="M 854 ${y + 19} L 916 ${y + 19}" fill="none" stroke="var(--${isPad ? 'accent-warm' : isSkip ? 'muted-soft' : 'accent-ok'})" stroke-width="1.4" stroke-dasharray="${isPad || isSkip ? '2 2' : 'none'}" />
        <rect x="920" y="${y}" width="236" height="38" rx="2" ${isPad ? `fill="url(#${uid}-hatch-warm)" stroke="var(--accent-warm)"` : isSkip ? `fill="url(#${uid}-hatch)" stroke="var(--rule)"` : `class="lp-die-ok"`} />
        <text x="1038" y="${y + 23}" text-anchor="middle" class="${isPad ? 'inst-micro-warm-bold' : isSkip ? 'inst-micro-muted' : 'inst-micro-ok-bold'}" style="font-size:8.1px">${isPad ? 'if slot == -1: return (安全跳过)' : isSkip ? '直接复用 k_cache[P#3]' : `tl.store(cache + ${r.slot}·D)`}</text>`;
    }).join('');

    svg.innerHTML = `${plateDefs(uid)}
      ${plateChrome(uid, W, H, 'FIG. L05', 'SLOT_MAPPING FORMULA & TRITON STORE_KVCACHE_KERNEL', { rightTag: 'slot = block_id × 256 + offset' })}
      <text x="44" y="76" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">01 输入 Token (pid)</text>
      <text x="344" y="76" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">02 查 block_table 算物理偏移</text>
      <text x="674" y="76" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">03 slot_mapping[pid]</text>
      <text x="920" y="76" class="inst-micro-accent" style="font-size:8.6px;font-weight:700">04 Triton Kernel 动作</text>
      ${rowSvg}
      <rect x="44" y="302" width="1112" height="30" rx="2" fill="var(--surface-subtle)" stroke="var(--accent-border)" />
      <text x="60" y="321" class="inst-micro-accent" style="font-size:8.2px;font-weight:700">下游注意力调用：${esc(attnCall)}</text>
      <line x1="34" y1="344" x2="1166" y2="344" stroke="var(--rule)" stroke-dasharray="2 3" />
      <text x="34" y="361" class="inst-micro-muted" style="font-size:8.1px">关键细节：6D KV Cache 张量在 Triton 中视作扁平二维 [total_slots, D]（D = num_kv_heads × head_dim），一次向量化 tl.store 写满单 token！</text>`;

    captionEl.innerHTML = kind === 'prefill_hit'
      ? '<strong>前缀命中切换：</strong>当 <code>cu_seqlens_k[-1] &gt; cu_seqlens_q[-1]</code> 时，<code>prepare_prefill</code> 附带 <code>block_tables</code>，<code>Attention</code> 把 <code>k, v</code> 指针切换为整个 <code>k_cache, v_cache</code> 读取历史块！'
      : kind === 'decode'
        ? '<strong>CUDA Graph 防护：</strong><code>slot == -1</code> 时 Triton 线程块立即 <code>return</code>，避免静态图 padding 槽覆盖 <code>P#0</code> 的真实 KV！'
        : '<strong>冷启动 Prefill：</strong>无前缀命中时 <code>block_table=None</code>，直接对紧致 <code>k, v</code> 张量运行 <code>flash_attn_varlen_func</code>，同时异步写入 <code>k_cache</code>。';
    container.querySelectorAll('[data-sm-k]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.smK === kind)));
    runner.sync();
  }

  const onClick = e => {
    const k = e.target.closest('[data-sm-k]');
    if (k) { kind = k.dataset.smK; draw(); return; }
    if (e.target.closest('[data-pulse-toggle]')) { paused = !paused; pulseBtn.setAttribute('aria-pressed', String(paused)); pulseBtn.textContent = paused ? '▷ 脉冲' : 'Ⅱ 脉冲'; runner.refreshPause(); }
  };
  container.addEventListener('click', onClick);
  draw();
  return () => { runner.destroy(); container.removeEventListener('click', onClick); };
}

export function mountLab(root, id) {
  if (!root) return () => {};
  if (id === 'seq-lifecycle') return mountSeqLifecycleLab(root);
  if (id === 'block-prefix') return mountBlockPrefixLab(root);
  if (id === 'scheduler-cb') return mountSchedulerCbLab(root);
  if (id === 'shm-tp-ipc') return mountShmTpIpcLab(root);
  if (id === 'slot-mapping') return mountSlotMappingLab(root);
  if (id === 'cuda-graph') return mountCudaGraphLab(root);
  if (id === 'tp-linear') return mountTpLinearLab(root);
  if (id === 'gumbel-sampler') return mountGumbelSamplerLab(root);
  if (id === 'kv-budget') return mountKvBudgetLab(root);
  return mountSeqLifecycleLab(root);
}

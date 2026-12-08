import hljs from 'highlight.js/lib/common';
import content from './content.json';

const base = import.meta.env.BASE_URL;
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function parseSourceRoute(hash) {
  const raw = hash.replace(/^#\/source\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const filePath = decodeURIComponent(pathPart || '').replace(/^\/+/, '');
  const params = new URLSearchParams(queryPart || '');
  const line = Number(params.get('line')) || 0;
  return { filePath, line };
}

export function sourceIndexMarkup(icon) {
  const { sources = [], upstream } = content;
  const totalLines = sources.reduce((sum, s) => sum + s.lines, 0);
  const groupNames = ['all', ...new Set(sources.map(s => s.group))];
  const specs = [
    ['总代码量', `${totalLines.toLocaleString()} 行`],
    ['Python 文件', `${sources.length} 个`],
    ['KV 物理块', '256 tok / block'],
    ['前缀缓存', 'xxhash 链式'],
    ['张量并行', '1 – 8 GPU (NCCL)'],
    ['解码加速', 'CUDA Graph + compile'],
  ];
  return `<div class="page-wrap">
    <div class="page-intro">
      <span class="eyebrow">SOURCE BROWSER · MIT · UPSTREAM ${esc(upstream.commit)}</span>
      <h1>源码<span class="accent-text">浏览器。</span></h1>
      <p>完整收录 <code>${esc(upstream.repo)} @ ${esc(upstream.commit)}</code>（${esc(upstream.date)}）全部 <strong>${sources.length} 个 Python 文件、${totalLines.toLocaleString()} 行源码</strong>。点击任意文件带行号高亮阅读，支持 <code>?line=N</code> 精确跳转。</p>
    </div>

    <section class="spec-strip" aria-label="Nano-vLLM 核心规格">
      ${specs.map(([k, v]) => `<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}
    </section>

    <div class="source-toolbar">
      <div class="source-filters" role="group" aria-label="按模块筛选源码">
        ${groupNames.map(g => `<button type="button" data-src-group="${esc(g)}" aria-pressed="${g === 'all'}">${esc(g === 'all' ? `全部 (${sources.length})` : g)}</button>`).join('')}
      </div>
      <span class="source-count" id="source-count">${sources.length} 个文件</span>
    </div>

    <div class="source-list" id="source-list">
      ${sources.map(s => `<div class="source-row" data-group="${esc(s.group)}">
        <a class="source-row-main" href="#/source/${encodeURI(s.path)}">
          <div class="source-row-top">
            <code class="source-path">${esc(s.path)}</code>
            <span class="source-tag">${esc(s.group)}</span>
            <span class="source-lines">${s.lines} 行</span>
          </div>
          <p>${esc(s.role)}</p>
        </a>
        <a class="icon-button source-ext" href="${esc(s.upstreamUrl)}" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 打开 ${esc(s.path)}" title="在 GitHub 查看上游原文件">${icon('external')}</a>
      </div>`).join('')}
    </div>
  </div>`;
}

export function mountSourceIndex(root) {
  const buttons = [...root.querySelectorAll('[data-src-group]')];
  const rows = [...root.querySelectorAll('.source-row')];
  const countEl = root.querySelector('#source-count');
  const onClick = e => {
    const btn = e.target.closest('[data-src-group]');
    if (!btn) return;
    const g = btn.dataset.srcGroup;
    let visible = 0;
    rows.forEach(r => {
      const show = g === 'all' || r.dataset.group === g;
      r.hidden = !show;
      if (show) visible += 1;
    });
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    if (countEl) countEl.textContent = `${visible} 个文件`;
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

export function sourceFileMarkup(filePath, icon) {
  const meta = (content.sources || []).find(s => s.path === filePath);
  if (!meta) {
    return `<div class="page-wrap"><div class="page-intro"><h1>未找到源码文件</h1><p><code>${esc(filePath)}</code> 不在收录列表中。</p></div><a class="button primary" href="#/source">← 返回源码列表</a></div>`;
  }
  return `<div class="page-wrap">
    <div class="source-file-head">
      <div>
        <a href="#/source" class="back-link">← 全部 ${content.sources.length} 个 Python 文件</a>
        <h1><code>${esc(meta.path)}</code></h1>
        <p>${esc(meta.role)} · ${meta.lines} 行 · ${(meta.bytes / 1024).toFixed(1)} KB</p>
      </div>
      <div class="source-file-actions">
        <button type="button" class="button ghost" id="copy-src-btn">复制全文</button>
        <a class="button ghost" href="${esc(meta.upstreamUrl)}" target="_blank" rel="noopener noreferrer">上游 GitHub ${icon('external')}</a>
      </div>
    </div>
    <div class="source-viewer">
      <div class="code-meta">
        <span>PYTHON · ${esc(meta.group)} · MIT</span>
        <span>点击行号可高亮并复制定位链接</span>
      </div>
      <div class="code-table-wrap" id="src-code-wrap"><p class="source-loading">正在加载源码…</p></div>
    </div>
  </div>`;
}

export async function mountSourceFile(root, filePath, targetLine, isAlive) {
  const wrap = root.querySelector('#src-code-wrap');
  const copyBtn = root.querySelector('#copy-src-btn');
  if (!wrap) return () => {};
  let raw = '';
  try {
    const res = await fetch(`${base}source/${encodeURI(filePath)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = await res.text();
  } catch (err) {
    if (isAlive()) wrap.innerHTML = `<p class="source-loading">加载失败：${esc(err.message)}</p>`;
    return () => {};
  }
  if (!isAlive() || !wrap.isConnected) return () => {};

  const highlighted = hljs.highlight(raw, { language: 'python' }).value.split('\n');
  wrap.innerHTML = `<table class="code-table"><tbody>${highlighted.map((html, idx) => {
    const ln = idx + 1;
    return `<tr id="L${ln}" class="${ln === targetLine ? 'hl-line' : ''}"><td class="ln"><button type="button" data-ln="${ln}">${ln}</button></td><td class="lc">${html || ' '}</td></tr>`;
  }).join('')}</tbody></table>`;

  if (targetLine > 0) {
    const row = wrap.querySelector(`#L${targetLine}`);
    if (row) row.scrollIntoView({ block: 'center' });
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      copyBtn.textContent = '已复制 ✓';
      setTimeout(() => { if (copyBtn.isConnected) copyBtn.textContent = '复制全文'; }, 1400);
    } catch { copyBtn.textContent = '请手动复制'; }
  };
  const onLineClick = e => {
    const btn = e.target.closest('[data-ln]');
    if (!btn) return;
    const ln = Number(btn.dataset.ln);
    wrap.querySelectorAll('tr.hl-line').forEach(r => r.classList.remove('hl-line'));
    wrap.querySelector(`#L${ln}`)?.classList.add('hl-line');
    history.replaceState(null, '', `#/source/${encodeURI(filePath)}?line=${ln}`);
  };
  copyBtn?.addEventListener('click', onCopy);
  wrap.addEventListener('click', onLineClick);
  return () => {
    copyBtn?.removeEventListener('click', onCopy);
    wrap.removeEventListener('click', onLineClick);
  };
}

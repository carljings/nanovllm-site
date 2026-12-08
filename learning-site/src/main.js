// Nano-vLLM Learning Atlas V1.0 — Cobalt Blueprint Editorial Architecture
// Twin-star companion to MiniMind Learning Atlas (https://carljings.top/minimind/)
// 严格 CSP 兼容（零内联事件 / 零 eval），纯离线本地字体与资源。
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import content from './content.json';
import { experiments, labStages, mountLab } from './labs.js';
import { heroSceneMarkup, mountHeroScene } from './hero-scene.js';
import { mountPageMotion } from './page-motion.js';
import { themeControlsMarkup, mountThemeControls, currentTheme } from './theme.js';
import { mountInterfaceMotion } from './interface-motion.js';
import {
  parseSourceRoute,
  sourceIndexMarkup,
  mountSourceIndex,
  sourceFileMarkup,
  mountSourceFile,
} from './source-view.js';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/reader.css';
import './styles/interactive.css';

const base = import.meta.env.BASE_URL;
const esc = s => String(s ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const lessonMap = new Map(content.lessons.map(l => [l.id, l]));
const groupMap = new Map(content.groups.map(g => [g.id, g]));
const sourceSet = new Set((content.sources || []).map(s => s.path));
const orderedLessons = content.groups.flatMap(g => content.lessons.filter(l => l.group === g.id));
const firstLessonId = orderedLessons[0]?.id || 'c-01-1';
const navTo = id => `#/read/${id}`;

const icons = {
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  book: 'M4 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zm16 0h-3a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h2z',
  layers: 'm12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5',
  flask: 'M9 3h6m-5 0v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 6 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6 6 18',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
  external: 'M14 3h7v7m0-7L10 14M10 3H4v17h17v-6',
  check: 'm5 12 4 4L19 6',
  chevron: 'm8 5 7 7-7 7',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2',
  spark: 'M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z',
  trend: 'M3 17l5-9 5 4 8-7M3 20h18',
  gpu: 'M4 7h16v10H4zM8 10h8v4H8zM7 4v3m5-3v3m5-3v3M7 17v3m5-3v3m5-3v3',
  server: 'M3 5h18v5H3zm0 9h18v5H3zM7 7.5h.01M7 16.5h.01',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  star: 'm12 2.5 2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.45l-5.87 3.09 1.12-6.53L2.51 9.39l6.56-.95z',
  heart: 'M12 20.4s-7.5-4.6-9.5-9.1C1 7.9 3.2 4.5 6.8 4.5c2.1 0 3.7 1.1 5.2 2.9 1.5-1.8 3.1-2.9 5.2-2.9 3.6 0 5.8 3.4 4.3 6.8-2 4.5-9.5 9.1-9.5 9.1z',
};
const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.book}"/></svg>`;
const githubMark = (cls = '') =>
  `<svg class="icon icon-gh ${cls}" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.01-.02-1.99-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.05 11.05 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>`;

const OSS_REPO_URL = 'https://github.com/carljings/nanovllm-site';
const OSS_AUTHOR_URL = 'https://github.com/carljings';
const UPSTREAM_REPO_URL = 'https://github.com/GeeeekExplorer/nano-vllm';
const MINIMIND_SITE_URL = 'https://carljings.top/minimind/';

const labCount = experiments.length;
const srcCount = (content.sources || []).length;
const totalSrcLines = (content.sources || []).reduce((s, x) => s + (x.lines || 0), 0);
const totalCharsK = Math.round(content.lessons.reduce((s, l) => s + (l.chars || 0), 0) / 1000);
const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');

function ossSupportCardMarkup(variant = 'home') {
  const isReader = variant === 'reader';
  return `<aside class="oss-card has-reg-marks ${isReader ? 'is-reader' : 'is-home'}" aria-label="开源仓库与支持">
    <div class="oss-card-copy">
      <span class="oss-kicker">${githubMark()}OPEN SOURCE · MIT · <code>github.com/carljings/nanovllm-site</code></span>
      <h3>${isReader ? '读完这一节有收获？欢迎到 GitHub 点亮 Star ⭐ 支持开源' : `本站全部 ${content.lessons.length} 篇源码精讲与 ${labCount} 台交互仪器已完整开源`}</h3>
      <p>如果这份推理引擎手册帮你真正看懂了 vLLM 调度、前缀缓存、Triton 与 CUDA Graph，欢迎前往 <a href="${OSS_REPO_URL}" target="_blank" rel="noopener noreferrer">carljings/nanovllm-site</a> 点亮 <strong>Star ⭐</strong> 支持，并关注作者 <a href="${OSS_AUTHOR_URL}" target="_blank" rel="noopener noreferrer">@carljings</a>。致谢上游 <a href="${UPSTREAM_REPO_URL}" target="_blank" rel="noopener noreferrer">GeeeekExplorer/nano-vllm</a>（MIT）。</p>
    </div>
    <div class="oss-card-actions">
      <a class="button primary oss-star-btn" href="${OSS_REPO_URL}" target="_blank" rel="noopener noreferrer">${icon('star')}点亮 Star ⭐</a>
      <a class="button ghost oss-follow-btn" href="${OSS_AUTHOR_URL}" target="_blank" rel="noopener noreferrer">${icon('heart')}关注 @carljings</a>
    </div>
  </aside>`;
}

function twinStarBannerMarkup() {
  return `<aside class="twinstar-banner has-reg-marks" aria-label="双子星姊妹站 MiniMind">
    <div class="twinstar-copy">
      <span class="twinstar-kicker"><i></i>TWIN-STAR COMPANION · 训练 × 推理开源双子星</span>
      <h3>还没学大模型是怎么从零训出来的？去姊妹站 MiniMind</h3>
      <p><strong>Nano-vLLM</strong> 专注<strong>推理引擎侧</strong>（1,450 行看透 PagedAttention、SHM IPC、TP 与 CUDA Graph）；姊妹站 <strong>MiniMind 学习手册</strong> 专注<strong>训练全链路</strong>（分词、Transformer、Pretrain、SFT、LoRA、DPO/GRPO/GSPO、FlashAttention 与 3D 并行，Apache-2.0 开源）。</p>
    </div>
    <div class="twinstar-meta">
      <div><span>教程规模</span><strong>38 章 · ~310k 字</strong></div>
      <div><span>交互仪器</span><strong>23 台 SVG</strong></div>
    </div>
    <div class="twinstar-actions">
      <a class="button primary" href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer">前往 MiniMind 训练站 ${icon('external')}</a>
    </div>
  </aside>`;
}

let completed = new Set();
let lastLesson = firstLessonId;
try {
  const rawCompleted = JSON.parse(localStorage.getItem('nanovllm-completed') || '[]');
  for (const id of rawCompleted) {
    if (lessonMap.has(id)) completed.add(id);
  }
  const savedLast = localStorage.getItem('nanovllm-last') || '';
  if (lessonMap.has(savedLast)) lastLesson = savedLast;
} catch { /* 隐私模式仍可正常阅读 */ }

function persistCompleted() {
  try {
    localStorage.setItem('nanovllm-completed', JSON.stringify([...completed]));
  } catch {}
}

let cleanup = () => {};
let mermaidCounter = 0;
let renderVersion = 0;
let diagramRequest = 0;
let searchItems = [];
let searchActiveIdx = 0;

const root = document.querySelector('#app');
root.innerHTML = `<div class="app-shell">
  <div id="read-meter" aria-hidden="true"><i></i></div>
  <header class="masthead">
    <div class="masthead-inner">
      <div class="masthead-left">
        <button type="button" id="drawer-toggle" class="icon-button drawer-toggle" aria-label="打开章节目录" aria-expanded="false">${icon('menu')}</button>
        <a class="brand-mark" href="#/">
          <img src="${base}favicon.svg" alt="" width="28" height="28" />
          <span class="brand-title">Nano-vLLM</span>
          <span class="brand-sep" aria-hidden="true"></span>
          <span class="brand-edition">推理手册 · V1</span>
        </a>
      </div>
      <nav class="masthead-nav" id="masthead-nav" aria-label="主导航">
        <a href="#/" data-nav="home">目录</a>
        <a href="#/labs" data-nav="labs">实验室 <span class="nav-pill-count">${labCount}</span></a>
        <a href="#/source" data-nav="source">源码 <span class="nav-pill-count">${srcCount}</span></a>
        <a class="masthead-sister" href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer" title="训练 × 推理双子星姊妹站：MiniMind 训练全链路手册">↗ MiniMind</a>
      </nav>
      <div class="masthead-right" id="masthead-right">
        <button type="button" class="search-trigger" id="search-trigger" aria-label="全文搜索（${isMac ? '⌘K' : 'Ctrl+K'}）" aria-haspopup="dialog">
          ${icon('search')}<span>搜索章节、源码…</span><kbd>${isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <a class="masthead-github" href="${OSS_REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="前往 GitHub 开源仓库点亮 Star" title="GitHub 开源：carljings/nanovllm-site">${githubMark()}<span>开源 · Star</span></a>
      </div>
    </div>
  </header>
  <nav class="mobile-nav-bar" id="mobile-nav-bar" aria-label="移动端主导航">
    <a href="#/" data-nav="home">目录</a>
    <a href="${navTo(lastLesson)}" data-nav="read">阅读</a>
    <a href="#/labs" data-nav="labs">实验室 (${labCount})</a>
    <a href="#/source" data-nav="source">源码 (${srcCount})</a>
    <a href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer">↗ MiniMind</a>
    <a class="mobile-nav-oss" href="${OSS_REPO_URL}" target="_blank" rel="noopener noreferrer">★ 开源</a>
  </nav>
  <main id="content" tabindex="-1"></main>
  <footer class="site-footer">
    <div class="site-footer-inner">
      <span class="site-footer-meta">NANO-VLLM EDITION 1.0 · MIT · UPSTREAM ${esc(content.upstream?.commit || 'bb823b3')} · ${content.groups.length} PARTS / ${content.lessons.length} CHAPTERS · ${totalSrcLines.toLocaleString()} LINES</span>
      <div class="site-footer-links">
        <a href="${OSS_REPO_URL}" target="_blank" rel="noopener noreferrer" class="footer-oss-link">${githubMark()}开源 · Star</a>
        <a href="${OSS_AUTHOR_URL}" target="_blank" rel="noopener noreferrer">@carljings</a>
        <a href="${UPSTREAM_REPO_URL}" target="_blank" rel="noopener noreferrer">上游 nano-vllm</a>
        <a href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer">MiniMind 训练站 ${icon('external')}</a>
        <a href="${MINIMIND_SITE_URL}#/read/c-07-6" target="_blank" rel="noopener noreferrer">同类开源项目 ${icon('external')}</a>
        <a href="#/source">源码浏览器</a>
        <a href="https://carljings.top/nav/">carljings.top ${icon('external')}</a>
      </div>
    </div>
  </footer>
</div>

<div class="search-modal" id="search-modal" role="dialog" aria-modal="true" aria-label="站内全文搜索" hidden>
  <div class="search-dialog">
    <div class="search-head">
      ${icon('search')}
      <input id="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="搜索章节、类、算子、实验或源码（如 BlockManager、slot_mapping、CUDA Graph、qwen3.py）…" />
      <button type="button" class="search-esc" id="search-close" aria-label="关闭搜索">ESC</button>
    </div>
    <div class="search-results" id="search-results" role="listbox"></div>
    <div class="search-foot">
      <span><kbd>↑</kbd> <kbd>↓</kbd> 选择 · <kbd>↵</kbd> 跳转 · <kbd>ESC</kbd> 关闭</span>
      <span id="search-stat"></span>
    </div>
  </div>
</div>

<div class="lightbox-modal" id="lightbox-modal" role="dialog" aria-modal="true" aria-label="图片放大预览" hidden>
  <div class="lightbox-toolbar">
    <span id="lightbox-caption"></span>
    <div class="lightbox-actions">
      <a class="lightbox-btn" id="lightbox-open-raw" href="#" target="_blank" rel="noopener noreferrer">新窗口打开 ${icon('external')}</a>
      <button type="button" class="lightbox-btn" id="lightbox-close" aria-label="关闭预览">${icon('close')} 关闭</button>
    </div>
  </div>
  <div class="lightbox-frame" id="lightbox-frame">
    <img id="lightbox-img" src="" alt="" />
  </div>
</div>`;

const mastheadRight = document.querySelector('#masthead-right');
const githubBtn = mastheadRight.querySelector('.masthead-github');
githubBtn.insertAdjacentHTML('beforebegin', themeControlsMarkup());
mountThemeControls(mastheadRight);

function parseRoute() {
  const clean = location.hash.replace(/^#\/?/, '');
  const [head, ...rest] = clean.split('/');
  const type = head || 'home';
  const id = decodeURIComponent((rest[0] || '').split('?')[0]);
  return { type, id, raw: clean };
}

function updateActiveNav(type) {
  const key = type === 'lab' ? 'labs' : type;
  document.querySelectorAll('[data-nav]').forEach(a => {
    const active = a.dataset.nav === key;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const mobileRead = document.querySelector('#mobile-nav-bar a[data-nav="read"]');
  if (mobileRead) mobileRead.href = navTo(lastLesson);
}

// ---- 6 Bespoke Miniature Blueprint Emblems (Parts 01–06) ----
function partSketch(id) {
  switch (id) {
    case 'overview':
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          ${[0, 1, 2, 3, 4].map(i => {
            const x = 14 + i * 52;
            const cls = i === 1 ? 'em-box-ac' : (i === 2 ? 'em-box-ok' : (i === 3 ? 'em-box-warm' : 'em-box-muted'));
            const lbl = ['LLM', 'Sched', 'Block', 'Run', 'Tok'][i];
            return `<rect x="${x}" y="16" width="40" height="22" rx="2" class="${cls}" />
              <text x="${x + 20}" y="30" text-anchor="middle" class="em-mono-muted">${lbl}</text>
              ${i < 4 ? `<line x1="${x + 40}" y1="27" x2="${x + 52}" y2="27" class="em-line-ac" />` : ''}`;
          }).join('')}
          <path d="M242 16 Q242 6, 138 6 Q34 6, 34 16" class="em-line-ok" stroke-dasharray="3 2" opacity="0.7" />
        </svg>
      </div>`;
    case 'scheduler':
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          <rect x="14" y="15" width="56" height="24" rx="2" class="em-box-ok" />
          <text x="42" y="30" text-anchor="middle" class="em-mono-ok">H0 ref=2</text>
          <path d="M70 22 C100 22, 108 14, 136 14" class="em-line-ac" />
          <path d="M70 32 C100 32, 108 40, 136 40" class="em-line-ok" />
          <rect x="136" y="6" width="38" height="16" rx="2" class="em-box-ac" /><text x="155" y="17" text-anchor="middle" class="em-mono-ac">B3</text>
          <rect x="180" y="6" width="38" height="16" rx="2" class="em-box-warm" /><text x="199" y="17" text-anchor="middle" class="em-mono-warm">B7</text>
          <rect x="136" y="32" width="38" height="16" rx="2" class="em-box-ok" /><text x="155" y="43" text-anchor="middle" class="em-mono-ok">B4</text>
          <text x="246" y="30" text-anchor="middle" class="em-mono-muted">256 tok</text>
        </svg>
      </div>`;
    case 'runner':
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          <rect x="14" y="10" width="54" height="34" rx="2" class="em-box-ac" />
          <text x="41" y="25" text-anchor="middle" class="em-mono-ac">Rank 0</text>
          <text x="41" y="37" text-anchor="middle" class="em-mono-muted">1 MiB</text>
          <path d="M68 20 L102 15 M68 27 L102 27 M68 34 L102 39" class="em-line-ok" />
          <rect x="102" y="8" width="44" height="12" rx="1.5" class="em-box-muted" /><text x="124" y="17" text-anchor="middle" class="em-mono-muted">SHM</text>
          <rect x="102" y="21" width="44" height="12" rx="1.5" class="em-box-muted" /><text x="124" y="30" text-anchor="middle" class="em-mono-muted">Evt</text>
          <rect x="102" y="34" width="44" height="12" rx="1.5" class="em-box-muted" /><text x="124" y="43" text-anchor="middle" class="em-mono-muted">NCCL</text>
          <rect x="170" y="10" width="96" height="34" rx="2" class="em-box-warm" />
          ${[0, 1, 2, 3, 4].map(i => `<rect x="${178 + i * 16}" y="${17 + i * 2}" width="12" height="${20 - i * 2}" rx="1" class="${i === 0 ? 'em-box-ac' : 'em-box-ok'}" />`).join('')}
        </svg>
      </div>`;
    case 'kernels':
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          <rect x="16" y="10" width="38" height="34" rx="2" class="em-box-ac" />
          <line x1="35" y1="10" x2="35" y2="44" class="em-line-warm" stroke-dasharray="2 2" />
          <text x="35" y="51" text-anchor="middle" class="em-mono-muted">Col</text>
          <line x1="54" y1="27" x2="78" y2="27" class="em-line-ac" />
          <rect x="78" y="17" width="42" height="20" rx="2" class="em-box-ok" />
          <text x="99" y="30" text-anchor="middle" class="em-mono-ok">SiLU</text>
          <line x1="120" y1="27" x2="144" y2="27" class="em-line-ok" />
          <rect x="144" y="10" width="38" height="34" rx="2" class="em-box-warm" />
          <line x1="144" y1="27" x2="182" y2="27" class="em-line-ac" stroke-dasharray="2 2" />
          <text x="163" y="51" text-anchor="middle" class="em-mono-muted">Row</text>
          <path d="M182 27 L208 27" class="em-line-warm" />
          <rect x="208" y="14" width="56" height="26" rx="2" class="em-box-ink" />
          <text x="236" y="30" text-anchor="middle" class="em-mono-ac">1× AR</text>
        </svg>
      </div>`;
    case 'model':
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          <rect x="16" y="10" width="52" height="10" rx="1.5" class="em-box-ac" />
          <rect x="16" y="22" width="52" height="10" rx="1.5" class="em-box-ok" />
          <rect x="16" y="34" width="52" height="10" rx="1.5" class="em-box-warm" />
          <path d="M68 15 L108 27 M68 27 L108 27 M68 39 L108 27" class="em-line-ac" />
          <rect x="108" y="14" width="58" height="26" rx="2" class="em-box-ac" />
          <text x="137" y="30" text-anchor="middle" class="em-mono-ac">qkv_proj</text>
          <path d="M166 27 L194 27" class="em-line-ok" />
          ${[28, 18, 36, 12].map((h, i) => `<rect x="${198 + i * 16}" y="${44 - h}" width="11" height="${h}" rx="1.5" class="${i === 2 ? 'em-box-ok' : 'em-box-muted'}" />`).join('')}
        </svg>
      </div>`;
    default:
      return `<div class="course-art" aria-hidden="true">
        <svg viewBox="0 0 280 54" width="280" height="54">
          <rect x="18" y="11" width="166" height="13" rx="2" class="em-box-muted" />
          <text x="192" y="21" class="em-mono-muted">1,361.8</text>
          <rect x="18" y="30" width="176" height="13" rx="2" class="em-box-ok" />
          <text x="202" y="40" class="em-mono-ok">1,434.1 (+5.3%)</text>
          <line x1="18" y1="6" x2="18" y2="48" class="em-line-ac" />
        </svg>
      </div>`;
  }
}

// ---- Home View ----
function homeMarkup() {
  const resumeLesson = lessonMap.get(lastLesson) || orderedLessons[0];
  const hasResume = completed.size > 0 || (resumeLesson && resumeLesson.id !== firstLessonId);
  const spotlightIds = new Set(['block-prefix', 'cuda-graph', 'kv-budget']);
  const compactLabs = experiments.filter(x => !spotlightIds.has(x.id));

  return `<section class="hero-broadsheet">
    <div class="hero-masthead-row">
      <div class="hero-copy">
        <span class="hero-issue"><i aria-hidden="true"></i>EDITION 1.0 · ${content.groups.length} PARTS · ${content.lessons.length} CHAPTERS · ${labCount} LABS · ${totalSrcLines.toLocaleString()} LINES · UPSTREAM ${esc(content.upstream?.commit || 'bb823b3')}</span>
        <h1>从 <span class="token-type" tabindex="0" title="Nano-vLLM 极简推理引擎 · 21 个 Python 文件 · 256-tok KV Block · MIT"><span class="tt-piece"><b>v</b><sub>21py</sub></span><span class="tt-piece"><b>LL</b><sub>256</sub></span><span class="tt-piece"><b>M</b><sub>MIT</sub></span></span> 源码出发，<br/>1,450 行看透推理引擎。</h1>
      </div>
      <div class="hero-aside">
        <p class="hero-lead">基于开源 <strong>GeeeekExplorer/nano-vllm</strong>（MIT · ${srcCount} 个 Python 文件）逐行精讲：从 <code>Sequence</code> 状态机、xxhash 前缀缓存与 Continuous Batching，到 SharedMemory 多卡 IPC、Triton KV Kernel、逆序 CUDA Graph 内存池、张量并行与 8 道 LLM Infra 手撕题。</p>
        <div class="hero-actions">
          <a class="button primary" href="${navTo(resumeLesson.id)}">${icon('book')}${hasResume ? `继续阅读 §${esc(resumeLesson.number)}` : '开始阅读 §1.1'} ${icon('arrow')}</a>
          <a class="button ghost" href="#/labs">${icon('flask')}${labCount} 台交互仪器</a>
          <a class="button ghost" href="#/source">${icon('code')}${srcCount} 个源码</a>
        </div>
        <div class="hero-metrics-inline" aria-label="手册规模概览">
          <span><strong>${content.lessons.length}</strong> 精编章节 (~${totalCharsK}k 字)</span>
          <i>·</i>
          <span><strong>${labCount}</strong> 交互实验</span>
          <i>·</i>
          <span><strong>${totalSrcLines.toLocaleString()}</strong> 行真实源码</span>
          <i>·</i>
          <span><strong>${completed.size}/${content.lessons.length}</strong> 已读</span>
        </div>
      </div>
    </div>

    <div class="hero-instrument" id="nv-hero">${heroSceneMarkup()}</div>
  </section>

  <nav class="pipeline-ribbon" aria-label="六篇全链路快速导航">
    ${content.groups.map(g => {
      const first = content.lessons.find(l => l.group === g.id);
      return `<a class="pipe-node" href="${navTo(first.id)}">
        <span>${esc(g.number)}</span>
        <div><strong>${esc(g.short)}</strong><small>Part ${esc(g.roman)} · ${content.lessons.filter(l => l.group === g.id).length} 节</small></div>
      </a>`;
    }).join('')}
  </nav>

  <section class="home-section">
    <div class="section-heading">
      <div class="section-heading-left">
        <span class="eyebrow">CURRICULUM SPECIMENS · FIG. 02 – 07</span>
        <h2>六大篇逐行源码精讲</h2>
        <p>由外到内拆解 ${srcCount} 个 Python 文件（共 ${totalSrcLines.toLocaleString()} 行），每节配套真实行号跳转、Mermaid 拓扑图与正文直嵌交互仪器。</p>
      </div>
      <a class="text-button" href="${navTo(firstLessonId)}">从 §1.1 开始 ${icon('arrow')}</a>
    </div>
    <div class="course-grid">
      ${content.groups.map((g, gIdx) => {
        const ls = content.lessons.filter(l => l.group === g.id);
        const doneCount = ls.filter(l => completed.has(l.id)).length;
        const pct = ls.length ? Math.round((doneCount / ls.length) * 100) : 0;
        const totalMin = ls.reduce((s, l) => s + (l.minutes || 5), 0);
        const figNo = `FIG. ${String(gIdx + 2).padStart(2, '0')}`;
        return `<article class="course-card course-${esc(g.id)}">
          <div class="course-top-row">
            <span class="course-number">${figNo} · PART ${esc(g.roman)}</span>
            <span class="course-count-chip ${doneCount === ls.length && ls.length ? 'is-done' : ''}">${doneCount > 0 ? `${doneCount}/${ls.length} 已读` : `${ls.length} 节 · ~${totalMin}m`}</span>
          </div>
          <div class="course-title-band">
            <span class="course-numeral" aria-hidden="true">${esc(g.number)}</span>
            <div class="course-info">
              <h3><a href="${navTo(ls[0].id)}">${esc(g.title)}</a></h3>
              <p>${esc(g.description)}</p>
            </div>
          </div>
          ${partSketch(g.id)}
          <ul class="course-chapters">
            ${ls.map(l => {
              const pLab = l.lab ? experiments.find(x => x.id === l.lab) : null;
              return `<li><a class="ch-main-link" href="${navTo(l.id)}"><span class="ch-num">§${esc(l.number)}</span><span class="ch-title">${esc(l.title)}</span><i class="ch-dot ${completed.has(l.id) ? 'is-done' : ''}" aria-hidden="true"></i></a>${pLab ? `<a class="ch-lab-pill" href="#/lab/${pLab.id}" title="直达配套实验：Lab ${esc(pLab.no)} · ${esc(pLab.short)}">L${esc(pLab.no)}</a>` : ''}</li>`;
            }).join('')}
          </ul>
          <div class="course-progress-track" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <a class="course-bottom" href="${navTo(ls[0].id)}"><span>进入第 ${esc(g.number)} 篇</span>${icon('arrow')}</a>
        </article>`;
      }).join('')}
    </div>
  </section>

  <section class="home-section">
    <div class="section-heading">
      <div class="section-heading-left">
        <span class="eyebrow">INTERACTIVE WORKBENCHES · ${labCount} BLUEPRINT LABS</span>
        <h2>让推理调度与 GPU 显存真正动起来</h2>
        <p>全部 9 台钴蓝铜版 SVG 仪器均在浏览器本地实时演算，常数严格对齐 <code>nano-vllm @ bb823b3</code>（<code>block_size = 256</code>）。</p>
      </div>
      <a class="text-button" href="#/labs">全部 ${labCount} 台仪器 ${icon('arrow')}</a>
    </div>
    <div class="spotlight-grid">
      <a href="#/lab/block-prefix" class="spotlight-lab">
        <div class="spotlight-head"><span>${icon('server')}LAB 02 · PREFIX CACHE</span>${icon('arrow')}</div>
        <div class="spot-visual spot-q4" aria-hidden="true">
          ${Array.from({ length: 24 }, (_, i) => `<i class="${i < 8 ? 'on' : (i === 10 || i === 11 || i === 16 ? 'qsa' : '')}"></i>`).join('')}
          <b class="spot-line">xxhash64 · 256 tok</b>
        </div>
        <h3>BlockManager 前缀缓存与 LRU 复活</h3>
        <p>模拟多请求共享 256-tok 物理块，亲手触发链式哈希命中、<code>ref_count</code> 增减与 0 引用原地复活。</p>
        <span class="spot-cta">打开分页缓存工作台 ${icon('arrow')}</span>
      </a>
      <a href="#/lab/cuda-graph" class="spotlight-lab">
        <div class="spotlight-head"><span>${icon('gpu')}LAB 06 · CUDA GRAPH</span>${icon('arrow')}</div>
        <div class="spot-visual spot-rl" aria-hidden="true">
          ${[92, 78, 64, 50, 38, 28, 18].map((h, i) => `<i class="${i < 4 ? 'pos' : 'neg'}" style="--h:${h}%"></i>`).join('')}
          <b class="spot-line">reversed() · 36 桶</b>
        </div>
        <h3>CUDA Graph 捕获桶与回放加速仪</h3>
        <p>拖动实时 <code>batch_size</code>，观察向上对齐 <code>[1,2,4,8,16..512]</code> 桶、逆序内存池复用与 <code>-1</code> 槽位防护。</p>
        <span class="spot-cta">打开图捕获工作台 ${icon('arrow')}</span>
      </a>
      <a href="#/lab/kv-budget" class="spotlight-lab">
        <div class="spotlight-head"><span>${icon('trend')}LAB 09 · BENCHMARK</span>${icon('arrow')}</div>
        <div class="spot-visual spot-fr" aria-hidden="true">
          <svg viewBox="0 0 220 52">
            <rect x="14" y="13" width="132" height="10" rx="2" class="sf-open" />
            <rect x="14" y="29" width="144" height="10" rx="2" class="sf-hi" />
            <line x1="14" y1="7" x2="14" y2="45" stroke="currentColor" opacity="0.35" />
          </svg>
          <b class="spot-line">+5.3% tok/s</b>
        </div>
        <h3>KV 显存探测与吞吐对照仪</h3>
        <p>复现 <code>allocate_kv_cache()</code> 的 <code>+ current</code> 防重复扣减公式，对照 RTX 4070 官方压测成绩。</p>
        <span class="spot-cta">打开显存基准工作台 ${icon('arrow')}</span>
      </a>
    </div>
    <div class="quick-labs-grid">
      ${compactLabs.map(e => `<a class="quick-lab-card" href="#/lab/${e.id}">
        <span class="quick-lab-no">${esc(e.no)}</span>
        <div>
          <h4>${esc(e.short)}</h4>
          <p>${esc(e.description)}</p>
        </div>
        <span class="quick-lab-arrow">${icon('arrow')}</span>
      </a>`).join('')}
    </div>
  </section>

  <section class="home-section">
    <div class="colab-banner has-reg-marks">
      <div class="colab-banner-main">
        <span class="colab-badge">FIG. 08 · OFFICIAL BENCH.PY · RTX 4070 LAPTOP 8GB</span>
        <h3>Qwen3-0.6B 256 并发实测：比官方 vLLM 快 5.3%</h3>
        <p>上游 <code>bench.py</code> 随机生成 256 条 100–1024 输入/输出序列（共 <code>133,966</code> 输出 token），Nano-vLLM 凭极简 Python 调度开销以 <strong>93.41s</strong> 领先 vLLM 的 <strong>98.37s</strong>。</p>
      </div>
      <div class="colab-banner-stats">
        <div><span>Nano-vLLM</span><strong>1,434.1 tok/s</strong></div>
        <div><span>官方 vLLM</span><strong>1,361.8 tok/s</strong></div>
        <div><span>吞吐优势</span><strong>+5.3%</strong></div>
      </div>
      <a class="button primary" href="#/read/c-06-1">剖析原因 §6.1 ${icon('arrow')}</a>
    </div>
  </section>

  <section class="home-section">
    ${twinStarBannerMarkup()}
  </section>

  <section class="home-section home-oss-section">
    ${ossSupportCardMarkup('home')}
  </section>`;
}

// ---- 9 Bespoke Miniature Lab Emblems ----
function labEmblem(id) {
  switch (id) {
    case 'seq-lifecycle':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="3" y="9" width="20" height="11" rx="1.5" class="em-box-w" />
        <rect x="34" y="9" width="20" height="11" rx="1.5" class="em-fill-a" />
        <rect x="65" y="9" width="20" height="11" rx="1.5" class="em-fill-ok" />
        <path d="M23 14.5 L34 14.5 M54 14.5 L65 14.5" class="em-line" fill="none" />
        <path d="M44 20 C44 27, 13 27, 13 20" class="em-line-w" stroke-dasharray="2.5 1.5" fill="none" />
      </svg>`;
    case 'block-prefix':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="3" y="5" width="16" height="7" rx="1" class="em-fill-a" />
        <rect x="3" y="18" width="16" height="7" rx="1" class="em-fill-w" />
        <path d="M19 8.5 C32 8.5,34 6,46 6 M19 21.5 C32 21.5,34 6,46 6 M19 8.5 C32 8.5,34 15,46 15 M19 21.5 C32 21.5,34 24,46 24" class="em-line-ok" fill="none" />
        ${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${46 + c * 13}" y="${3 + r * 9}" width="10" height="6.5" rx="1" class="${r === 0 && c === 0 ? 'em-fill-ok' : (r === 1 && c === 0) ? 'em-fill-a' : (r === 2 && c === 0) ? 'em-fill-w' : 'em-box'}" />`).join('')).join('')}
      </svg>`;
    case 'scheduler-cb':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="4" y="4" width="18" height="6" rx="1" class="em-fill-a" />
        <rect x="4" y="12" width="18" height="6" rx="1" class="em-fill-a" opacity="0.6" />
        <rect x="4" y="20" width="18" height="6" rx="1" class="em-box" />
        <path d="M22 7 L38 7 M22 15 L38 15" class="em-line" fill="none" />
        <rect x="38" y="4" width="44" height="6" rx="1" class="em-fill-ok" />
        <rect x="38" y="12" width="32" height="6" rx="1" class="em-fill-ok" opacity="0.7" />
        <rect x="38" y="20" width="22" height="6" rx="1" class="em-fill-w" />
        <path d="M38 23 L22 23" class="em-line-w" stroke-dasharray="2 1.5" fill="none" />
      </svg>`;
    case 'shm-tp-ipc':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="4" y="6" width="20" height="18" rx="1.5" class="em-fill-a" />
        <rect x="34" y="10" width="18" height="10" rx="1" class="em-box-w" />
        <path d="M24 15 L34 15 M52 15 L64 7 M52 15 L64 15 M52 15 L64 23" class="em-line-ok" fill="none" />
        <rect x="64" y="3.5" width="19" height="6.5" rx="1" class="em-box" />
        <rect x="64" y="11.7" width="19" height="6.5" rx="1" class="em-box" />
        <rect x="64" y="20" width="19" height="6.5" rx="1" class="em-box" />
      </svg>`;
    case 'slot-mapping':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        ${[0, 1, 2, 3].map(i => `<rect x="${4 + i * 18}" y="4" width="14" height="7" rx="1" class="${i === 3 ? 'em-box-w' : 'em-fill-a'}" />`).join('')}
        <path d="M11 11 L29 19 M29 11 L65 19 M47 11 L11 19" class="em-line-ok" fill="none" />
        ${[0, 1, 2, 3].map(i => `<rect x="${4 + i * 18}" y="19" width="14" height="7" rx="1" class="${i === 2 ? 'em-box' : 'em-fill-ok'}" />`).join('')}
      </svg>`;
    case 'cuda-graph':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        ${[22, 18, 14, 10, 7].map((h, i) => `<rect x="${6 + i * 11}" y="${26 - h}" width="8" height="${h}" rx="1" class="${i === 0 ? 'em-fill-a' : 'em-fill-ok'}" opacity="${1 - i * 0.14}" />`).join('')}
        <path d="M62 22 L62 8 L83 8" class="em-line-w" stroke-dasharray="2 1.5" fill="none" />
        <rect x="66" y="13" width="17" height="10" rx="1.5" class="em-fill-w" />
      </svg>`;
    case 'tp-linear':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="4" y="5" width="18" height="20" rx="1" class="em-box" />
        <line x1="13" y1="5" x2="13" y2="25" class="em-line-w" stroke-dasharray="2 1.5" />
        <rect x="30" y="9" width="14" height="12" rx="1" class="em-fill-ok" />
        <rect x="52" y="5" width="18" height="20" rx="1" class="em-box" />
        <line x1="52" y1="15" x2="70" y2="15" class="em-line" stroke-dasharray="2 1.5" />
        <path d="M22 15 L30 15 M44 15 L52 15 M70 15 L79 15" class="em-line" fill="none" />
        <circle cx="81" cy="15" r="3" class="em-dot-w" />
      </svg>`;
    case 'gumbel-sampler':
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        ${[14, 22, 10, 17, 7].map((h, i) => `<rect x="${6 + i * 10}" y="${26 - h}" width="7" height="${h}" rx="1" class="${i === 1 ? 'em-fill-a' : 'em-muted'}" opacity="${i === 1 ? 1 : 0.4}" />`).join('')}
        <path d="M58 15 L68 15" class="em-line-ok" fill="none" />
        <rect x="70" y="5" width="12" height="21" rx="1.5" class="em-fill-ok" />
      </svg>`;
    default:
      return `<svg class="lab-emblem" viewBox="0 0 88 30" aria-hidden="true">
        <rect x="6" y="6" width="52" height="7" rx="1" class="em-fill-a" />
        <rect x="6" y="17" width="60" height="7" rx="1" class="em-fill-ok" />
        <line x1="72" y1="4" x2="72" y2="26" class="em-line-w" stroke-dasharray="2 1.5" />
      </svg>`;
  }
}

function labIndexMarkup() {
  return `<div class="page-wrap">
    <div class="page-intro lp-page-intro">
      <span class="eyebrow">INTERACTIVE LABS / ${labCount} BLUEPRINT INSTRUMENTS · ${labStages.length} STAGES</span>
      <h1>交互<span class="accent-text">实验室。</span></h1>
      <p>${labCount} 台无边框钴蓝铜版 SVG 交互仪器，按 <strong>Nano-vLLM 源码层级</strong> 分为 ${labStages.length} 大阶段（3 × 3 完整矩阵，同时原位直嵌于对应章节正文）：调度分页、多卡执行与图捕获、并行算子与显存基准。</p>
      <div class="lab-stage-filters" role="group" aria-label="按源码阶段筛选">
        <button type="button" data-stage-filter="all" aria-pressed="true">全部 ${labCount} 台</button>
        ${labStages.map(st => {
          const cnt = experiments.filter(e => e.stage === st.id).length;
          return `<button type="button" data-stage-filter="${st.id}" aria-pressed="false">${st.roman} · ${esc(st.title)} (${cnt})</button>`;
        }).join('')}
      </div>
    </div>
    ${labStages.map(st => {
      const list = experiments.filter(e => e.stage === st.id);
      return `<section class="lab-stage-block" data-stage-block="${st.id}">
        <div class="lab-stage-head">
          <span class="lab-stage-roman">STAGE ${st.roman}</span>
          <h2>${esc(st.title)}</h2>
          <small>${esc(st.sub)} · ${list.length} 台</small>
        </div>
        <div class="lab-catalog">
          ${list.map(e => `<a href="#/lab/${e.id}" class="lab-catalog-card has-reg-marks">
            <div class="lab-card-top">
              <span class="lab-fig-tag">FIG. L${esc(e.no)}</span>
              ${labEmblem(e.id)}
            </div>
            <div class="lab-card-body">
              <span class="lab-serif-no">${esc(e.no)}</span>
              <div>
                <h3>${esc(e.title)}</h3>
                <p>${esc(e.description)}</p>
              </div>
            </div>
            <div class="lab-card-foot">
              <span class="lab-tech">${esc(e.tag)}</span>
              <span class="lab-open-link">进入仪器 ${icon('arrow')}</span>
            </div>
          </a>`).join('')}
        </div>
      </section>`;
    }).join('')}
    <p class="page-footnote">所有实验均在浏览器本地实时运行，常数严格对齐 <code>GeeeekExplorer/nano-vllm @ bb823b3</code>（MIT）；教学示意耗时均已明确标注。</p>
  </div>`;
}

function labPageMarkup(id) {
  const e = experiments.find(x => x.id === id);
  if (!e) return notFoundMarkup();
  const idx = experiments.indexOf(e);
  const prevExp = experiments[(idx - 1 + experiments.length) % experiments.length];
  const nextExp = experiments[(idx + 1) % experiments.length];
  const targetLesson = lessonMap.get(e.lesson);
  return `<div class="page-wrap">
    <div class="lp-single-head">
      <div class="lp-head-top">
        <a href="#/labs" class="back-link">← 全部 ${labCount} 台实验仪器</a>
        <span class="lp-fig-pill">FIG. L${esc(e.no)} · ${esc(e.tag)}</span>
      </div>
      <div class="lp-head-title-row">
        <span class="lp-head-numeral">${esc(e.no)}</span>
        <div>
          <h1>${esc(e.title)}</h1>
          <p>${esc(e.description)}</p>
        </div>
      </div>
      <nav class="lp-switcher" aria-label="切换实验室">
        ${experiments.map(item => `<a href="#/lab/${item.id}" class="${item.id === id ? 'is-active' : ''}" ${item.id === id ? 'aria-current="page"' : ''}><span>${esc(item.no)}</span>${esc(item.short)}</a>`).join('')}
      </nav>
    </div>
    <div id="active-lab"></div>
    <div class="lab-bottom-links">
      <a class="text-button" href="#/lab/${prevExp.id}">← 上一个：${esc(prevExp.short)}</a>
      <a class="button ghost" href="${navTo(e.lesson)}">${icon('book')}阅读对应章节${targetLesson ? ` §${esc(targetLesson.number)}` : ''}</a>
      <a class="text-button" href="#/lab/${nextExp.id}">下一个：${esc(nextExp.short)} ${icon('arrow')}</a>
    </div>
  </div>`;
}

// ---- Reader View (Distill 3-column + Inline Blueprint Lab Embeds) ----
function markdownToHTML(md) {
  const fixed = md
    .split('\n')
    .map(line => {
      const m = line.match(/^:::lab\s+([a-z0-9-]+)(?:\s*\|\s*(.+))?\s*$/i);
      if (m) {
        const lid = esc(m[1].trim());
        const cap = esc((m[2] || '').trim());
        return `\n<div class="inline-lab-slot" data-inline-lab="${lid}" data-inline-caption="${cap}"></div>\n`;
      }
      return line.startsWith('|') ? line.replace(/`[^`]+`/g, s => s.replace(/(?<!\\)\|/g, '\\|')) : line;
    })
    .join('\n');
  return DOMPurify.sanitize(marked.parse(fixed), {
    ADD_ATTR: ['target', 'rel', 'data-inline-lab', 'data-inline-caption'],
    FORBID_TAGS: ['style', 'iframe', 'script'],
  });
}

function renderSidebarNavMarkup(activeId) {
  const pct = content.lessons.length ? (completed.size / content.lessons.length) * 100 : 0;
  return `<div class="reader-sidebar-head">
      <span>课程目录 · ${content.lessons.length} 节</span>
      <button type="button" class="icon-button drawer-close" id="drawer-close" aria-label="关闭目录">${icon('close')}</button>
    </div>
    <nav class="reader-nav-scroll" id="reader-nav" aria-label="六篇章节目录">
      ${content.groups.map(g => {
        const ls = content.lessons.filter(l => l.group === g.id);
        const isOpen = ls.some(l => l.id === activeId);
        return `<details class="nav-group" ${isOpen ? 'open' : ''}>
          <summary>
            <span class="group-number">${esc(g.number)}</span>
            <span>${esc(g.short)}</span>
            ${icon('chevron', 'group-chevron')}
          </summary>
          <div class="nav-lessons">
            ${ls.map(l => {
              const pLab = l.lab ? experiments.find(x => x.id === l.lab) : null;
              return `<div class="nav-lesson-row ${l.id === activeId ? 'active' : ''}">
                <a class="nav-lesson ${l.id === activeId ? 'active' : ''}" href="${navTo(l.id)}" ${l.id === activeId ? 'aria-current="page"' : ''}>
                  <span class="nav-lesson-num">${esc(l.number)}</span>
                  <span>${esc(l.title)}</span>
                  <span class="lesson-dot ${completed.has(l.id) ? 'complete' : ''}" aria-hidden="true"></span>
                </a>
                ${pLab ? `<a class="nav-lab-pill" href="#/lab/${pLab.id}" title="打开 Lab ${esc(pLab.no)} · ${esc(pLab.short)}">L${esc(pLab.no)}</a>` : ''}
              </div>`;
            }).join('')}
          </div>
        </details>`;
      }).join('')}
    </nav>
    <div class="reader-sidebar-foot">
      <div class="reading-progress"><i id="sidebar-progress-bar" style="width:${pct}%"></i></div>
      <span class="progress-caption" id="sidebar-progress-caption">${completed.size} / ${content.lessons.length} 节已读 · 保存在本机</span>
    </div>`;
}

function readerMarkup(id) {
  const lesson = lessonMap.get(id);
  if (!lesson) return notFoundMarkup();
  lastLesson = id;
  try { localStorage.setItem('nanovllm-last', id); } catch {}

  const pos = orderedLessons.findIndex(l => l.id === id);
  const prev = pos > 0 ? orderedLessons[pos - 1] : null;
  const next = pos < orderedLessons.length - 1 ? orderedLessons[pos + 1] : null;
  const group = groupMap.get(lesson.group);
  const labIds = Array.isArray(lesson.labs) && lesson.labs.length ? lesson.labs : (lesson.lab ? [lesson.lab] : []);
  const lessonLabs = labIds.map(lid => experiments.find(x => x.id === lid)).filter(Boolean);
  const validSources = (lesson.sources || []).filter(s => sourceSet.has(s.split(':')[0]));

  const prevLabel = prev
    ? (prev.group === lesson.group ? `← 上一节 · §${prev.number}` : `← 上一篇 · ${groupMap.get(prev.group)?.short || ''} §${prev.number}`)
    : '';
  const nextLabel = next
    ? (next.group === lesson.group ? `下一节 · §${next.number} →` : `下一篇 · ${groupMap.get(next.group)?.short || ''} §${next.number} →`)
    : '';

  return `<div class="drawer-scrim" id="drawer-scrim"></div>
  <div class="reader-layout">
    <aside class="reader-sidebar" id="reader-sidebar" aria-label="章节导航">
      ${renderSidebarNavMarkup(id)}
    </aside>

    <article class="reader">
      <nav class="reader-breadcrumb" aria-label="面包屑导航">
        <a href="#/">目录</a>
        <span class="sep">/</span>
        <a href="${navTo(content.lessons.find(l => l.group === group.id).id)}">第 ${esc(group.number)} 篇 · ${esc(group.title)}</a>
        <span class="sep">/</span>
        <span>§${esc(lesson.number)}</span>
      </nav>

      <header class="reader-heading">
        <div class="reader-head-top">
          <div>
            <span class="reader-kicker">PART ${esc(group.number)} · ${esc(group.roman)} / SECTION ${esc(lesson.number)}</span>
            <span class="reader-kicker-sub">${esc(group.subtitle || group.title)}</span>
          </div>
          <span class="reader-sec-numeral" aria-hidden="true">§${esc(lesson.number)}</span>
        </div>
        <h1>${esc(lesson.title)}</h1>
        ${lesson.subtitle ? `<p class="reader-subtitle">${esc(lesson.subtitle)}</p>` : ''}
        <div class="reader-meta-row">
          <span class="meta-chip is-level">${esc(lesson.level || '核心')}</span>
          <span class="meta-chip">${icon('clock')}约 ${lesson.minutes} 分钟</span>
          ${validSources.slice(0, 4).map(s => {
            const [file, line] = s.split(':');
            const shortName = file.split('/').pop();
            return `<a class="meta-chip is-src" href="#/source/${encodeURI(file)}${line ? `?line=${line}` : ''}" title="在站内查看 ${esc(file)}">${icon('code')}${esc(shortName)}</a>`;
          }).join('')}
        </div>
      </header>

      ${lesson.takeaways?.length ? `<section class="takeaways-card has-reg-marks" aria-label="本节核心要点">
        <div class="takeaways-title">${icon('bookmark')}<span>本节要点 · KEY TAKEAWAYS</span></div>
        <ul>${lesson.takeaways.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </section>` : ''}

      ${lessonLabs.length ? `<div class="inline-labs-row ${lessonLabs.length > 1 ? `is-multi cols-${Math.min(3, lessonLabs.length)}` : ''}">
        ${lessonLabs.map(ex => `<a class="inline-lab" href="#/lab/${ex.id}">
          <span class="inline-lab-icon">${icon('flask')}</span>
          <div>
            <small>LAB ${esc(ex.no)} · 动手验证本节源码</small>
            <strong>${esc(lessonLabs.length > 1 ? ex.short : ex.title)}</strong>
          </div>
          ${icon('arrow')}
        </a>`).join('')}
      </div>` : ''}

      <div class="prose-rail-wrap">
        <div class="prose-conductor" id="prose-conductor" aria-hidden="true"><i></i></div>
        <div class="prose">${markdownToHTML(lesson.markdown)}</div>
      </div>

      <div class="lesson-complete">
        <div>
          <strong>把这一节的收获记下来</strong>
          <p>阅读状态仅保存在当前浏览器本地。</p>
        </div>
        <button type="button" class="button ${completed.has(id) ? '' : 'primary'}" data-complete="${esc(id)}">
          ${icon('check')}${completed.has(id) ? '已读 · 点击取消' : '标记本节已读'}
        </button>
      </div>

      ${ossSupportCardMarkup('reader')}

      <nav class="lesson-pagination" aria-label="上下节导航">
        ${prev ? `<a href="${navTo(prev.id)}"><small>${esc(prevLabel)}</small><strong>${esc(prev.title)}</strong></a>` : '<span></span>'}
        ${next ? `<a class="is-next" href="${navTo(next.id)}"><small>${esc(nextLabel)}</small><strong>${esc(next.title)}</strong></a>` : `<a class="is-next" href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer"><small>继续拓展：训练侧双子星 ↗</small><strong>前往 MiniMind 训练全链路手册</strong></a>`}
      </nav>
    </article>

    <aside class="toc" aria-label="本节目录">
      <span class="eyebrow">ON THIS PAGE</span>
      <nav id="toc-links"></nav>
      <div class="toc-links-foot">
        <a class="toc-labs" href="#/labs">${icon('flask')}交互实验室 (${labCount})</a>
        <a class="toc-labs" href="#/source">${icon('code')}源码浏览器 (${srcCount})</a>
        <a class="toc-labs" href="${MINIMIND_SITE_URL}" target="_blank" rel="noopener noreferrer">${icon('external')}MiniMind 训练站</a>
      </div>
    </aside>
  </div>`;
}

function notFoundMarkup() {
  return `<div class="page-wrap">
    <div class="page-intro">
      <span class="eyebrow">404 / PAGE NOT FOUND</span>
      <h1>这页内容还不存在。</h1>
      <p>你可以返回目录，或按 <code>${isMac ? '⌘K' : 'Ctrl+K'}</code> 搜索章节与源码。</p>
    </div>
    <a class="button primary" href="#/">返回目录 ${icon('arrow')}</a>
  </div>`;
}

// ---- Cobalt Blueprint Mermaid Diagrams ----
async function refreshDiagrams(version = renderVersion) {
  const wrappers = [...document.querySelectorAll('.mermaid-diagram[data-source]')];
  if (!wrappers.length) return;
  const request = ++diagramRequest;
  const theme = currentTheme();
  const { default: mermaid } = await import('mermaid');
  if (version !== renderVersion || request !== diagramRequest) return;

  const themeVariables = theme === 'dark'
    ? {
        darkMode: true,
        background: '#151b23',
        primaryColor: '#1a2740',
        primaryTextColor: '#eaeef5',
        primaryBorderColor: '#60a5fa',
        secondaryColor: '#292216',
        secondaryTextColor: '#eaeef5',
        secondaryBorderColor: '#d99b26',
        tertiaryColor: '#152924',
        tertiaryTextColor: '#eaeef5',
        tertiaryBorderColor: '#34d399',
        lineColor: '#7eb2f8',
        textColor: '#eaeef5',
        mainBkg: '#1a2740',
        nodeBorder: '#60a5fa',
        clusterBkg: '#11161f',
        clusterBorder: '#39465c',
        edgeLabelBackground: '#151b23',
        actorBkg: '#1a2740',
        actorBorder: '#60a5fa',
        actorTextColor: '#eaeef5',
        signalColor: '#eaeef5',
        signalTextColor: '#eaeef5',
        noteBkgColor: '#292216',
        noteBorderColor: '#fbbf24',
        noteTextColor: '#eaeef5',
      }
    : {
        darkMode: false,
        background: '#ffffff',
        primaryColor: '#e8efff',
        primaryTextColor: '#141923',
        primaryBorderColor: '#6d92eb',
        secondaryColor: '#fef3e2',
        secondaryTextColor: '#141923',
        secondaryBorderColor: '#d9a45b',
        tertiaryColor: '#e6f4ef',
        tertiaryTextColor: '#141923',
        tertiaryBorderColor: '#5cb596',
        lineColor: '#3b64c9',
        textColor: '#141923',
        mainBkg: '#e8efff',
        nodeBorder: '#6d92eb',
        clusterBkg: '#f7f8fb',
        clusterBorder: '#bac4d6',
        edgeLabelBackground: '#ffffff',
        actorBkg: '#e8efff',
        actorBorder: '#1d4ed8',
        actorTextColor: '#141923',
        signalColor: '#141923',
        signalTextColor: '#141923',
        noteBkgColor: '#fef3e2',
        noteBorderColor: '#b45309',
        noteTextColor: '#141923',
      };

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    fontFamily: '"DM Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    themeVariables,
    flowchart: { htmlLabels: true, useMaxWidth: true, curve: 'basis' },
    sequence: { useMaxWidth: true, wrap: true },
    suppressErrorRendering: true,
  });

  for (const wrapper of wrappers) {
    if (version !== renderVersion || request !== diagramRequest) return;
    try {
      const { svg } = await mermaid.render(`nv-mermaid-${++mermaidCounter}`, wrapper.dataset.source);
      if (!wrapper.isConnected || request !== diagramRequest) return;
      wrapper.innerHTML = svg;
      wrapper.dataset.diagramTheme = theme;
    } catch {
      if (!wrapper.isConnected) return;
      wrapper.innerHTML = `<pre class="diagram-source"><code>${esc(wrapper.dataset.source)}</code></pre>`;
    }
  }
}

window.addEventListener('nanovllm:themechange', () => {
  refreshDiagrams().catch(err => console.error('图表换肤失败', err));
});

// ---- Semantic Callout Transformer ----
const CALLOUT_LABELS = {
  INTUITION: '直觉类比',
  NOTE: '补充说明',
  TIP: '工程建议',
  WARNING: '避坑提示',
  CHECK: '自测检查',
};

function transformCallouts(prose) {
  prose.querySelectorAll('blockquote').forEach(bq => {
    const firstP = bq.firstElementChild;
    if (!firstP || firstP.tagName !== 'P') return;
    const firstNode = firstP.firstChild;
    if (!firstNode || firstNode.nodeType !== Node.TEXT_NODE) return;

    const text = firstNode.textContent;
    const match = text.match(/^\s*\[!(INTUITION|NOTE|TIP|WARNING|CHECK)\](?:[ \t]*([^\n]*))?(?:\n([\s\S]*))?$/i);
    if (!match) return;

    const kind = match[1].toUpperCase();
    const customTitle = (match[2] || '').trim();
    const restText = match[3] ?? '';
    const defaultLabel = CALLOUT_LABELS[kind] || kind;
    const headingText = customTitle
      ? (customTitle.startsWith(defaultLabel) ? customTitle : `${defaultLabel} · ${customTitle}`)
      : defaultLabel;

    if (restText) {
      firstNode.textContent = restText;
    } else {
      firstNode.remove();
      if (firstP.firstChild?.nodeName === 'BR') firstP.firstChild.remove();
      if (!firstP.textContent.trim() && !firstP.children.length) firstP.remove();
    }

    const aside = document.createElement('aside');
    aside.className = `callout callout-${kind.toLowerCase()}`;
    const head = document.createElement('div');
    head.className = 'callout-head';
    head.textContent = headingText;
    const body = document.createElement('div');
    body.className = 'callout-body';
    while (bq.firstChild) body.append(bq.firstChild);
    aside.append(head, body);
    bq.replaceWith(aside);
  });
}

// ---- Lightbox ----
const lightboxModal = document.querySelector('#lightbox-modal');
const lightboxImg = document.querySelector('#lightbox-img');
const lightboxCaption = document.querySelector('#lightbox-caption');
const lightboxOpenRaw = document.querySelector('#lightbox-open-raw');

function openLightbox(src, alt) {
  lightboxImg.src = src;
  lightboxImg.alt = alt || '';
  lightboxCaption.textContent = alt || '图片预览';
  lightboxOpenRaw.href = src;
  lightboxModal.hidden = false;
  document.body.classList.add('modal-open');
  document.querySelector('#lightbox-close').focus();
}

function closeLightbox() {
  if (lightboxModal.hidden) return;
  lightboxModal.hidden = true;
  lightboxImg.src = '';
  if (searchModal.hidden) document.body.classList.remove('modal-open');
}

document.querySelector('#lightbox-close').addEventListener('click', closeLightbox);
lightboxModal.addEventListener('click', e => {
  if (e.target === lightboxModal) closeLightbox();
});

// ---- Decorate Reader Prose ----
async function decorateReader(version, lesson) {
  const prose = document.querySelector('.prose');
  if (!prose) return () => {};

  transformCallouts(prose);

  const headings = [...prose.querySelectorAll('h2, h3')];
  headings.forEach((h, i) => { h.id = `sec-${i}`; });
  const tocNav = document.querySelector('#toc-links');
  if (tocNav) {
    tocNav.innerHTML = headings
      .map(h => `<a class="${h.tagName === 'H3' ? 'toc-h3' : 'toc-h2'}" href="#${h.id}" data-scroll="${h.id}">${esc(h.textContent)}</a>`)
      .join('');
  }

  const meterBar = document.querySelector('#read-meter > i');
  const conductorBar = document.querySelector('#prose-conductor > i');
  const tocLinks = tocNav ? [...tocNav.querySelectorAll('a')] : [];
  const setActiveToc = idx => tocLinks.forEach((a, i) => a.classList.toggle('active', i === idx));
  if (tocLinks.length) setActiveToc(0);

  const onScroll = () => {
    const total = document.documentElement.scrollHeight - innerHeight;
    const pct = total > 0 ? Math.min(100, Math.max(0, (scrollY / total) * 100)) : 0;
    if (meterBar) meterBar.style.width = `${pct}%`;
    if (conductorBar) conductorBar.style.height = `${pct}%`;
    if (headings.length) {
      let active = 0;
      for (let i = 0; i < headings.length; i += 1) {
        if (headings[i].getBoundingClientRect().top <= 116) active = i;
        else break;
      }
      setActiveToc(active);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  prose.querySelectorAll('img').forEach(img => {
    img.loading = 'lazy';
    const alt = img.getAttribute('alt') || '';
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => openLightbox(img.src, alt));
  });

  // Normalize links & repo Python references
  prose.querySelectorAll('a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('https://carljings.top/nanovllm/#/')) {
      a.href = href.slice(href.indexOf('#'));
    } else if (/^https?:/.test(href)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else if (/^(?:nanovllm\/[\w./-]+\.py|example\.py|bench\.py)(?::\d+)?$/.test(href)) {
      const [file, line] = href.split(':');
      if (sourceSet.has(file)) a.href = `#/source/${encodeURI(file)}${line ? `?line=${line}` : ''}`;
    }
  });

  // Auto-link inline backticked Python repo files (exact nano-vllm paths)
  prose.querySelectorAll(':not(pre):not(a) > code').forEach(code => {
    const txt = code.textContent.trim();
    const m = txt.match(/^(nanovllm\/[\w./-]+\.py|example\.py|bench\.py)(?::(\d+))?$/);
    if (!m || !sourceSet.has(m[1])) return;
    const link = document.createElement('a');
    link.className = 'inline-src';
    link.href = `#/source/${encodeURI(m[1])}${m[2] ? `?line=${m[2]}` : ''}`;
    link.title = `在站内查看 ${m[1]}`;
    code.replaceWith(link);
    link.append(code);
  });

  // Table horizontal scroll wrappers
  prose.querySelectorAll('table').forEach(table => {
    const wrap = document.createElement('div');
    wrap.className = 'table-scroll';
    table.before(wrap);
    wrap.append(table);
  });

  // Highlight code blocks + copy button; collect Mermaid diagrams
  const diagrams = [];
  prose.querySelectorAll('pre code').forEach(code => {
    const lang = [...code.classList].find(c => c.startsWith('language-'))?.slice(9) || 'text';
    if (lang === 'mermaid') {
      diagrams.push(code);
      return;
    }
    const rawCode = code.textContent;
    if (lang !== 'text' && hljs.getLanguage(lang)) {
      code.innerHTML = hljs.highlight(rawCode, { language: lang }).value;
      code.classList.add('hljs');
    }
    const pre = code.parentElement;
    const shell = document.createElement('div');
    shell.className = 'code-block';

    const head = document.createElement('div');
    head.className = 'code-block-head';
    const label = document.createElement('span');
    label.className = 'code-lang';
    label.textContent = lang === 'text' ? 'TEXT / FORMULA' : lang.toUpperCase();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-code';
    btn.textContent = '复制';
    btn.setAttribute('aria-label', '复制代码');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawCode);
        btn.textContent = '已复制';
        setTimeout(() => { if (btn.isConnected) btn.textContent = '复制'; }, 1400);
      } catch {
        btn.textContent = '请手动复制';
      }
    });

    head.append(label, btn);
    pre.before(shell);
    shell.append(head, pre);
  });

  diagrams.forEach((code, mIdx) => {
    const plate = document.createElement('figure');
    plate.className = 'mermaid-plate has-reg-marks';
    const head = document.createElement('figcaption');
    head.className = 'mermaid-plate-head';
    head.innerHTML = `<span class="mermaid-fig-no">FIG. ${esc(lesson?.number || '0')}.${mIdx + 1}</span><span class="mermaid-fig-tag">MERMAID TOPOLOGY · 矢量流程图</span>`;
    const wrap = document.createElement('div');
    wrap.className = 'mermaid-diagram';
    wrap.dataset.source = code.textContent;
    const hint = document.createElement('p');
    hint.className = 'diagram-loading';
    hint.textContent = '正在绘制结构图…';
    wrap.append(hint);
    plate.append(head, wrap);
    code.parentElement.replaceWith(plate);
  });
  if (diagrams.length) await refreshDiagrams(version);

  // Lazy-mount inline Distill-style interactive SVG labs (:::lab <id> | <caption>)
  const labCleanups = [];
  const slots = [...prose.querySelectorAll('.inline-lab-slot[data-inline-lab]')];
  let labObserver = null;
  if (slots.length) {
    const hydrateSlot = slot => {
      if (slot.dataset.mounted === '1') return;
      const lid = slot.dataset.inlineLab;
      const ex = experiments.find(x => x.id === lid);
      if (!ex) { slot.remove(); return; }
      slot.dataset.mounted = '1';
      const cap = slot.dataset.inlineCaption || ex.description;
      const fig = document.createElement('figure');
      fig.className = 'inline-lab-figure has-reg-marks';
      fig.innerHTML = `
        <figcaption class="inline-lab-fighead">
          <div class="inline-lab-figmeta">
            <span class="inline-lab-figcode">INTERACTIVE · LAB ${esc(ex.no)}</span>
            <strong>${esc(ex.title)}</strong>
            ${cap ? `<small>${esc(cap)}</small>` : ''}
          </div>
          <div class="inline-lab-figactions">
            <button type="button" class="inline-lab-toggle" aria-expanded="true">收起</button>
            <a class="inline-lab-pop" href="#/lab/${esc(ex.id)}">宽屏独立打开 ↗</a>
          </div>
        </figcaption>
        <div class="inline-lab-body"></div>`;
      slot.replaceWith(fig);
      const body = fig.querySelector('.inline-lab-body');
      const toggleBtn = fig.querySelector('.inline-lab-toggle');
      toggleBtn.addEventListener('click', () => {
        const collapsed = fig.classList.toggle('is-collapsed');
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        toggleBtn.textContent = collapsed ? '展开仪器' : '收起';
      });
      const stop = mountLab(body, lid);
      if (typeof stop === 'function') labCleanups.push(stop);
    };

    if ('IntersectionObserver' in window) {
      labObserver = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (en.isIntersecting) {
            labObserver.unobserve(en.target);
            if (version === renderVersion) hydrateSlot(en.target);
          }
        }
      }, { rootMargin: '320px 0px' });
      slots.forEach(s => {
        const rect = s.getBoundingClientRect();
        if (rect.top < window.innerHeight + 320) hydrateSlot(s);
        else labObserver.observe(s);
      });
    } else {
      slots.forEach(hydrateSlot);
    }
  }

  return () => {
    window.removeEventListener('scroll', onScroll);
    if (labObserver) labObserver.disconnect();
    labCleanups.forEach(fn => { try { fn(); } catch {} });
    if (meterBar) meterBar.style.width = '0%';
  };
}

// ---- ⌘K Command Palette Search ----
const searchModal = document.querySelector('#search-modal');
const searchInput = document.querySelector('#search-input');
const searchResultsEl = document.querySelector('#search-results');
const searchStatEl = document.querySelector('#search-stat');

function highlightMatch(text, query) {
  const safe = esc(text);
  if (!query) return safe;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return safe;
  return `${esc(text.slice(0, idx))}<mark>${esc(text.slice(idx, idx + query.length))}</mark>${esc(text.slice(idx + query.length))}`;
}

function makeSnippet(haystack, query) {
  const idx = haystack.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return haystack.slice(0, 96);
  const start = Math.max(0, idx - 26);
  const end = Math.min(haystack.length, idx + query.length + 66);
  return `${start > 0 ? '…' : ''}${haystack.slice(start, end)}${end < haystack.length ? '…' : ''}`;
}

function renderSearchResults(rawQuery) {
  const q = rawQuery.trim();
  const ql = q.toLowerCase();
  const groups = [];
  searchItems = [];

  if (!q) {
    const quickLessons = content.groups.map(g => content.lessons.find(l => l.group === g.id)).filter(Boolean);
    groups.push({
      label: '六大篇起点',
      items: quickLessons.map(l => ({
        badge: `§${l.number}`,
        title: l.title,
        desc: l.summary || l.subtitle,
        href: navTo(l.id),
      })),
    });
    groups.push({
      label: '热门交互仪器',
      items: ['block-prefix', 'scheduler-cb', 'cuda-graph', 'slot-mapping', 'tp-linear', 'kv-budget']
        .map(id => experiments.find(x => x.id === id))
        .filter(Boolean)
        .map(e => ({
          badge: `LAB ${e.no}`,
          title: e.title,
          desc: e.description,
          href: `#/lab/${e.id}`,
        })),
    });
    searchStatEl.textContent = `${content.lessons.length} 章节 · ${labCount} 实验 · ${srcCount} 源码`;
  } else {
    const matchedLessons = content.lessons
      .map(l => {
        let score = 0;
        if (l.title.toLowerCase().includes(ql)) score += 100;
        if (l.number === q.replace(/^§/, '') || l.id === ql) score += 120;
        if ((l.subtitle || '').toLowerCase().includes(ql)) score += 60;
        if ((l.summary || '').toLowerCase().includes(ql)) score += 45;
        if ((l.searchText || '').toLowerCase().includes(ql)) score += 15;
        return score > 0 ? { l, score } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    if (matchedLessons.length) {
      groups.push({
        label: `精编章节 (${matchedLessons.length})`,
        items: matchedLessons.map(({ l }) => ({
          badge: `§${l.number}`,
          title: l.title,
          desc: (l.summary || '').toLowerCase().includes(ql)
            ? l.summary
            : makeSnippet(l.searchText || l.summary || '', q),
          href: navTo(l.id),
        })),
      });
    }

    const matchedLabs = experiments
      .filter(e => `${e.no} ${e.title} ${e.short} ${e.tag} ${e.description}`.toLowerCase().includes(ql))
      .slice(0, 6);
    if (matchedLabs.length) {
      groups.push({
        label: `交互实验室 (${matchedLabs.length})`,
        items: matchedLabs.map(e => ({
          badge: `LAB ${e.no}`,
          title: e.title,
          desc: e.description,
          href: `#/lab/${e.id}`,
        })),
      });
    }

    const matchedSrc = (content.sources || [])
      .filter(s => `${s.path} ${s.role} ${s.group}`.toLowerCase().includes(ql))
      .slice(0, 6);
    if (matchedSrc.length) {
      groups.push({
        label: `Python 源码 (${matchedSrc.length})`,
        items: matchedSrc.map(s => ({
          badge: 'PY',
          title: s.path,
          desc: s.role,
          href: `#/source/${encodeURI(s.path)}`,
        })),
      });
    }

    const total = matchedLessons.length + matchedLabs.length + matchedSrc.length;
    searchStatEl.textContent = total ? `找到 ${total} 条结果` : '无匹配结果';
  }

  if (!groups.length) {
    searchResultsEl.innerHTML = `<div class="search-empty-state">没有找到与「${esc(q)}」相关的内容，试试 <strong>BlockManager</strong>、<strong>xxhash</strong>、<strong>slot_mapping</strong>、<strong>CUDA Graph</strong> 或 <strong>model_runner.py</strong>。</div>`;
    searchActiveIdx = -1;
    return;
  }

  let idx = 0;
  searchResultsEl.innerHTML = groups.map(grp => `
    <div class="search-group-title">${esc(grp.label)}</div>
    ${grp.items.map(item => {
      const i = idx++;
      searchItems.push(item);
      return `<a class="search-item ${i === 0 ? 'is-active' : ''}" role="option" aria-selected="${i === 0}" data-search-idx="${i}" href="${item.href}">
        <div class="search-item-top">
          <span class="search-item-badge">${esc(item.badge)}</span>
          <strong>${highlightMatch(item.title, q)}</strong>
        </div>
        <p>${highlightMatch(item.desc, q)}</p>
      </a>`;
    }).join('')}
  `).join('');
  searchActiveIdx = 0;
}

function setSearchActive(nextIdx) {
  if (!searchItems.length) return;
  searchActiveIdx = (nextIdx + searchItems.length) % searchItems.length;
  searchResultsEl.querySelectorAll('.search-item').forEach((el, i) => {
    const active = i === searchActiveIdx;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-selected', String(active));
    if (active) el.scrollIntoView({ block: 'nearest' });
  });
}

function openSearch() {
  closeLightbox();
  closeDrawer();
  searchModal.hidden = false;
  document.body.classList.add('modal-open');
  renderSearchResults(searchInput.value);
  requestAnimationFrame(() => {
    searchInput.focus();
    searchInput.select();
  });
}

function closeSearch() {
  if (searchModal.hidden) return;
  searchModal.hidden = true;
  if (lightboxModal.hidden) document.body.classList.remove('modal-open');
}

document.querySelector('#search-trigger').addEventListener('click', openSearch);
document.querySelector('#search-close').addEventListener('click', closeSearch);
searchModal.addEventListener('click', e => {
  if (e.target === searchModal) closeSearch();
});
searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
searchInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    setSearchActive(searchActiveIdx + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setSearchActive(searchActiveIdx - 1);
  } else if (e.key === 'Enter' && searchActiveIdx >= 0 && searchItems[searchActiveIdx]) {
    e.preventDefault();
    const targetHref = searchItems[searchActiveIdx].href;
    closeSearch();
    location.hash = targetHref;
  }
});
searchResultsEl.addEventListener('click', e => {
  if (e.target.closest('.search-item')) closeSearch();
});

// ---- Mobile Reader Sidebar Drawer ----
const drawerToggle = document.querySelector('#drawer-toggle');
function openDrawer() {
  document.body.classList.add('drawer-open');
  drawerToggle.setAttribute('aria-expanded', 'true');
}
function closeDrawer() {
  document.body.classList.remove('drawer-open');
  drawerToggle.setAttribute('aria-expanded', 'false');
}
drawerToggle.addEventListener('click', () => {
  if (document.body.classList.contains('drawer-open')) closeDrawer();
  else openDrawer();
});

// ---- Global Keyboard Shortcuts ----
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (searchModal.hidden) openSearch();
    else closeSearch();
    return;
  }
  if (e.key === 'Escape') {
    if (!lightboxModal.hidden) { closeLightbox(); return; }
    if (!searchModal.hidden) { closeSearch(); return; }
    if (document.body.classList.contains('drawer-open')) { closeDrawer(); return; }
  }
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
    e.preventDefault();
    openSearch();
  }
});

// ---- Delegated Clicks ----
document.querySelector('.skip-link')?.addEventListener('click', e => {
  e.preventDefault();
  const main = document.querySelector('#content');
  main.focus();
  main.scrollIntoView({ block: 'start' });
});

root.addEventListener('click', e => {
  if (e.target.closest('#drawer-scrim') || e.target.closest('#drawer-close')) {
    closeDrawer();
    return;
  }
  if (e.target.closest('#reader-nav a')) {
    closeDrawer();
    return;
  }
  const scrollTrigger = e.target.closest('[data-scroll]');
  if (scrollTrigger) {
    e.preventDefault();
    const targetEl = document.getElementById(scrollTrigger.dataset.scroll);
    targetEl?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
    return;
  }
  const completeBtn = e.target.closest('[data-complete]');
  if (completeBtn) {
    const id = completeBtn.dataset.complete;
    if (completed.has(id)) completed.delete(id);
    else completed.add(id);
    persistCompleted();
    const done = completed.has(id);
    completeBtn.classList.toggle('primary', !done);
    completeBtn.innerHTML = icon('check') + (done ? '已读 · 点击取消' : '标记本节已读');
    const sidebar = document.querySelector('#reader-sidebar');
    if (sidebar) sidebar.innerHTML = renderSidebarNavMarkup(id);
  }
});

// ---- Router & Main Render ----
async function render() {
  cleanup();
  cleanup = () => {};
  closeDrawer();
  closeLightbox();

  const version = ++renderVersion;
  const r = parseRoute();
  const viewType = r.type;
  const activeId = r.id;

  document.body.dataset.view = viewType;
  updateActiveNav(viewType);

  const lesson = lessonMap.get(activeId);
  const experiment = experiments.find(x => x.id === activeId);
  const srcRoute = viewType === 'source' ? parseSourceRoute(location.hash) : null;

  document.title = (
    viewType === 'read' && lesson ? `§${lesson.number} ${lesson.title}`
      : viewType === 'lab' && experiment ? `Lab ${experiment.no} · ${experiment.title}`
      : viewType === 'labs' ? '交互实验室'
      : viewType === 'source' ? (srcRoute.filePath || '源码浏览器')
      : '1,450 行看透推理引擎'
  ) + ' · Nano-vLLM 学习手册';

  const target = document.querySelector('#content');
  if (viewType === 'home') {
    target.innerHTML = homeMarkup();
  } else if (viewType === 'read') {
    target.innerHTML = readerMarkup(activeId);
  } else if (viewType === 'labs') {
    target.innerHTML = labIndexMarkup();
  } else if (viewType === 'lab') {
    target.innerHTML = labPageMarkup(activeId);
  } else if (viewType === 'source') {
    target.innerHTML = srcRoute.filePath ? sourceFileMarkup(srcRoute.filePath, icon) : sourceIndexMarkup(icon);
  } else {
    target.innerHTML = notFoundMarkup();
  }

  window.scrollTo(0, 0);

  if (viewType === 'home') {
    const stopScene = mountHeroScene(document.querySelector('#nv-hero'));
    const stopPage = mountPageMotion(target);
    cleanup = () => { stopScene(); stopPage(); };
  } else if (viewType === 'labs') {
    const onStageFilter = e => {
      const btn = e.target.closest('[data-stage-filter]');
      if (!btn) return;
      const sel = btn.dataset.stageFilter;
      target.querySelectorAll('[data-stage-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      target.querySelectorAll('[data-stage-block]').forEach(sec => {
        sec.hidden = sel !== 'all' && sec.dataset.stageBlock !== sel;
      });
    };
    target.addEventListener('click', onStageFilter);
    cleanup = () => target.removeEventListener('click', onStageFilter);
  } else if (viewType === 'lab' && experiment) {
    cleanup = mountLab(document.querySelector('#active-lab'), activeId);
  } else if (viewType === 'source' && !srcRoute.filePath) {
    cleanup = mountSourceIndex(target);
  }

  const stopContent = cleanup;
  const stopEntrance = mountInterfaceMotion(target, viewType);
  cleanup = () => { stopEntrance(); stopContent(); };

  if (viewType === 'read' && lesson) {
    const stopRead = await decorateReader(version, lesson);
    if (version === renderVersion) {
      const prev = cleanup;
      cleanup = () => { stopRead(); prev(); };
    } else stopRead();
  } else if (viewType === 'source' && srcRoute.filePath) {
    const stopFile = await mountSourceFile(target, srcRoute.filePath, srcRoute.line, () => version === renderVersion);
    if (version === renderVersion) {
      const prev = cleanup;
      cleanup = () => { stopFile(); prev(); };
    } else stopFile();
  }
}

window.addEventListener('hashchange', () => render().catch(showError));

function showError(error) {
  console.error(error);
  document.querySelector('#content').innerHTML = `<div class="page-wrap">
    <div class="page-intro">
      <span class="eyebrow">ERROR</span>
      <h1>这一页暂时没能打开。</h1>
      <p>可以刷新重试，或返回目录继续阅读。</p>
    </div>
    <a class="button primary" href="#/">返回目录</a>
  </div>`;
}

render().catch(showError);

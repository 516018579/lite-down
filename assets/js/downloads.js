import {
  getSettings, patchSettings, applyAppearance, resolveTheme, watchSystemTheme, hasDownloadsApi
} from './settings.js';
import { iconMarkup, hydrateIcons, LOGO_MARK } from './icons.js';
import {
  formatBytes, formatSpeed, formatEta, formatPercent, formatClock, dayBucket, toTimestamp,
  hostOf, basename, fileKind, errorText, isSafeHttpUrl
} from './downloads-utils.js';
import { initI18n } from './i18n.js';

initI18n();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1' || !hasDownloadsApi();
const PREVIEW_THEME = params.get('theme');
const PREVIEW_ACCENT = params.get('accent');
const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
const MB = 1024 * 1024;
const GB = MB * 1024;

const state = {
  settings: null,
  items: [],
  filter: 'all',
  query: '',
  speeds: new Map(),
  lastBytes: new Map(),
  spark: new Array(28).fill(0),
  rowEls: new Map(),
  lastKey: '',
  confirmId: null,
  clearItems: [],
  demoItems: [],
  refreshing: false,
  refreshAgain: false,
  refreshTimer: 0
};

try {
  const savedFilter = sessionStorage.getItem('ld:filter');
  if (['all', 'active', 'complete', 'error'].includes(savedFilter)) state.filter = savedFilter;
} catch { /* ignore */ }

/* ---------- 基础工具 ---------- */

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function displayName(item) {
  return basename(item.filename) || basename(item.url) || '未命名下载';
}

function itemSize(item) {
  if (item.state === 'complete' && Number.isFinite(item.fileSize) && item.fileSize > 0) return item.fileSize;
  if (Number.isFinite(item.totalBytes) && item.totalBytes > 0) return item.totalBytes;
  return Number(item.bytesReceived) || 0;
}

function ratioOf(item) {
  if (item.state === 'complete') return 1;
  if (!Number.isFinite(item.totalBytes) || item.totalBytes <= 0) return null;
  return Math.min(1, Math.max(0, item.bytesReceived / item.totalBytes));
}

function remainingOf(item, speed) {
  const estimate = item.estimatedEndTime;
  if (estimate) {
    const timestamp = estimate instanceof Date ? estimate.getTime() : Date.parse(estimate);
    if (Number.isFinite(timestamp)) return Math.max(0, (timestamp - Date.now()) / 1000);
  }
  const ratio = ratioOf(item);
  if (ratio === null || !speed) return null;
  return Math.max(0, ((item.totalBytes - item.bytesReceived) / speed));
}

function shortError(item) {
  if (!item.error) return '下载中断';
  return errorText(item.error);
}

function toast(message, tone = 'success') {
  const host = $('#toast-host');
  const node = document.createElement('div');
  node.className = 'toast';
  node.dataset.tone = tone;
  const icon = tone === 'error' ? 'alertCircle' : tone === 'info' ? 'info' : 'checkCircle';
  node.innerHTML = `${iconMarkup(icon, { size: 16 })}<span></span>`;
  node.querySelector('span').textContent = message;
  host.appendChild(node);
  while (host.children.length > 3) host.firstElementChild.remove();
  window.setTimeout(() => {
    node.classList.add('is-leaving');
    window.setTimeout(() => node.remove(), 320);
  }, 2800);
}

function updateSpeeds(items, now) {
  let total = 0;
  const alive = new Set();
  for (const item of items) {
    if (item.state !== 'in_progress') continue;
    alive.add(item.id);
    const previous = state.lastBytes.get(item.id);
    let instant = 0;
    if (previous && now > previous.time) {
      instant = Math.max(0, (item.bytesReceived - previous.bytes) / ((now - previous.time) / 1000));
    }
    state.lastBytes.set(item.id, { bytes: item.bytesReceived, time: now });
    const smoothed = state.speeds.get(item.id) || 0;
    const next = instant > 0 ? (smoothed ? smoothed * 0.55 + instant * 0.45 : instant) : smoothed * 0.55;
    state.speeds.set(item.id, next);
    if (!item.paused) total += next;
  }
  for (const id of state.speeds.keys()) {
    if (!alive.has(id)) {
      state.speeds.delete(id);
      state.lastBytes.delete(id);
    }
  }
  return total;
}

/* ---------- 演示数据 ---------- */

function createDemoItems() {
  const now = Date.now();
  return [
    {
      id: 4101, filename: '/Users/kuro/Movies/城市漫游 4K.mp4',
      url: 'https://cdn.vimeo.com/creative/city-walk-4k.mp4', mime: 'video/mp4',
      state: 'in_progress', paused: false, bytesReceived: 812 * MB, totalBytes: 1536 * MB,
      fileSize: 0, startTime: now - 96_000, exists: true
    },
    {
      id: 4102, filename: '/Users/kuro/Downloads/design-language.fig',
      url: 'https://figma.com/files/design-language.fig', mime: 'application/octet-stream',
      state: 'in_progress', paused: true, bytesReceived: 24 * MB, totalBytes: 68 * MB,
      fileSize: 0, startTime: now - 240_000, exists: true
    },
    {
      id: 4103, filename: '/Users/kuro/Downloads/LiteDown-1.0.0.zip',
      url: 'https://github.com/jiuyang/lite-down/releases/download/v1/lite-down.zip', mime: 'application/zip',
      state: 'complete', paused: false, bytesReceived: 18.4 * MB, totalBytes: 18.4 * MB,
      fileSize: 18.4 * MB, startTime: now - 3_600_000, endTime: now - 3_540_000, exists: true
    },
    {
      id: 4104, filename: '/Users/kuro/Music/夜航星.mp3',
      url: 'https://music.163.com/song/media/night-sail.mp3', mime: 'audio/mpeg',
      state: 'complete', paused: false, bytesReceived: 9.2 * MB, totalBytes: 9.2 * MB,
      fileSize: 9.2 * MB, startTime: now - 86_400_000, endTime: now - 86_390_000, exists: true
    },
    {
      id: 4105, filename: '/Users/kuro/Downloads/Adobe-Creative-Cloud.dmg',
      url: 'https://download.adobe.com/pub/adobe/creative-cloud.dmg', mime: 'application/octet-stream',
      state: 'interrupted', paused: false, error: 'NETWORK_FAILED',
      bytesReceived: 220 * MB, totalBytes: 920 * MB, fileSize: 0, startTime: now - 5 * 3600_000,
      exists: false
    },
    {
      id: 4106, filename: '/Users/kuro/Documents/年度报告-2026.pdf',
      url: 'https://example.com/reports/annual-2026.pdf', mime: 'application/pdf',
      state: 'complete', paused: false, bytesReceived: 2.4 * MB, totalBytes: 2.4 * MB,
      fileSize: 2.4 * MB, startTime: now - 3 * 86_400_000, endTime: now - 3 * 86_390_000, exists: true
    }
  ];
}

function advanceDemo() {
  const now = Date.now();
  for (const item of state.demoItems) {
    if (item.state !== 'in_progress' || item.paused) continue;
    const step = item.totalBytes * (0.012 + Math.random() * 0.016);
    item.bytesReceived = Math.min(item.totalBytes, item.bytesReceived + step);
    if (item.bytesReceived >= item.totalBytes) {
      item.state = 'complete';
      item.fileSize = item.totalBytes;
      item.endTime = now;
    }
  }
}

/* ---------- 数据获取 ---------- */

async function fetchItems() {
  if (DEMO) {
    advanceDemo();
    return state.demoItems.map((item) => ({ ...item }));
  }
  const items = await chrome.downloads.search({});
  return (items || []).slice();
}

async function refresh() {
  if (state.refreshing) {
    state.refreshAgain = true;
    return;
  }
  state.refreshing = true;
  try {
    const items = await fetchItems();
    items.sort((a, b) => toTimestamp(b.startTime) - toTimestamp(a.startTime));
    state.items = items;
    updateSpeeds(items, Date.now());
    render();
  } catch (error) {
    console.warn('[Lite Down] 读取下载列表失败', error);
  } finally {
    state.refreshing = false;
    if (state.refreshAgain) {
      state.refreshAgain = false;
      refresh();
    }
  }
}

function scheduleRefresh(delay = 120) {
  clearTimeout(state.refreshTimer);
  state.refreshTimer = window.setTimeout(() => refresh(), delay);
}

/* ---------- 过滤 ---------- */

function matchesFilter(item) {
  if (state.filter === 'active') return item.state === 'in_progress';
  if (state.filter === 'complete') return item.state === 'complete';
  if (state.filter === 'error') return item.state === 'interrupted';
  return true;
}

function matchesQuery(item) {
  if (!state.query) return true;
  const haystack = `${displayName(item)} ${hostOf(item.url)} ${item.url || ''}`.toLowerCase();
  return haystack.includes(state.query);
}

/* ---------- 渲染：列表 ---------- */

function actionButton(action, icon, label, danger = false) {
  return `<button class="icon-btn${danger ? ' icon-btn--danger' : ''}" type="button" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}">${iconMarkup(icon, { size: 16 })}</button>`;
}

function actionsFor(item) {
  const parts = [];
  if (item.state === 'in_progress') {
    parts.push(item.paused
      ? actionButton('resume', 'play', '继续下载')
      : actionButton('pause', 'pause', '暂停下载'));
    parts.push(actionButton('cancel', 'x', '取消下载', true));
    parts.push(actionButton('remove', 'trash', '移除记录', true));
  } else if (item.state === 'interrupted') {
    parts.push(actionButton('retry', 'rotate', '重试下载'));
    if (item.exists !== false) parts.push(actionButton('show', 'folder', '在文件夹中显示'));
    parts.push(actionButton('remove', 'trash', '移除记录', true));
  } else {
    if (item.exists !== false) parts.push(actionButton('show', 'folder', '在文件夹中显示'));
    parts.push(actionButton('remove', 'trash', '移除记录', true));
  }
  return parts.join('');
}

function rowMarkup(item, index) {
  const name = displayName(item);
  const kind = fileKind(name, item.mime);
  const size = itemSize(item);
  const missing = item.exists === false;
  const nameTitle = missing ? '文件已被移动或删除' : name;
  return `<article class="row${missing ? ' row--missing' : ''}" data-id="${item.id}" data-state="${item.state}" role="listitem"${missing ? ' aria-disabled="true"' : ''} style="--i: ${Math.min(index, 12)}">
    <div class="row__file">
      <span class="file-mark" data-kind="${kind.kind}" aria-hidden="true">${iconMarkup(kind.icon, { size: 20 })}</span>
      <div class="row__meta">
        ${item.state === 'complete' && !missing
          ? `<button class="row__name row__name--open" type="button" data-open-id="${item.id}" title="打开文件：${esc(name)}">${esc(name)}</button>`
          : `<div class="row__name${missing ? ' row__name--missing' : ''}" title="${esc(nameTitle)}">${esc(name)}</div>`}
        <div class="row__sub">
          <span class="row__host" title="${esc(item.url || '')}">${esc(hostOf(item.url))}</span>
          <span class="row__dot"></span>
          <span class="row__size" data-role="size">${formatBytes(size)}</span>
          <span class="row__dot"></span>
          <span class="row__state" data-role="state">${missing ? '文件已删除' : kind.label}</span>
        </div>
      </div>
    </div>
    <div class="row__progress">
      <div class="row__numbers">
        <span class="row__percent" data-role="percent">—</span>
        <span class="row__speed" data-role="speed"></span>
      </div>
      <div class="progress" data-role="bar" data-state="running">
        <div class="progress__fill" data-role="fill" style="width: 0%"></div>
      </div>
      <div class="row__eta" data-role="eta"><span></span><span class="row__eta-strong"></span></div>
    </div>
    <div class="row__actions">${actionsFor(item)}</div>
  </article>`;
}

function renderRows(items) {
  const list = $('#download-list');
  const previous = new Set(state.rowEls.keys());
  const groups = new Map();
  for (const item of items) {
    const bucket = dayBucket(item.startTime || item.endTime || Date.now());
    if (!groups.has(bucket.key)) groups.set(bucket.key, { label: bucket.label, items: [] });
    groups.get(bucket.key).items.push(item);
  }

  let index = 0;
  let html = '';
  for (const [key, group] of groups) {
    html += `<div class="group" data-group="${esc(key)}"><span>${esc(group.label)}</span><span class="group__line"></span><span class="group__count">${group.items.length}</span></div>`;
    for (const item of group.items) {
      html += rowMarkup(item, index);
      index += 1;
    }
  }
  list.innerHTML = html;

  state.rowEls.clear();
  for (const row of $$('.row', list)) {
    const id = Number(row.dataset.id);
    if (previous.has(id)) row.style.animation = 'none';
    state.rowEls.set(id, row);
  }
}

function updateRow(row, item) {
  const kind = fileKind(displayName(item), item.mime);
  const ratio = ratioOf(item);
  const speed = state.speeds.get(item.id) || 0;
  const remaining = remainingOf(item, speed);
  row.dataset.state = item.state;

  const nameNode = $('.row__name', row);
  if (nameNode) {
    const missing = item.exists === false;
    row.classList.toggle('row--missing', missing);
    if (missing) row.setAttribute('aria-disabled', 'true');
    else row.removeAttribute('aria-disabled');
    nameNode.textContent = displayName(item);
    nameNode.title = missing ? '文件已被移动或删除' : displayName(item);
  }
  const hostNode = $('.row__host', row);
  if (hostNode) {
    hostNode.textContent = hostOf(item.url);
    hostNode.title = item.url || '';
  }
  const fileMark = $('.file-mark', row);
  if (fileMark) fileMark.dataset.kind = kind.kind;
  const sizeNode = $('[data-role="size"]', row);
  if (sizeNode) sizeNode.textContent = formatBytes(itemSize(item));

  const stateNode = $('[data-role="state"]', row);
  if (stateNode) {
    stateNode.className = 'row__state';
    if (item.exists === false) {
      stateNode.textContent = '文件已删除';
      stateNode.classList.add('row__state--missing');
    } else if (item.state === 'in_progress') {
      stateNode.textContent = item.paused ? '已暂停' : '下载中';
      if (item.paused) stateNode.classList.add('row__state--paused');
    } else if (item.state === 'interrupted') {
      stateNode.textContent = '已中断';
      stateNode.classList.add('row__state--error');
    } else {
      stateNode.textContent = '已完成';
      stateNode.classList.add('row__state--done');
    }
  }

  const percentNode = $('[data-role="percent"]', row);
  const speedNode = $('[data-role="speed"]', row);
  const barNode = $('[data-role="bar"]', row);
  const fillNode = $('[data-role="fill"]', row);
  const etaNode = $('[data-role="eta"]', row);
  const firstSpan = etaNode ? etaNode.querySelector('span') : null;
  const strongSpan = etaNode ? etaNode.querySelector('.row__eta-strong') : null;

  if (percentNode) {
    if (item.state === 'interrupted') percentNode.textContent = '—';
    else if (ratio === null) percentNode.textContent = '—';
    else percentNode.textContent = formatPercent(ratio);
  }

  if (barNode) {
    barNode.dataset.state = item.state === 'interrupted' ? 'error'
      : item.state === 'complete' ? 'done'
        : item.paused ? 'paused' : 'running';
    if (ratio === null && item.state === 'in_progress') barNode.dataset.unknown = 'true';
    else delete barNode.dataset.unknown;
  }
  if (fillNode) fillNode.style.width = `${ratio === null ? 0 : Math.round(ratio * 100)}%`;

  if (speedNode) {
    if (item.state !== 'in_progress') speedNode.textContent = '';
    else if (item.paused) speedNode.textContent = '已暂停';
    else speedNode.textContent = speed > 0 ? formatSpeed(speed) : '连接中…';
  }

  if (firstSpan && strongSpan) {
    strongSpan.textContent = '';
    if (item.state === 'complete') {
      firstSpan.textContent = item.endTime ? `完成于 ${formatClock(item.endTime)}` : '已完成';
      strongSpan.textContent = formatBytes(itemSize(item));
    } else if (item.state === 'interrupted') {
      firstSpan.textContent = shortError(item);
      strongSpan.textContent = item.canResume === false ? '无法续传' : '可重试';
    } else if (item.paused) {
      firstSpan.textContent = '已暂停';
      strongSpan.textContent = item.totalBytes > 0
        ? `${formatBytes(item.bytesReceived)} / ${formatBytes(item.totalBytes)}`
        : formatBytes(item.bytesReceived);
    } else {
      firstSpan.textContent = remaining === null ? '正在估算剩余时间' : `剩余 ${formatEta(remaining)}`;
      strongSpan.textContent = item.totalBytes > 0
        ? `${formatBytes(item.bytesReceived)} / ${formatBytes(item.totalBytes)}`
        : formatBytes(item.bytesReceived);
    }
  }
}

function updateRows(items) {
  for (const item of items) {
    const row = state.rowEls.get(item.id);
    if (row) updateRow(row, item);
  }
}

/* ---------- 渲染：统计与总览 ---------- */

function renderSummary(items) {
  const active = items.filter((item) => item.state === 'in_progress');
  const completed = items.filter((item) => item.state === 'complete');
  const paused = active.filter((item) => item.paused);
  const broken = items.filter((item) => item.state === 'interrupted');
  const totalSpeed = active
    .filter((item) => !item.paused)
    .reduce((sum, item) => sum + (state.speeds.get(item.id) || 0), 0);

  $('#stat-active').textContent = String(active.length);
  $('#stat-active-note').textContent = active.length
    ? (paused.length === active.length ? '全部暂停' : formatSpeed(totalSpeed))
    : '队列空闲';
  $('#stat-complete').textContent = String(completed.length);
  $('#stat-complete-note').textContent = `累计 ${formatBytes(completed.reduce((sum, item) => sum + (item.fileSize || 0), 0))}`;
  $('#stat-paused').textContent = String(paused.length);
  $('#stat-paused-note').textContent = paused.length ? '等待继续' : '没有暂停的任务';
  $('#stat-error').textContent = String(broken.length);
  $('#stat-error-note').textContent = broken.length ? '可以重试' : '一切顺利';

  const dials = active.filter((item) => Number(item.totalBytes) > 0);
  let ratio = 0;
  if (dials.length) {
    const received = dials.reduce((sum, item) => sum + item.bytesReceived, 0);
    const total = dials.reduce((sum, item) => sum + item.totalBytes, 0);
    ratio = total > 0 ? Math.min(1, received / total) : 0;
  }
  const dialPercent = $('#dial-percent');
  const dialLabel = $('#dial-label');
  const dialValue = $('#dial-value');
  if (dialValue) {
    const circumference = 2 * Math.PI * 55;
    dialValue.style.strokeDashoffset = String(circumference * (1 - ratio));
  }
  if (dialPercent) dialPercent.textContent = active.length ? formatPercent(ratio) : '—';
  if (dialLabel) dialLabel.textContent = active.length ? `${active.length} 个任务` : '队列空闲';

  $('#live-speed').textContent = formatSpeed(totalSpeed);
  $('#live-count').textContent = active.length
    ? `${active.length} 个任务进行中${paused.length ? ` · ${paused.length} 个暂停` : ''}`
    : '0 个任务进行中';

  let etaText = '暂无下载';
  if (active.length) {
    if (paused.length === active.length) etaText = '已全部暂停';
    else {
      const remainders = active
        .filter((item) => !item.paused)
        .map((item) => remainingOf(item, state.speeds.get(item.id) || 0))
        .filter((value) => typeof value === 'number' && Number.isFinite(value));
      etaText = remainders.length ? `预计 ${formatEta(Math.max(...remainders))}` : '正在估算';
    }
  }
  $('#live-eta').textContent = etaText;
  const running = active.some((item) => !item.paused);
  $('#live-tag-text').textContent = !active.length ? '待机' : running ? '实时' : '已暂停';
  $('#live-tag')?.classList.toggle('live-tag--idle', !active.length);

  updateSpark(totalSpeed, active.length > 0);
  updateTabs(items);
}

function updateTabCounts(items) {
  const counts = {
    all: items.length,
    active: items.filter((item) => item.state === 'in_progress').length,
    complete: items.filter((item) => item.state === 'complete').length,
    error: items.filter((item) => item.state === 'interrupted').length
  };
  for (const key of Object.keys(counts)) {
    const node = $(`[data-count="${key}"]`);
    if (node) node.textContent = String(counts[key]);
  }
}

function updateTabs(items) {
  updateTabCounts(items);
  for (const button of $$('.library__tabs button')) {
    button.setAttribute('aria-selected', String(button.dataset.filter === state.filter));
  }
}

function updateSpark(totalSpeed, hasActive) {
  const svg = $('.spark');
  if (svg) svg.classList.toggle('is-idle', !hasActive);
  if (!hasActive) {
    $('#spark-line')?.setAttribute('d', '');
    state.spark.fill(0);
    return;
  }
  if (totalSpeed > 0 && state.spark.every((value) => value === 0)) state.spark.fill(totalSpeed);
  state.spark.push(totalSpeed);
  while (state.spark.length > 28) state.spark.shift();
  const max = Math.max(1, ...state.spark) * 1.15;
  const width = 220;
  const points = state.spark.map((value, index) => {
    const x = (index / (state.spark.length - 1)) * width;
    const y = 38 - (value / max) * 30;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${points.join(' L')}`;
  $('#spark-line')?.setAttribute('d', line);
}

/* ---------- 渲染入口 ---------- */

function filteredItems() {
  return state.items.filter((item) => matchesFilter(item) && matchesQuery(item));
}

function render() {
  const filtered = filteredItems();
  const key = filtered.map((item) => [
    item.id, item.state, item.paused ? 1 : 0, item.error || '', item.exists === false ? 0 : 1,
    displayName(item), dayBucket(item.startTime || item.endTime || Date.now()).key
  ].join(':')).join('|') + `|${state.filter}|${state.query}`;

  if (key !== state.lastKey) {
    if (filtered.length) {
      renderRows(filtered);
      updateRows(filtered);
    } else {
      $('#download-list').innerHTML = '';
    }
    state.lastKey = key;
  } else if (filtered.length) {
    updateRows(filtered);
  }

  const empty = $('#empty-state');
  const list = $('#download-list');
  const clearButton = $('#clear-records');
  if (clearButton) {
    clearButton.disabled = !state.items.some((item) => item.state === 'complete' || item.state === 'interrupted');
  }
  const isEmpty = filtered.length === 0;
  list.hidden = isEmpty;
  empty.hidden = !isEmpty;
  if (isEmpty) {
    const titles = {
      all: ['队列是空的', '从浏览器下载任何文件，它会自动出现在这里。'],
      active: ['没有正在进行的下载', '新任务开始后会实时出现在这里。'],
      complete: ['还没有完成的下载', '完成的文件会安静地归档在这里。'],
      error: ['没有中断的任务', '一切顺利，不需要处理。']
    };
    const queryTitle = ['没有匹配的下载', '换个关键词，或清空搜索框再试试。'];
    const [title, copy] = state.query ? queryTitle : titles[state.filter];
    $('#empty-title').textContent = title;
    $('#empty-copy').textContent = copy;
    $('#empty-add').hidden = Boolean(state.query);
  }

  renderSummary(state.items);
}

/* ---------- 操作 ---------- */

async function withButton(button, task) {
  if (!button) return task();
  button.disabled = true;
  try {
    return await task();
  } finally {
    button.disabled = false;
  }
}

function findItem(id) {
  return state.items.find((item) => item.id === id);
}

async function openFile(item) {
  if (!item) return;
  if (item.exists === false) {
    toast('文件已被移动或删除', 'error');
    return;
  }
  if (item.state !== 'complete') return;
  if (DEMO) {
    toast('演示模式不会真的打开文件', 'info');
    return;
  }
  try {
    await chrome.downloads.open(item.id);
  } catch (error) {
    console.warn('[Lite Down] 打开文件失败', error);
    let entry = null;
    let known = false;
    try {
      const rows = await chrome.downloads.search({ id: item.id });
      entry = rows[0] || null;
      known = true;
    } catch { /* 查询失败时按“存在但打不开”处理 */ }
    if (known && (!entry || entry.exists === false)) {
      item.exists = false;
      toast('文件已被移动或删除', 'error');
    } else {
      toast('无法打开文件，请检查系统默认应用', 'error');
    }
    scheduleRefresh(80);
  }
}

async function removeMissingItem(item) {
  if (!item) return;
  if (DEMO) {
    state.demoItems = state.demoItems.filter((entry) => entry.id !== item.id);
    toast('已移除下载记录', 'info');
  } else {
    try {
      await chrome.downloads.erase({ id: item.id });
      toast('已移除下载记录', 'info');
    } catch (error) {
      console.warn('[Lite Down] 移除缺失记录失败', error);
      toast('移除失败，请稍后再试', 'error');
      return;
    }
  }
  state.lastKey = '';
  scheduleRefresh(60);
}

async function handleAction(action, id, button) {
  const item = findItem(id);
  if (!item) return;

  if (action === 'remove' && item.exists === false) {
    await removeMissingItem(item);
    return;
  }

  if (DEMO) {
    if (action === 'pause' || action === 'resume') {
      item.paused = !item.paused;
      toast(item.paused ? '已暂停下载' : '已继续下载', 'info');
    } else if (action === 'cancel') {
      item.state = 'interrupted';
      item.error = 'USER_CANCELED';
      toast('已取消下载', 'info');
    } else if (action === 'retry') {
      item.state = 'in_progress';
      item.paused = false;
      item.error = null;
      item.bytesReceived = Math.min(item.bytesReceived, item.totalBytes * 0.8);
      toast('已重新开始下载', 'info');
    } else if (action === 'show') {
      toast('演示模式：这里会打开下载文件夹', 'info');
    } else if (action === 'remove') {
      openConfirm(item);
    }
    state.lastKey = '';
    render();
    return;
  }

  try {
    await withButton(button, async () => {
      if (action === 'pause') {
        await chrome.downloads.pause(id);
        toast('已暂停下载', 'info');
      } else if (action === 'resume') {
        await chrome.downloads.resume(id);
        toast('已继续下载', 'info');
      } else if (action === 'cancel') {
        await chrome.downloads.cancel(id);
        toast('已取消下载', 'info');
      } else if (action === 'retry') {
        if (!item.url) throw new Error('缺少下载地址');
        await chrome.downloads.download({ url: item.url, conflictAction: 'uniquify', saveAs: false });
        toast('已重新开始下载');
      } else if (action === 'open') {
        await chrome.downloads.open(id);
      } else if (action === 'show') {
        await chrome.downloads.show(id);
      } else if (action === 'remove') {
        openConfirm(item);
      }
    });
  } catch (error) {
    console.warn('[Lite Down] 操作失败', action, error);
    toast(action === 'open' ? '无法打开文件，可能已被移动或删除' : '操作没有完成，请稍后再试', 'error');
  } finally {
    scheduleRefresh(80);
  }
}

function openConfirm(item) {
  const active = item.state === 'in_progress';
  state.confirmId = item.id;
  $('#confirm-title').textContent = active ? '取消并移除记录' : '移除下载记录';
  $('#confirm-copy').textContent = active ? '将取消下载并移除记录：' : '将从列表中移除：';
  $('#confirm-tail').textContent = active ? '。' : '。仅删除记录不会动到磁盘上的文件。';
  $('#confirm-ok').textContent = active ? '取消并移除' : '移除';
  $('#confirm-name').textContent = displayName(item);
  const hasFile = item.state === 'complete' && item.exists !== false;
  $('#confirm-file-wrap').hidden = !hasFile;
  const checkbox = $('#confirm-delete-file');
  checkbox.checked = hasFile && Boolean(state.settings?.deleteFileOnRemove);
  $('#confirm-error').hidden = true;
  $('#confirm-dialog').showModal();
}

async function confirmRemove() {
  const id = state.confirmId;
  if (!id) return;
  const item = findItem(id);
  const active = item?.state === 'in_progress';
  const hasFile = Boolean(item && item.state === 'complete' && item.exists !== false);
  const deleteFile = hasFile && $('#confirm-delete-file').checked;
  const dialog = $('#confirm-dialog');
  const ok = $('#confirm-ok');
  ok.disabled = true;

  try {
    if (DEMO) {
      state.demoItems = state.demoItems.filter((entry) => entry.id !== id);
      toast(active ? '已取消并移除记录' : deleteFile ? '已删除文件并移除记录' : '已移除记录', 'info');
    } else {
      if (active) {
        try { await chrome.downloads.cancel(id); } catch { /* already finished */ }
      }
      if (deleteFile) {
        try {
          await chrome.downloads.removeFile(id);
        } catch (error) {
          toast('文件删除失败，可能已被移动；仅移除记录', 'error');
        }
      }
      await chrome.downloads.erase({ id });
      toast(active ? '已取消并移除记录' : deleteFile ? '已删除文件并移除记录' : '已移除记录', 'info');
    }
    dialog.close();
    state.lastKey = '';
    scheduleRefresh(60);
  } catch (error) {
    const box = $('#confirm-error');
    box.textContent = '移除失败，请稍后再试。';
    box.hidden = false;
  } finally {
    ok.disabled = false;
  }
}

/* ---------- 清除记录 ---------- */

function openClearDialog() {
  const cleared = state.items.filter((item) => item.state === 'complete' || item.state === 'interrupted');
  if (!cleared.length) {
    toast('没有可清除的记录', 'info');
    return;
  }
  state.clearItems = cleared;
  $('#clear-count').textContent = String(cleared.length);
  $('#clear-delete-file').checked = Boolean(state.settings?.deleteFileOnRemove);
  $('#clear-error').hidden = true;
  $('#clear-dialog').showModal();
}

async function confirmClear() {
  const items = state.clearItems;
  if (!items.length) return;
  const ids = items.map((item) => item.id);
  const deleteFile = $('#clear-delete-file').checked;
  const dialog = $('#clear-dialog');
  const ok = $('#clear-ok');
  const errorBox = $('#clear-error');
  ok.disabled = true;
  errorBox.hidden = true;

  try {
    if (DEMO) {
      const removed = new Set(ids);
      state.demoItems = state.demoItems.filter((item) => !removed.has(item.id));
    } else {
      if (deleteFile) {
        for (const item of items) {
          if (item.state !== 'complete' || item.exists === false) continue;
          try { await chrome.downloads.removeFile(item.id); } catch { /* file already gone */ }
        }
      }
      for (const id of ids) {
        await chrome.downloads.erase({ id });
      }
    }
    dialog.close();
    state.lastKey = '';
    toast(deleteFile ? `已清除 ${ids.length} 条记录及对应文件` : `已清除 ${ids.length} 条记录`, 'info');
    scheduleRefresh(60);
  } catch (error) {
    console.warn('[Lite Down] 清除记录失败', error);
    errorBox.textContent = '清除没有完成，请稍后再试。';
    errorBox.hidden = false;
  } finally {
    ok.disabled = false;
  }
}

/* ---------- 新增下载 ---------- */

function sanitizeFilename(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const base = trimmed.split(/[\\/]/).filter(Boolean).pop() || '';
  return base.replace(/[<>:"|?*\u0000-\u001f]/g, '_').slice(0, 160);
}

function openAddDialog() {
  const form = $('#add-form');
  form.reset();
  $('#add-error').hidden = true;
  const dialog = $('#add-dialog');
  if (!dialog.open) dialog.showModal();
  window.setTimeout(() => $('#add-url').focus(), 60);
}

async function submitAdd(event) {
  event.preventDefault();
  const url = $('#add-url').value.trim();
  const name = sanitizeFilename($('#add-name').value);
  const errorBox = $('#add-error');
  const submit = $('#add-submit');

  if (!isSafeHttpUrl(url)) {
    errorBox.textContent = '请填写以 http:// 或 https:// 开头的有效地址。';
    errorBox.hidden = false;
    $('#add-url').focus();
    return;
  }

  submit.disabled = true;
  try {
    if (DEMO) {
      const id = Date.now();
      state.demoItems.unshift({
        id,
        filename: `/Users/kuro/Downloads/${name || basename(url) || 'download.bin'}`,
        url,
        mime: '',
        state: 'in_progress',
        paused: false,
        bytesReceived: 0,
        totalBytes: 42 * MB,
        fileSize: 0,
        startTime: Date.now(),
        exists: true
      });
      toast('已加入演示队列', 'info');
    } else {
      await chrome.downloads.download({
        url,
        ...(name ? { filename: name } : {}),
        conflictAction: 'uniquify',
        saveAs: false
      });
      toast('已开始下载');
    }
    $('#add-dialog').close();
    state.lastKey = '';
    scheduleRefresh(60);
  } catch (error) {
    console.warn('[Lite Down] 新增下载失败', error);
    errorBox.textContent = '浏览器拒绝了这次下载，请检查地址或服务器是否允许直链。';
    errorBox.hidden = false;
  } finally {
    submit.disabled = false;
  }
}

/* ---------- 外观 ---------- */

async function syncThemeButtons() {
  for (const button of $$('.theme-switch__btn')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeValue === state.settings.theme));
  }
}

async function setTheme(theme) {
  state.settings = await patchSettings({ theme });
  applyAppearance(state.settings);
  if (PREVIEW_THEME) document.documentElement.dataset.theme = resolveTheme(PREVIEW_THEME);
  if (PREVIEW_ACCENT) document.documentElement.dataset.accent = PREVIEW_ACCENT;
  syncThemeButtons();
}

async function bootAppearance() {
  state.settings = await getSettings();
  applyAppearance(state.settings);
  if (PREVIEW_THEME) document.documentElement.dataset.theme = resolveTheme(PREVIEW_THEME);
  if (PREVIEW_ACCENT) document.documentElement.dataset.accent = PREVIEW_ACCENT;
  syncThemeButtons();
  watchSystemTheme(() => {
    if (state.settings?.theme !== 'auto') return;
    applyAppearance(state.settings);
    if (PREVIEW_THEME) document.documentElement.dataset.theme = resolveTheme(PREVIEW_THEME);
    if (PREVIEW_ACCENT) document.documentElement.dataset.accent = PREVIEW_ACCENT;
  });
}

/* ---------- 事件绑定 ---------- */

function bindEvents() {
  for (const button of $$('.theme-switch__btn')) {
    button.addEventListener('click', () => setTheme(button.dataset.themeValue));
  }

  for (const button of $$('.library__tabs button')) {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter;
      try { sessionStorage.setItem('ld:filter', state.filter); } catch { /* ignore */ }
      state.lastKey = '';
      render();
    });
  }

  let searchTimer = 0;
  const search = $('#search');
  const onSearch = () => {
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.query = search.value.trim().toLowerCase();
      state.lastKey = '';
      render();
    }, 110);
  };
  search.addEventListener('input', onSearch);
  search.addEventListener('search', onSearch);

  document.addEventListener('keydown', (event) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (event.key === '/' && !typing && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      search.focus();
      search.select();
    }
    if (event.key === 'Escape' && document.activeElement === search && search.value) {
      search.value = '';
      onSearch();
    }
  });

  $('#hero-add').addEventListener('click', openAddDialog);
  $('#add-download').addEventListener('click', openAddDialog);
  $('#empty-add').addEventListener('click', openAddDialog);
  $('#add-form').addEventListener('submit', submitAdd);

  for (const button of $$('[data-close-dialog]')) {
    button.addEventListener('click', () => button.closest('dialog')?.close());
  }
  for (const dialog of $$('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  $('#confirm-ok').addEventListener('click', confirmRemove);
  $('#confirm-dialog').addEventListener('close', () => {
    state.confirmId = null;
    $('#confirm-error').hidden = true;
  });

  $('#clear-records').addEventListener('click', openClearDialog);
  $('#clear-ok').addEventListener('click', confirmClear);
  $('#clear-dialog').addEventListener('close', () => {
    state.clearItems = [];
    $('#clear-error').hidden = true;
  });

  $('#open-folder').addEventListener('click', async () => {
    if (DEMO) { toast('演示模式：这里会打开下载文件夹', 'info'); return; }
    try { await chrome.downloads.showDefaultFolder(); } catch { toast('无法打开下载文件夹', 'error'); }
  });

  $('#download-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button) {
      const row = button.closest('.row');
      const id = Number(row?.dataset.id);
      if (Number.isInteger(id)) handleAction(button.dataset.action, id, button);
      return;
    }
    const name = event.target.closest('[data-open-id]');
    if (!name) return;
    if (state.settings?.doubleClickOpen) return;
    openFile(findItem(Number(name.dataset.openId)));
  });
  $('#download-list').addEventListener('dblclick', (event) => {
    if (!state.settings?.doubleClickOpen) return;
    const name = event.target.closest('[data-open-id]');
    if (!name) return;
    openFile(findItem(Number(name.dataset.openId)));
  });

  if (!DEMO && chrome.downloads?.onCreated) {
    chrome.downloads.onCreated.addListener(() => scheduleRefresh(100));
    chrome.downloads.onChanged.addListener(() => scheduleRefresh(180));
    chrome.downloads.onErased.addListener(() => scheduleRefresh(60));
  }

  if (!DEMO && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local' || !changes.settings) return;
      state.settings = await getSettings();
      applyAppearance(state.settings);
      syncThemeButtons();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}

/* ---------- 启动 ---------- */

async function boot() {
  $('#logo-mark').innerHTML = LOGO_MARK;
  hydrateIcons(document);
  const manifest = typeof chrome !== 'undefined' ? chrome.runtime?.getManifest?.() : null;
  const version = manifest?.version || '1.6.5';
  if ($('#app-version')) $('#app-version').textContent = `v${version}`;
  document.querySelectorAll('[data-version]').forEach((node) => { node.textContent = version; });

  if (state.filter !== 'all') {
    for (const button of $$('.library__tabs button')) {
      button.setAttribute('aria-selected', String(button.dataset.filter === state.filter));
    }
  }

  const hint = $('#shortcut-hint');
  if (hint) hint.textContent = 'Ctrl J';

  if (DEMO) {
    state.demoItems = createDemoItems();
    $('#demo-banner').hidden = false;
    $('#hero-hint-text').textContent = '演示数据 · 仅用于预览';
  }

  await bootAppearance();
  bindEvents();

  if (!DEMO && chrome.runtime?.id) {
    chrome.runtime.sendMessage({ type: 'MANAGER_READY' }).catch(() => {});
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message?.type === 'MANAGER_PING') {
        sendResponse({ ok: true });
      }
    });
  }

  await refresh();
  window.setInterval(() => {
    if (!document.hidden) refresh();
  }, 900);
}

boot();

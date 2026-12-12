import { getSettings, applyAppearance, patchSettings, resolveTheme } from './settings.js';
import { iconMarkup, hydrateIcons, LOGO_MARK } from './icons.js';
import { formatBytes, formatPercent, formatSpeed, formatMoment, toTimestamp, basename, fileKind, hostOf } from './downloads-utils.js';
import { initI18n, t } from './i18n.js';

initI18n();

const $ = (selector, root = document) => root.querySelector(selector);
const EXTENSION = typeof chrome !== 'undefined' && Boolean(chrome.downloads?.search);
const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
const KB = 1024;
const MB = 1024 * 1024;

const state = {
  items: [],
  speeds: new Map(),
  lastBytes: new Map(),
  rowEls: new Map(),
  filter: 'all',
  query: '',
  settings: null,
  refreshing: false,
  refreshAgain: false,
  missing: new Set(),
  pendingDelete: null,
  clearItems: []
};

const demoItems = [
  {
    id: 1, filename: '/Users/kuro/Movies/城市漫游 4K.mp4', url: 'https://cdn.vimeo.com/city.mp4',
    mime: 'video/mp4', state: 'in_progress', paused: false, bytesReceived: 812 * MB,
    totalBytes: 1536 * MB, startTime: Date.now() - 96_000
  },
  {
    id: 2, filename: '/Users/kuro/Downloads/design-language.fig', url: 'https://figma.com/design.fig',
    mime: '', state: 'in_progress', paused: true, bytesReceived: 24 * MB,
    totalBytes: 68 * MB, startTime: Date.now() - 240_000
  },
  {
    id: 3, filename: '/Users/kuro/Downloads/LiteDown-1.0.zip', url: 'https://github.com/lite-down.zip',
    mime: 'application/zip', state: 'complete', paused: false, bytesReceived: 18 * MB,
    totalBytes: 18 * MB, fileSize: 18 * MB, startTime: Date.now() - 3_600_000, endTime: Date.now() - 3_540_000
  },
  {
    id: 4, filename: '/Users/kuro/Downloads/annual-report.pdf', url: 'https://docs.example.com/annual-report.pdf',
    mime: 'application/pdf', state: 'complete', paused: false, bytesReceived: 4.2 * MB,
    totalBytes: 4.2 * MB, fileSize: 4.2 * MB, startTime: Date.now() - 7_200_000, endTime: Date.now() - 7_140_000
  },
  {
    id: 5, filename: '/Users/kuro/Music/field-recording.wav', url: 'https://media.example.com/field-recording.wav',
    mime: 'audio/wav', state: 'interrupted', paused: false, bytesReceived: 128 * MB,
    totalBytes: 340 * MB, error: 'NETWORK_FAILED', startTime: Date.now() - 18_000_000
  },
  {
    id: 6, filename: '/Users/kuro/Downloads/source-map.json', url: 'https://cdn.example.com/source-map.json',
    mime: 'application/json', state: 'complete', paused: false, bytesReceived: 820 * KB,
    totalBytes: 820 * KB, fileSize: 820 * KB, startTime: Date.now() - 86_400_000, endTime: Date.now() - 86_390_000
  }
];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function ratioOf(item) {
  if (item.state === 'complete') return 1;
  if (!item.totalBytes || item.totalBytes <= 0) return null;
  return Math.min(1, Math.max(0, item.bytesReceived / item.totalBytes));
}

function displayName(item) {
  return basename(item.filename) || basename(item.url) || '未命名下载';
}

function isMissing(item) {
  return item.exists === false || state.missing.has(item.id);
}

function statusText(item) {
  if (isMissing(item)) return '文件已不在';
  if (item.state === 'complete') {
    return item.endTime ? `${t('完成')} · ${formatMoment(item.endTime)}` : '完成';
  }
  if (item.state === 'interrupted') return '中断';
  if (item.paused) return '已暂停';
  const ratio = ratioOf(item);
  return ratio === null ? '下载中' : formatPercent(ratio);
}

function progressState(item) {
  if (item.state === 'complete') return 'done';
  if (item.state === 'interrupted') return 'error';
  if (item.paused) return 'paused';
  return 'running';
}

function sizeLabel(item) {
  const bytes = item.state === 'complete' ? (item.fileSize || item.totalBytes) : item.bytesReceived;
  return bytes ? formatBytes(bytes) : '';
}

function speedLabel(item) {
  if (item.state !== 'in_progress' || item.paused) return '';
  const speed = state.speeds.get(item.id) || 0;
  return speed > 0 ? formatSpeed(speed) : '连接中…';
}

function hostLabel(item) {
  return hostOf(item.url) || '本地文件';
}

function actionSignature(item) {
  return `${item.state}:${item.paused ? 1 : 0}:${isMissing(item) ? 0 : 1}`;
}

function actionButton(action, icon, label, danger = false) {
  return `<button class="popup-item__action" type="button" data-action="${action}"${danger ? ' data-danger="true"' : ''} title="${label}" aria-label="${label}">${iconMarkup(icon, { size: 14 })}</button>`;
}

function rowActions(item) {
  const remove = actionButton('remove', 'trash', '删除下载', true);
  if (item.state === 'complete') {
    return (isMissing(item) ? '' : actionButton('show', 'folder', '在文件夹中显示')) + remove;
  }
  if (item.state === 'interrupted') {
    return actionButton('retry', 'rotate', '重新下载')
      + (isMissing(item) ? '' : actionButton('show', 'folder', '在文件夹中显示'))
      + remove;
  }
  return (item.paused
    ? actionButton('resume', 'play', '继续下载')
    : actionButton('pause', 'pause', '暂停下载'))
    + actionButton('cancel', 'x', '取消下载')
    + remove;
}

function rowMarkup(item, index) {
  const kind = fileKind(displayName(item), item.mime);
  const ratio = ratioOf(item);
  const width = ratio === null ? 0 : Math.round(ratio * 100);
  const name = escapeHtml(displayName(item));
  const missing = isMissing(item);
  const speed = speedLabel(item);
  const classes = `popup-item popup-item--${progressState(item)}${missing ? ' popup-item--missing' : ''}`;
  return `<div class="${classes}" data-id="${item.id}" role="listitem" style="--i: ${index}">
    <button class="popup-item__main" type="button" aria-label="${missing ? '文件已不在' : '打开'} ${name}">
      <span class="popup-item__icon" data-kind="${kind.kind}" aria-hidden="true">${iconMarkup(kind.icon, { size: 16 })}</span>
      <span class="popup-item__body">
        <span class="popup-item__top">
          <span class="popup-item__name">${name}</span>
          <span class="popup-item__meta">${escapeHtml(statusText(item))}</span>
        </span>
        <span class="popup-item__sub">
          <span class="popup-item__host">${escapeHtml(hostLabel(item))}</span>
          <span class="popup-item__stats">
            <span class="popup-item__speed" data-visible="${speed ? 'true' : 'false'}">${escapeHtml(speed)}</span>
            <span class="popup-item__size">${escapeHtml(sizeLabel(item))}</span>
          </span>
        </span>
        <span class="progress popup-item__progress" data-state="${progressState(item)}">
          <span class="progress__fill" style="width: ${width}%"></span>
        </span>
      </span>
    </button>
    <div class="popup-item__actions" role="group" aria-label="操作" data-signature="${actionSignature(item)}">${rowActions(item)}</div>
  </div>`;
}

function updatePopupRow(row, item) {
  const kind = fileKind(displayName(item), item.mime);
  const ratio = ratioOf(item);
  const nextClass = `popup-item popup-item--${progressState(item)}${isMissing(item) ? ' popup-item--missing' : ''}`;
  if (row.className !== nextClass) row.className = nextClass;

  const icon = $('.popup-item__icon', row);
  if (icon && icon.dataset.kind !== kind.kind) {
    icon.dataset.kind = kind.kind;
    icon.innerHTML = iconMarkup(kind.icon, { size: 16 });
  }
  const name = $('.popup-item__name', row);
  if (name) name.textContent = displayName(item);
  const host = $('.popup-item__host', row);
  if (host) host.textContent = hostLabel(item);
  const size = $('.popup-item__size', row);
  if (size) size.textContent = sizeLabel(item);
  const speed = $('.popup-item__speed', row);
  if (speed) {
    const nextSpeed = speedLabel(item);
    if (speed.textContent !== nextSpeed) speed.textContent = nextSpeed;
    const visible = String(Boolean(nextSpeed));
    if (speed.dataset.visible !== visible) speed.dataset.visible = visible;
  }
  const progress = $('.popup-item__progress', row);
  if (progress) {
    const nextState = progressState(item);
    if (progress.dataset.state !== nextState) progress.dataset.state = nextState;
    const fill = $('.progress__fill', progress);
    const width = `${ratio === null ? 0 : Math.round(ratio * 100)}%`;
    if (fill && fill.style.width !== width) fill.style.width = width;
  }
  const meta = $('.popup-item__meta', row);
  if (meta) meta.textContent = statusText(item);
  const main = $('.popup-item__main', row);
  const label = `${isMissing(item) ? '文件已不在' : '打开'} ${displayName(item)}`;
  if (main && main.getAttribute('aria-label') !== label) main.setAttribute('aria-label', label);
  const actions = $('.popup-item__actions', row);
  const signature = actionSignature(item);
  if (actions && actions.dataset.signature !== signature) {
    actions.dataset.signature = signature;
    actions.innerHTML = rowActions(item);
  }
}

function updateSpeeds(items, now) {
  let total = 0;
  for (const item of items) {
    if (item.state !== 'in_progress' || item.paused) {
      state.speeds.set(item.id, 0);
      state.lastBytes.delete(item.id);
      continue;
    }
    const previous = state.lastBytes.get(item.id);
    let speed = 0;
    if (previous && now > previous.time) {
      speed = Math.max(0, (item.bytesReceived - previous.bytes) / ((now - previous.time) / 1000));
    }
    total += speed;
    state.speeds.set(item.id, speed);
    state.lastBytes.set(item.id, { bytes: item.bytesReceived, time: now });
  }
  state.speeds.set('total', total);
  return total;
}

function setText(selector, value) {
  const node = $(selector);
  if (node && node.textContent !== value) node.textContent = value;
}

function matchesFilter(item) {
  if (state.filter === 'active') return item.state === 'in_progress';
  if (state.filter === 'complete') return item.state === 'complete';
  if (state.filter === 'error') return item.state === 'interrupted';
  return true;
}

function matchesQuery(item) {
  const query = state.query.trim().toLowerCase();
  if (!query) return true;
  return `${displayName(item)} ${item.url || ''} ${hostLabel(item)}`.toLowerCase().includes(query);
}

function updateScrollbar() {
  const list = $('#popup-list');
  const bar = $('#popup-scrollbar');
  const thumb = $('#popup-scrollthumb');
  if (!list || !bar || !thumb) return;
  const max = list.scrollHeight - list.clientHeight;
  const scrollable = max > 1 && !list.hidden;
  bar.dataset.visible = String(scrollable);
  if (!scrollable) return;
  const track = bar.clientHeight;
  const height = Math.max(24, Math.round(track * (list.clientHeight / list.scrollHeight)));
  thumb.style.height = `${height}px`;
  const top = (list.scrollTop / max) * Math.max(0, track - height);
  thumb.style.transform = `translateY(${top}px)`;
}

function render() {
  const active = state.items.filter((item) => item.state === 'in_progress');
  const complete = state.items.filter((item) => item.state === 'complete');
  const interrupted = state.items.filter((item) => item.state === 'interrupted');
  const totalSpeed = updateSpeeds(state.items, Date.now());

  // 弹窗与下载页统一按开始时间倒序；不再按状态分组，避免完成/中断任务被挪到末尾。
  const display = state.items.filter((item) => matchesFilter(item) && matchesQuery(item));
  const list = $('#popup-list');
  const empty = $('#popup-empty');

  // 按 id 复用行节点，只增删变化的任务；避免每次状态更新整段 innerHTML 重建造成闪烁。
  const visible = new Set(display.map((item) => item.id));
  for (const [id, row] of state.rowEls) {
    if (!visible.has(id)) {
      row.remove();
      state.rowEls.delete(id);
    }
  }
  display.forEach((item, index) => {
    let row = state.rowEls.get(item.id);
    if (!row) {
      const template = document.createElement('template');
      template.innerHTML = rowMarkup(item, index).trim();
      row = template.content.firstElementChild;
      state.rowEls.set(item.id, row);
    } else {
      row.style.animation = 'none';
    }
    updatePopupRow(row, item);
    if (list.children[index] !== row) list.insertBefore(row, list.children[index] || null);
  });

  list.hidden = display.length === 0;
  empty.hidden = display.length > 0;

  const counts = {
    all: state.items.length,
    active: active.length,
    complete: complete.length,
    error: interrupted.length
  };
  for (const [name, count] of Object.entries(counts)) {
    const node = $(`[data-count="${name}"]`);
    if (node && node.textContent !== String(count)) node.textContent = String(count);
  }
  document.querySelectorAll('.popup__filters button').forEach((button) => {
    button.setAttribute('aria-selected', String(button.dataset.filter === state.filter));
  });

  if (display.length === 0) {
    const copy = state.query.trim()
      ? ['没有匹配的下载', '换个关键词，或清空搜索再试。']
      : {
        all: ['队列很安静', '从网页或管理器里开始下载，任务会落在这里。'],
        active: ['没有下载中的任务', '新任务开始后会出现在这里。'],
        complete: ['还没有完成的下载', '完成的文件会安静地归档在这里。'],
        error: ['没有中断的任务', '一切顺利，不需要处理。']
      }[state.filter];
    setText('#popup-empty-title', copy[0]);
    setText('#popup-empty-copy', copy[1]);
  }

  const ratio = active.length
    ? active.reduce((sum, item) => sum + (ratioOf(item) || 0), 0) / active.length
    : (interrupted.length ? 0 : (complete.length ? 1 : 0));
  const dial = $('#popup-dial');
  if (dial) {
    const offset = String((194.78 * (1 - ratio)).toFixed(2));
    if (dial.style.strokeDashoffset !== offset) dial.style.strokeDashoffset = offset;
  }
  setText('#popup-percent', active.length
    ? formatPercent(ratio)
    : (interrupted.length ? '—' : (complete.length ? '100%' : '—')));

  const paused = active.filter((item) => item.paused).length;

  let speed;
  if (active.length) {
    speed = paused === active.length
      ? `全部暂停 · ${active.length} 项`
      : `${totalSpeed > 0 ? `${formatSpeed(totalSpeed)} · ` : ''}${active.length} 项进行中${paused ? ` · ${paused} 项暂停` : ''}`;
  } else if (interrupted.length) {
    speed = `${interrupted.length} 项中断，打开管理器重试。`;
  } else if (complete.length) {
    speed = `${complete.length} 项已完成 · 记录都在管理器里`;
  } else {
    speed = '按下 Ctrl J，或从网页开始一次下载。';
  }
  setText('#popup-speed', speed);
  setText('#popup-count', state.items.length ? `${state.items.length} 个任务` : '还没有任务');
  setText('#popup-more', display.length === state.items.length
    ? `共 ${state.items.length} 项`
    : `${display.length} / ${state.items.length} 项`);

  const stateChip = $('#popup-state');
  const stateLabel = active.length ? '实时' : (interrupted.length ? '待处理' : (complete.length ? '已完成' : '本地'));
  if (stateChip && stateChip.dataset.label !== stateLabel) {
    stateChip.dataset.label = stateLabel;
    stateChip.innerHTML = `<i aria-hidden="true"></i>${stateLabel}`;
  }
  stateChip?.classList.toggle('popup__chip--accent', active.length > 0);
  stateChip?.classList.toggle('popup__chip--warn', active.length === 0 && interrupted.length > 0);
  stateChip?.classList.toggle('popup__chip--good', active.length === 0 && interrupted.length === 0 && complete.length > 0);

  syncClearButton();
  window.requestAnimationFrame(updateScrollbar);
}

async function fetchItems() {
  if (!EXTENSION) {
    const item = demoItems[0];
    item.bytesReceived = Math.min(item.totalBytes, item.bytesReceived + 9 * MB);
    return demoItems.map((entry) => ({ ...entry }));
  }
  const items = await chrome.downloads.search({});
  return items || [];
}

async function refresh() {
  if (state.refreshing) {
    state.refreshAgain = true;
    return;
  }
  state.refreshing = true;
  try {
    state.items = await fetchItems();
    state.items.sort((a, b) => toTimestamp(b.startTime) - toTimestamp(a.startTime));
    render();
  } catch (error) {
    console.warn('[Lite Down] 弹窗读取失败', error);
  } finally {
    state.refreshing = false;
    if (state.refreshAgain) {
      state.refreshAgain = false;
      refresh();
    }
  }
}

function openManager() {
  if (EXTENSION) {
    try {
      chrome.runtime.sendMessage({ type: 'OPEN_MANAGER' }).catch(() => {});
    } catch { /* ignore */ }
    window.close();
  } else {
    location.href = 'downloads.html?demo=1';
  }
}

function openSettings() {
  if (EXTENSION && chrome.runtime?.openOptionsPage) {
    chrome.runtime.openOptionsPage();
    window.close();
  } else {
    location.href = 'options.html';
  }
}

let toastTimer = 0;

function showToast(message, kind = 'info') {
  const node = $('#popup-toast');
  if (!node) return;
  node.textContent = message;
  node.dataset.kind = kind;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { node.hidden = true; }, 2600);
}

function closeDeleteDialog() {
  const dialog = $('#delete-dialog');
  if (!dialog || dialog.hidden) return;
  const id = state.pendingDelete;
  dialog.hidden = true;
  state.pendingDelete = null;
  document.body.classList.remove('dialog-open');
  if (id !== null) {
    const row = state.rowEls.get(id);
    row?.querySelector('[data-action="remove"]')?.focus();
  }
}

function openDeleteDialog(id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  state.pendingDelete = id;
  const missing = isMissing(item);
  setText('#delete-title', `删除「${displayName(item)}」？`);
  setText('#delete-copy', item.state === 'in_progress'
    ? '正在下载的任务会先被取消，然后从列表中移除。'
    : '记录会从列表移除，文件是否一并删除由你决定。');
  const checkbox = $('#delete-file');
  if (checkbox) {
    checkbox.checked = Boolean(state.settings?.deleteFileOnRemove) && !missing;
    checkbox.disabled = missing;
  }
  setText('#delete-note', missing
    ? '文件已经不在，只会移除下载记录。'
    : '删除本地文件后无法恢复。');
  const dialog = $('#delete-dialog');
  if (dialog) {
    dialog.hidden = false;
    document.body.classList.add('dialog-open');
    window.requestAnimationFrame(() => $('#delete-confirm')?.focus());
  }
}

async function confirmDelete() {
  const id = state.pendingDelete;
  if (id === null) return;
  const item = state.items.find((entry) => entry.id === id);
  const shouldRemoveFile = Boolean($('#delete-file')?.checked) && !isMissing(item || {});
  const button = $('#delete-confirm');
  if (button) button.disabled = true;
  closeDeleteDialog();

  if (!EXTENSION) {
    const index = demoItems.findIndex((entry) => entry.id === id);
    if (index >= 0) demoItems.splice(index, 1);
    state.items = state.items.filter((entry) => entry.id !== id);
    render();
    showToast(shouldRemoveFile ? '已删除记录和文件' : '已删除下载记录');
    if (button) button.disabled = false;
    return;
  }

  let fileFailed = false;
  try {
    if (item?.state === 'in_progress') {
      try { await chrome.downloads.cancel(id); } catch { /* 可能已结束 */ }
    }
    if (shouldRemoveFile) {
      try {
        await chrome.downloads.removeFile(id);
      } catch (error) {
        fileFailed = true;
        console.warn('[Lite Down] 删除文件失败', error);
      }
    }
    await chrome.downloads.erase({ id });
    state.missing.delete(id);
    state.items = state.items.filter((entry) => entry.id !== id);
    render();
    showToast(fileFailed ? '记录已删除，本地文件可能已不存在' : (shouldRemoveFile ? '已删除记录和文件' : '已删除下载记录'));
  } catch (error) {
    console.warn('[Lite Down] 删除记录失败', error);
    showToast('删除没有完成，请稍后再试', 'error');
    refresh();
  } finally {
    if (button) button.disabled = false;
  }
}

function closeClearDialog() {
  const dialog = $('#clear-dialog');
  if (!dialog || dialog.hidden) return;
  dialog.hidden = true;
  state.clearItems = [];
  document.body.classList.remove('dialog-open');
  $('#clear-records')?.focus();
}

function openClearDialog() {
  const cleared = state.items.filter((item) => item.state === 'complete' || item.state === 'interrupted');
  if (!cleared.length) {
    showToast('没有可清除的记录');
    return;
  }
  state.clearItems = cleared;
  setText('#clear-dialog-count', String(cleared.length));
  const checkbox = $('#clear-delete-file');
  if (checkbox) checkbox.checked = Boolean(state.settings?.deleteFileOnRemove);
  const dialog = $('#clear-dialog');
  if (dialog) {
    dialog.hidden = false;
    document.body.classList.add('dialog-open');
    window.requestAnimationFrame(() => $('#clear-confirm')?.focus());
  }
}

async function confirmClear() {
  const items = state.clearItems;
  if (!items.length) return;
  const ids = items.map((item) => item.id);
  const deleteFile = Boolean($('#clear-delete-file')?.checked);
  const button = $('#clear-confirm');
  if (button) button.disabled = true;

  if (!EXTENSION) {
    const removed = new Set(ids);
    for (let index = demoItems.length - 1; index >= 0; index -= 1) {
      if (removed.has(demoItems[index].id)) demoItems.splice(index, 1);
    }
    state.items = state.items.filter((entry) => !removed.has(entry.id));
    closeClearDialog();
    render();
    showToast(deleteFile ? `已清除 ${ids.length} 条记录及对应文件` : `已清除 ${ids.length} 条记录`);
    if (button) button.disabled = false;
    return;
  }

  let failed = 0;
  for (const item of items) {
    if (deleteFile && item.state === 'complete' && !isMissing(item)) {
      try {
        await chrome.downloads.removeFile(item.id);
      } catch (error) {
        console.warn('[Lite Down] 清除文件失败', error);
      }
    }
    try {
      await chrome.downloads.erase({ id: item.id });
      state.missing.delete(item.id);
      state.items = state.items.filter((entry) => entry.id !== item.id);
    } catch (error) {
      failed += 1;
      console.warn('[Lite Down] 清除记录失败', item.id, error);
    }
  }
  closeClearDialog();
  render();
  if (failed) {
    showToast(`已清除 ${ids.length - failed} 条，${failed} 条未能清除`, 'error');
    scheduleRefresh(80);
  } else {
    showToast(deleteFile ? `已清除 ${ids.length} 条记录及对应文件` : `已清除 ${ids.length} 条记录`);
  }
  if (button) button.disabled = false;
}

function syncClearButton() {
  const button = $('#clear-records');
  if (!button) return;
  const count = state.items.filter((item) => item.state === 'complete' || item.state === 'interrupted').length;
  button.disabled = count === 0;
  const countNode = $('#clear-count');
  if (countNode) {
    countNode.textContent = String(count);
    countNode.hidden = count === 0;
  }
  const label = count ? `清除 ${count} 条已完成或已中断的记录` : '没有可清除的记录';
  if (button.getAttribute('aria-label') !== label) {
    button.setAttribute('aria-label', label);
    button.title = label;
  }
}

function syncThemeButton() {
  const button = $('#theme-toggle');
  if (!button || !state.settings) return;
  const effective = resolveTheme(state.settings.theme);
  const target = effective === 'dark' ? 'light' : 'dark';
  button.innerHTML = iconMarkup(effective === 'dark' ? 'sun' : 'moon', { size: 15 });
  const label = `切换到${target === 'dark' ? '深色' : '浅色'}主题`;
  button.title = label;
  button.setAttribute('aria-label', label);
}

async function toggleTheme() {
  const current = state.settings || await getSettings();
  const next = resolveTheme(current.theme) === 'dark' ? 'light' : 'dark';
  try {
    state.settings = await patchSettings({ theme: next });
    applyAppearance(state.settings);
    syncThemeButton();
  } catch (error) {
    console.warn('[Lite Down] 主题切换失败', error);
    showToast('主题切换失败，请稍后再试', 'error');
  }
}

function markMissing(id) {
  state.missing.add(id);
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  item.exists = false;
  const row = state.rowEls.get(id);
  if (row) updatePopupRow(row, item);
}

async function verifyExists(id) {
  if (!EXTENSION) return true;
  try {
    const [entry] = await chrome.downloads.search({ id });
    if (!entry || entry.exists === false) {
      markMissing(id);
      return false;
    }
  } catch { /* 查询失败时继续尝试，由具体操作报错兜底 */ }
  return true;
}

async function openItem(id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  if (isMissing(item)) {
    showToast('文件已被移动或删除', 'error');
    return;
  }
  if (item.state !== 'complete') {
    openManager();
    return;
  }
  if (!EXTENSION) {
    showToast('演示模式：这里会打开文件');
    return;
  }
  if (!(await verifyExists(item.id))) {
    showToast('文件已被移动或删除', 'error');
    return;
  }
  try {
    await chrome.downloads.open(item.id);
    window.setTimeout(() => window.close(), 120);
  } catch (error) {
    console.warn('[Lite Down] 打开文件失败', error);
    if (!(await verifyExists(item.id))) {
      showToast('文件已被移动或删除', 'error');
    } else {
      showToast('无法打开文件，请检查系统默认应用', 'error');
    }
  }
}

function scheduleRefresh(delay = 100) {
  window.setTimeout(() => { refresh(); }, delay);
}

function demoAction(action, item) {
  const source = demoItems.find((entry) => entry.id === item.id);
  const apply = (patch) => {
    Object.assign(item, patch);
    if (source) Object.assign(source, patch);
  };
  if (action === 'pause') {
    apply({ paused: true });
    showToast('已暂停下载');
  } else if (action === 'resume') {
    apply({ paused: false });
    showToast('已继续下载');
  } else if (action === 'cancel') {
    apply({ state: 'interrupted', paused: false, error: 'USER_CANCELED' });
    showToast('已取消下载');
  } else if (action === 'retry') {
    apply({ state: 'in_progress', paused: false, error: null, bytesReceived: Math.min(item.bytesReceived, item.totalBytes * 0.8) });
    showToast('已重新开始下载');
  } else if (action === 'open') {
    showToast('演示模式：这里会打开文件');
  } else if (action === 'show') {
    showToast('演示模式：这里会定位到文件夹');
  }
  render();
}

async function removeMissingRecord(id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  if (!EXTENSION) {
    const index = demoItems.findIndex((entry) => entry.id === id);
    if (index >= 0) demoItems.splice(index, 1);
    state.items = state.items.filter((entry) => entry.id !== id);
    render();
    showToast('已删除下载记录');
    return;
  }
  try {
    await chrome.downloads.erase({ id });
    state.missing.delete(id);
    state.items = state.items.filter((entry) => entry.id !== id);
    render();
    showToast('已删除下载记录');
  } catch (error) {
    console.warn('[Lite Down] 删除缺失记录失败', error);
    showToast('删除没有完成，请稍后再试', 'error');
  }
}

async function handleAction(action, id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;

  if (action === 'remove') {
    if (isMissing(item)) {
      await removeMissingRecord(id);
      return;
    }
    openDeleteDialog(id);
    return;
  }

  if (!EXTENSION) {
    demoAction(action, item);
    return;
  }

  try {
    if (action === 'open') {
      await openItem(id);
      return;
    }
    if (action === 'pause') {
      await chrome.downloads.pause(id);
      showToast('已暂停下载');
    } else if (action === 'resume') {
      await chrome.downloads.resume(id);
      showToast('已继续下载');
    } else if (action === 'cancel') {
      await chrome.downloads.cancel(id);
      showToast('已取消下载');
    } else if (action === 'retry') {
      if (!item.url) throw new Error('缺少下载地址');
      await chrome.downloads.download({ url: item.url, conflictAction: 'uniquify', saveAs: false });
      showToast('已重新开始下载');
    } else if (action === 'show') {
      if (!(await verifyExists(id))) {
        showToast('文件已被移动或删除', 'error');
        return;
      }
      await chrome.downloads.show(id);
      return;
    }
    scheduleRefresh(120);
  } catch (error) {
    console.warn('[Lite Down] 弹窗操作失败', action, error);
    if (action === 'show') {
      markMissing(id);
      showToast('无法定位文件，可能已被移动或删除', 'error');
    } else {
      showToast('操作没有完成，请稍后再试', 'error');
    }
  }
}

async function boot() {
  $('#logo-mark').innerHTML = LOGO_MARK;
  hydrateIcons(document);
  $('#popup-shortcut').textContent = 'Ctrl J';
  const manifest = typeof chrome !== 'undefined' ? chrome.runtime?.getManifest?.() : null;
  setText('#popup-version', `v${manifest?.version || '1.6.4'}`);

  try {
    state.settings = await getSettings();
    applyAppearance(state.settings);
    syncThemeButton();
  } catch { /* keep boot theme */ }

  $('#open-manager').addEventListener('click', openManager);
  $('#open-settings').addEventListener('click', openSettings);
  $('#theme-toggle').addEventListener('click', toggleTheme);
  $('#popup-logo').addEventListener('click', (event) => {
    event.preventDefault();
    openManager();
  });
  $('#popup-list').addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      const row = action.closest('[data-id]');
      if (row) handleAction(action.dataset.action, Number(row.dataset.id));
      return;
    }
    const main = event.target.closest('.popup-item__main');
    if (main) {
      const row = main.closest('[data-id]');
      const item = row ? state.items.find((entry) => entry.id === Number(row.dataset.id)) : null;
      if (item && state.settings?.doubleClickOpen && item.state === 'complete') return;
      if (item) openItem(item.id);
    }
  });
  $('#popup-list').addEventListener('dblclick', (event) => {
    if (!state.settings?.doubleClickOpen) return;
    const main = event.target.closest('.popup-item__main');
    if (!main || event.target.closest('[data-action]')) return;
    const row = main.closest('[data-id]');
    const item = row ? state.items.find((entry) => entry.id === Number(row.dataset.id)) : null;
    if (item?.state === 'complete') openItem(item.id);
  });
  document.querySelectorAll('.popup__filters button').forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter || 'all';
      render();
    });
  });

  const search = $('#popup-search');
  if (search) {
    search.addEventListener('input', () => {
      state.query = search.value;
      render();
    });
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        search.value = '';
        state.query = '';
        render();
        search.blur();
      }
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('#clear-dialog')?.hidden) {
      event.preventDefault();
      closeClearDialog();
      return;
    }
    if (event.key === 'Escape' && !$('#delete-dialog')?.hidden) {
      event.preventDefault();
      closeDeleteDialog();
      return;
    }
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    event.preventDefault();
    search?.focus();
  });

  $('#delete-cancel')?.addEventListener('click', closeDeleteDialog);
  $('#delete-confirm')?.addEventListener('click', confirmDelete);
  $('#delete-dialog')?.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-dialog]')) closeDeleteDialog();
  });

  $('#clear-records')?.addEventListener('click', openClearDialog);
  $('#clear-cancel')?.addEventListener('click', closeClearDialog);
  $('#clear-confirm')?.addEventListener('click', confirmClear);
  $('#clear-dialog')?.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-clear]')) closeClearDialog();
  });

  const list = $('#popup-list');
  list?.addEventListener('scroll', updateScrollbar, { passive: true });
  window.addEventListener('resize', updateScrollbar);
  if (list && 'ResizeObserver' in window) {
    new ResizeObserver(updateScrollbar).observe(list);
  }

  await refresh();
  window.setInterval(refresh, 900);
}

boot();

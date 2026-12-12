import { getSettings } from './assets/js/settings.js';
import { basename, hostOf, errorText } from './assets/js/downloads-utils.js';
import { t } from './assets/js/i18n.js';

const MANAGER_PAGE = 'downloads.html';
const SOUND_PAGE = 'offscreen.html';
const MANAGER_URL = chrome.runtime.getURL(MANAGER_PAGE);
const ICON_URL = chrome.runtime.getURL('assets/img/icon-128.png');

let badgeTimer = 0;
let offscreenCreating = null;

async function applyUiOptions() {
  if (!chrome.downloads || !chrome.downloads.setUiOptions) return;
  const settings = await getSettings();
  try {
    await chrome.downloads.setUiOptions({ enabled: !settings.hideBuiltInUi });
  } catch (error) {
    console.warn('[Lite Down] 无法切换内置下载界面', error);
  }
}

function scheduleBadge() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(refreshBadge, 220);
}

let autoPopupAt = 0;
let autoPopupBusy = false;
let fallbackPopupId = null;

async function openPopup() {
  if (chrome.action?.openPopup) {
    try {
      await Promise.race([
        chrome.action.openPopup(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 600))
      ]);
      return true;
    } catch (error) {
      console.warn('[Lite Down] 无法打开工具栏弹窗，改用独立窗口', error);
    }
  }
  try {
    if (Number.isInteger(fallbackPopupId)) {
      try {
        await chrome.windows.update(fallbackPopupId, { focused: true });
        return true;
      } catch (error) { fallbackPopupId = null; }
    }
    const win = await chrome.windows.create({
      url: chrome.runtime.getURL('popup.html'),
      type: 'popup',
      width: 384,
      height: 600
    });
    fallbackPopupId = Number.isInteger(win?.id) ? win.id : null;
    return true;
  } catch (error) {
    console.warn('[Lite Down] 无法打开独立弹窗', error);
    try {
      chrome.notifications.create('lite-down-popup-failed', {
        type: 'basic',
        iconUrl: ICON_URL,
        title: 'Lite Down',
        message: '无法打开弹窗，请点击浏览器工具栏的 Lite Down 图标。'
      });
    } catch (notifyError) { /* ignore */ }
    return false;
  }
}

async function injectShortcutIntoActiveTabs() {
  if (!chrome.scripting?.executeScript) return;
  try {
    const tabs = await chrome.tabs.query({ active: true });
    await Promise.all(tabs.map(async (tab) => {
      if (tab.id == null || tab.discarded) return;
      if (tab.url && !/^https?:/i.test(tab.url)) return;
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      } catch (error) { /* restricted pages are expected */ }
    }));
  } catch (error) { /* ignore */ }
}

async function maybeAutoOpenPopup() {
  if (autoPopupBusy || Date.now() - autoPopupAt < 1500) return;
  autoPopupBusy = true;
  try {
    const settings = await getSettings();
    if (!settings.autoOpenPopup || !chrome.action?.openPopup) return;
    await chrome.action.openPopup();
    autoPopupAt = Date.now();
  } catch (error) {
    console.warn('[Lite Down] 无法自动打开弹窗', error);
  } finally {
    autoPopupBusy = false;
  }
}

async function refreshBadge() {
  if (!chrome.downloads || !chrome.action) return;
  try {
    const items = await chrome.downloads.search({ state: 'in_progress' });
    const count = items.length;
    const text = count === 0 ? '' : count > 99 ? '99+' : String(count);
    await chrome.action.setBadgeText({ text });
    await chrome.action.setTitle({ title: count ? t('Lite Down · {n} 个下载中', { n: count }) : t('Lite Down · 轻下载') });
  } catch (error) { /* ignore */ }
}

async function openManager() {
  try {
    const stored = await chrome.storage.session.get('managerTabId');
    const id = stored.managerTabId;
    if (Number.isInteger(id)) {
      try {
        const alive = await chrome.tabs.sendMessage(id, { type: 'MANAGER_PING' });
        if (alive && alive.ok) {
          const tab = await chrome.tabs.update(id, { active: true });
          if (tab && Number.isInteger(tab.windowId)) {
            await chrome.windows.update(tab.windowId, { focused: true });
          }
          return;
        }
      } catch (error) { /* tab closed or navigated away */ }
    }
    const tab = await chrome.tabs.create({ url: MANAGER_URL });
    if (tab && Number.isInteger(tab.id)) {
      await chrome.storage.session.set({ managerTabId: tab.id });
    }
  } catch (error) {
    console.warn('[Lite Down] 无法打开管理页', error);
  }
}

async function markOnce(key) {
  try {
    const stored = await chrome.storage.session.get('notified');
    const map = stored.notified && typeof stored.notified === 'object' ? stored.notified : {};
    if (map[key]) return false;
    map[key] = Date.now();
    const keys = Object.keys(map);
    if (keys.length > 200) {
      keys.sort((a, b) => map[a] - map[b]).slice(0, keys.length - 200).forEach((k) => delete map[k]);
    }
    await chrome.storage.session.set({ notified: map });
    return true;
  } catch (error) {
    return true;
  }
}

async function ensureOffscreen() {
  try {
    if (chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) return;
  } catch (error) { /* fall through and try to create */ }

  if (offscreenCreating) {
    await offscreenCreating;
    return;
  }

  offscreenCreating = chrome.offscreen.createDocument({
    url: SOUND_PAGE,
    reasons: ['AUDIO_PLAYBACK'],
    justification: '播放下载完成或中断时的提示音'
  }).catch((error) => {
    /* Another context may have created it between the check and the call. */
    if (!/single offscreen|already/i.test(String(error?.message || error))) throw error;
  });

  try {
    await offscreenCreating;
  } finally {
    offscreenCreating = null;
  }
}

async function playSound(kind) {
  const payload = { target: 'offscreen', type: 'PLAY_SOUND', kind: kind === 'error' ? 'error' : 'complete' };
  try {
    await ensureOffscreen();
    try {
      await chrome.runtime.sendMessage(payload);
    } catch (error) {
      /* The fresh document may still be wiring its listener. */
      await new Promise((resolve) => setTimeout(resolve, 140));
      await chrome.runtime.sendMessage(payload);
    }
  } catch (error) {
    console.warn('[Lite Down] 提示音不可用', error);
  }
}

function shortName(name) {
  const value = String(name || t('未命名文件'));
  return value.length > 72 ? `${value.slice(0, 69)}…` : value;
}

async function showNotification(id, kind, item, name) {
  const notificationId = `ld:${id}`;
  const isComplete = kind === 'complete';
  const buttons = isComplete
    ? [{ title: t('打开文件') }, { title: t('打开 Lite Down') }]
    : [{ title: t('重试下载') }, { title: t('打开 Lite Down') }];
  const title = isComplete ? t('下载完成') : t('下载中断');
  const message = isComplete
    ? `${shortName(name)}\n${formatDownloadSize(item)}`
    : `${shortName(name)}\n${errorText(item.error)}`;

  try {
    await chrome.storage.session.set({
      [`retry:${id}`]: { url: item.url, filename: item.filename, error: item.error || null }
    });
  } catch (error) { /* ignore */ }

  try {
    await chrome.notifications.create(notificationId, {
      type: 'basic',
      iconUrl: ICON_URL,
      title,
      message,
      contextMessage: hostOf(item.url),
      buttons,
      priority: 1,
      silent: true,
      requireInteraction: false
    });
  } catch (error) {
    console.warn('[Lite Down] 通知创建失败', error);
  }
}

function formatDownloadSize(item) {
  if (!Number.isFinite(item.fileSize) || item.fileSize <= 0) return t('已保存');
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = item.fileSize;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) { value /= 1024; index += 1; }
  const digits = index === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(digits)} ${units[index]}`;
}

async function handleFinished(id, state) {
  const settings = await getSettings();
  let item = null;
  try {
    const found = await chrome.downloads.search({ id });
    item = found && found[0];
  } catch (error) { /* ignore */ }
  if (!item) return;

  const name = basename(item.filename) || basename(item.url) || t('未命名文件');

  if (state === 'complete') {
    if (settings.notifyComplete && await markOnce(`notice:${id}`)) {
      await showNotification(id, 'complete', item, name);
    }
    if (settings.soundComplete) playSound('complete');
    return;
  }

  if (item.error === 'USER_CANCELED') return;
  if (settings.notifyError && await markOnce(`notice:${id}`)) {
    await showNotification(id, 'error', item, name);
  }
  if (settings.soundError) playSound('error');
}

async function retryDownload(id) {
  try {
    const key = `retry:${id}`;
    const stored = await chrome.storage.session.get(key);
    const data = stored[key];
    if (!data || !data.url) { openManager(); return; }
    await chrome.downloads.download({ url: data.url, conflictAction: 'uniquify', saveAs: false });
  } catch (error) {
    openManager();
  }
}

async function openDownloadedFile(id) {
  try {
    await chrome.downloads.open(id);
  } catch (error) {
    try { await chrome.downloads.show(id); } catch (showError) { openManager(); }
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  await applyUiOptions();
  await refreshBadge();
  scheduleBadge();
  await injectShortcutIntoActiveTabs();
  if (details.reason === 'install') {
    await openManager();
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await applyUiOptions();
  await refreshBadge();
  await injectShortcutIntoActiveTabs();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.settings) return;
  applyUiOptions();
});

chrome.downloads.onCreated.addListener(() => {
  scheduleBadge();
  maybeAutoOpenPopup();
});

chrome.downloads.onChanged.addListener(async (delta) => {
  if (delta.state) {
    scheduleBadge();
    const state = delta.state.current;
    if (state === 'complete' || state === 'interrupted') {
      await handleFinished(delta.id, state);
    }
  } else if (delta.paused || delta.bytesReceived || delta.error) {
    scheduleBadge();
  }
});

chrome.downloads.onErased.addListener(() => scheduleBadge());

chrome.tabs.onRemoved.addListener(async (tabId) => {
  try {
    const stored = await chrome.storage.session.get('managerTabId');
    if (stored.managerTabId === tabId) {
      await chrome.storage.session.remove('managerTabId');
    }
  } catch (error) { /* ignore */ }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-manager') openManager();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return;

  if (message.type === 'OPEN_POPUP') {
    openPopup();
    return;
  }

  if (message.type === 'OPEN_MANAGER') {
    openManager();
    return;
  }

  if (message.type === 'PREVIEW_SOUND') {
    playSound(message.kind === 'error' ? 'error' : 'complete');
    return;
  }

  if (message.type === 'MANAGER_READY') {
    const tabId = sender.tab && sender.tab.id;
    if (Number.isInteger(tabId)) {
      chrome.storage.session.set({ managerTabId: tabId }).catch(() => {});
    }
    sendResponse({ ok: true });
    return;
  }

  if (message.type === 'GET_SHORTCUT') {
    chrome.commands.getAll().then((commands) => {
      const command = commands.find((item) => item.name === 'open-manager');
      sendResponse({ shortcut: command ? command.shortcut : '' });
    }).catch(() => sendResponse({ shortcut: '' }));
    return true;
  }
});

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  if (!notificationId || !notificationId.startsWith('ld:')) return;
  const id = Number(notificationId.slice(3));
  chrome.notifications.clear(notificationId);
  if (!Number.isInteger(id)) { openManager(); return; }
  if (buttonIndex === 1) { openManager(); return; }

  const stored = await chrome.storage.session.get(`retry:${id}`).catch(() => ({}));
  const data = stored[`retry:${id}`];
  if (data && data.error) retryDownload(id);
  else openDownloadedFile(id);
});

chrome.notifications.onClicked.addListener(async (notificationId) => {
  if (!notificationId || !notificationId.startsWith('ld:')) return;
  const id = Number(notificationId.slice(3));
  chrome.notifications.clear(notificationId);
  if (!Number.isInteger(id)) { openManager(); return; }
  const stored = await chrome.storage.session.get(`retry:${id}`).catch(() => ({}));
  const data = stored[`retry:${id}`];
  if (data && data.error) openManager();
  else openDownloadedFile(id);
});

applyUiOptions();
refreshBadge();

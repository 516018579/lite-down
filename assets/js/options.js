import {
  getSettings, setSettings, patchSettings, applyAppearance, resolveTheme,
  watchSystemTheme, hasDownloadsApi, DEFAULT_SETTINGS
} from './settings.js';
import { hydrateIcons, LOGO_MARK } from './icons.js';
import { initI18n } from './i18n.js';

initI18n();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const params = new URLSearchParams(location.search);
const PREVIEW_THEME = params.get('theme');
const PREVIEW_ACCENT = params.get('accent');
const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
const EXTENSION = hasDownloadsApi();

const state = {
  settings: null,
  tab: 'appearance',
  previewTheme: PREVIEW_THEME,
  previewAccent: PREVIEW_ACCENT,
  commandShortcut: '',
  saveTimer: 0
};

/* ---------- 通用 ---------- */

function toast(message, tone = 'success') {
  const host = $('#toast-host');
  const node = document.createElement('div');
  node.className = 'toast';
  node.dataset.tone = tone;
  const icon = tone === 'error' ? 'alertCircle' : tone === 'info' ? 'info' : 'checkCircle';
  node.innerHTML = `<span class="toast__icon" data-icon="${icon}" data-icon-size="16"></span><span></span>`;
  node.querySelector('span:last-child').textContent = message;
  hydrateIcons(node);
  host.appendChild(node);
  while (host.children.length > 3) host.firstElementChild.remove();
  window.setTimeout(() => {
    node.classList.add('is-leaving');
    window.setTimeout(() => node.remove(), 320);
  }, 2800);
}

function markSaved() {
  const wrap = $('#save-state');
  const text = $('#save-text');
  wrap.classList.add('is-saved');
  text.textContent = '已保存';
  clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(() => {
    wrap.classList.remove('is-saved');
    text.textContent = '自动保存';
  }, 1700);
}

function applyVisual() {
  applyAppearance(state.settings);
  if (state.previewTheme) document.documentElement.dataset.theme = resolveTheme(state.previewTheme);
  if (state.previewAccent) document.documentElement.dataset.accent = state.previewAccent;
}

/* ---------- 界面同步 ---------- */

function syncThemeCards() {
  const active = state.previewTheme || state.settings.theme;
  for (const card of $$('[data-theme-choice]')) {
    card.setAttribute('aria-pressed', String(card.dataset.themeChoice === active));
  }
  for (const button of $$('.theme-switch__btn')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeValue === active));
  }
}

function syncAccents() {
  for (const accent of $$('[data-accent-choice]')) {
    accent.setAttribute('aria-pressed', String(accent.dataset.accentChoice === state.settings.accent));
  }
}

function syncLanguage() {
  for (const button of $$('[data-lang-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.langChoice === state.settings.language));
  }
}

function syncSwitches() {
  for (const control of $$('[data-setting]')) {
    control.setAttribute('aria-checked', String(Boolean(state.settings[control.dataset.setting])));
  }
  $('#delete-note').hidden = !state.settings.deleteFileOnRemove;
}

function updateShortcutStatus() {
  const status = $('#shortcut-status');
  if (!status) return;
  const enabled = Boolean(state.settings.replaceDownloads);
  status.className = `pill ${enabled ? 'pill--good' : 'pill--warn'}`;
  status.innerHTML = `<span class="dot"></span>${enabled ? '已接管' : '已停用'}`;
  const command = $('#shortcut-command');
  if (command) {
    command.textContent = state.commandShortcut
      ? state.commandShortcut.replace(/\s*\+\s*/g, ' + ')
      : (IS_MAC ? '⌥ J' : 'Alt + J');
  }
}

function syncAll() {
  syncThemeCards();
  syncAccents();
  syncLanguage();
  syncSwitches();
  updateShortcutStatus();
}

/* ---------- 设置写入 ---------- */

let saveChain = Promise.resolve();

function commit(patch, options = {}) {
  const task = saveChain.then(() => persistSettings(patch, options));
  saveChain = task.catch(() => {});
  return task;
}

async function persistSettings(patch, { quiet = false } = {}) {
  try {
    state.settings = await patchSettings(patch);
    applyVisual();
    syncAll();
    markSaved();
    if (!quiet && typeof patch.theme === 'string') {
      /* theme changes don't need a toast */
    }
  } catch (error) {
    console.warn('[Lite Down] 保存设置失败', error);
    toast('设置没有保存，请稍后再试', 'error');
    throw error;
  }
}

async function chooseTheme(theme) {
  state.previewTheme = null;
  await commit({ theme });
}

async function chooseAccent(accent) {
  state.previewAccent = null;
  await commit({ accent });
}

async function chooseLanguage(language) {
  if (language === state.settings.language) return;
  await commit({ language });
  location.reload();
}

/* ---------- 快捷键 ---------- */

async function loadShortcut() {
  if (EXTENSION && chrome.commands?.getAll) {
    try {
      const commands = await chrome.commands.getAll();
      const command = commands.find((entry) => entry.name === 'open-manager');
      state.commandShortcut = command?.shortcut || '';
    } catch {
      state.commandShortcut = '';
    }
  }
  updateShortcutStatus();

  const note = $('#shortcut-note');
  if (!note) return;
  if (!EXTENSION) {
    note.textContent = '当前是静态预览；在扩展中可修改备用快捷键。';
  } else if (state.commandShortcut) {
    note.textContent = '备用快捷键已生效；网页内的 Ctrl + J 由页面脚本接管。';
  } else {
    note.textContent = '备用快捷键未设置，可在快捷指令页指定；网页内 Ctrl + J 仍可用。';
  }
}

async function openShortcutSettings() {
  if (!EXTENSION || !chrome.tabs?.create) {
    toast('静态预览中无法打开浏览器的快捷指令页', 'info');
    return;
  }
  try {
    await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  } catch {
    toast('请手动打开 chrome://extensions/shortcuts', 'info');
  }
}

/* ---------- 声音试听 ---------- */

let audioContext = null;

function localPreview(kind) {
  try {
    audioContext = audioContext || new AudioContext({ latencyHint: 'interactive' });
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime + 0.02;
    const master = audioContext.createGain();
    master.gain.value = 0.75;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'error' ? 1200 : 5000;
    master.connect(filter).connect(audioContext.destination);

    const notes = kind === 'error'
      ? [
          { frequency: 196, start: now, duration: 0.24, level: 0.1 },
          { frequency: 146.83, start: now + 0.15, duration: 0.4, level: 0.09 },
          { frequency: 98, start: now + 0.15, duration: 0.5, level: 0.05 }
        ]
      : [
          { frequency: 523.25, start: now, duration: 0.34, level: 0.11 },
          { frequency: 659.25, start: now + 0.075, duration: 0.34, level: 0.1 },
          { frequency: 783.99, start: now + 0.15, duration: 0.42, level: 0.07 },
          { frequency: 1046.5, start: now + 0.245, duration: 0.55, level: 0.08 }
        ];

    for (const item of notes) {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = kind === 'error' ? 'triangle' : 'sine';
      osc.frequency.value = item.frequency;
      gain.gain.setValueAtTime(0.0001, item.start);
      gain.gain.exponentialRampToValueAtTime(item.level, item.start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, item.start + item.duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(item.start);
      osc.stop(item.start + item.duration + 0.05);
    }
  } catch (error) {
    console.warn('[Lite Down] 无法试听提示音', error);
    toast('无法播放提示音', 'error');
  }
}

async function previewSound(kind) {
  if (EXTENSION && chrome.runtime?.sendMessage) {
    try {
      await chrome.runtime.sendMessage({ type: 'PREVIEW_SOUND', kind });
      return;
    } catch {
      /* fall through to local audio */
    }
  }
  localPreview(kind);
}

/* ---------- 标签页 ---------- */

function selectTab(tab, { focus = false } = {}) {
  if (!['appearance', 'behavior'].includes(tab)) return;
  state.tab = tab;
  for (const button of $$('.settings-tab')) {
    const active = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    if (active && focus) button.focus();
  }
  for (const panel of $$('.panel-stack')) {
    panel.hidden = panel.id !== `panel-${tab}`;
  }
  try { sessionStorage.setItem('ld:settings-tab', tab); } catch { /* ignore */ }
  try { history.replaceState(null, '', `#${tab}`); } catch { /* ignore */ }
}

function initTabs() {
  let initial = 'appearance';
  const hash = location.hash.replace('#', '');
  if (hash === 'appearance' || hash === 'behavior') initial = hash;
  else {
    try {
      const saved = sessionStorage.getItem('ld:settings-tab');
      if (saved === 'appearance' || saved === 'behavior') initial = saved;
    } catch { /* ignore */ }
  }
  selectTab(initial);

  for (const button of $$('.settings-tab')) {
    button.addEventListener('click', () => selectTab(button.dataset.tab));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = state.tab === 'appearance' ? 'behavior' : 'appearance';
      selectTab(next, { focus: true });
    });
  }
}

/* ---------- 启动 ---------- */

async function boot() {
  $('#logo-mark').innerHTML = LOGO_MARK;
  hydrateIcons(document);
  const manifest = typeof chrome !== 'undefined' ? chrome.runtime?.getManifest?.() : null;
  const version = manifest?.version || '1.6.3';
  document.querySelectorAll('[data-version]').forEach((node) => { node.textContent = version; });

  state.settings = await getSettings();
  applyVisual();
  syncAll();

  for (const card of $$('[data-theme-choice]')) {
    card.addEventListener('click', () => chooseTheme(card.dataset.themeChoice));
  }
  for (const button of $$('.theme-switch__btn')) {
    button.addEventListener('click', () => chooseTheme(button.dataset.themeValue));
  }
  for (const accent of $$('[data-accent-choice]')) {
    accent.addEventListener('click', () => chooseAccent(accent.dataset.accentChoice));
  }
  for (const button of $$('[data-lang-choice]')) {
    button.addEventListener('click', () => chooseLanguage(button.dataset.langChoice));
  }

  for (const control of $$('[data-setting]')) {
    control.addEventListener('click', async () => {
      const key = control.dataset.setting;
      const next = !state.settings[key];
      control.setAttribute('aria-checked', String(next));
      await commit({ [key]: next }, { quiet: true });
      if (key === 'deleteFileOnRemove' && next) {
        toast('移除完成记录时会默认勾选删除文件', 'info');
      }
      if (key === 'replaceDownloads' && !next) {
        toast('Ctrl + J 的接管已停用', 'info');
      }
    });
  }

  for (const button of $$('[data-preview]')) {
    button.addEventListener('click', () => previewSound(button.dataset.preview === 'error' ? 'error' : 'complete'));
  }

  $('#edit-shortcut').addEventListener('click', openShortcutSettings);
  initTabs();
  await loadShortcut();

  $('#reset-settings').addEventListener('click', () => $('#reset-dialog').showModal());
  $('#reset-confirm').addEventListener('click', async () => {
    try {
      const previousLanguage = state.settings.language;
      state.settings = await setSettings(DEFAULT_SETTINGS);
      state.previewTheme = null;
      state.previewAccent = null;
      applyVisual();
      syncAll();
      markSaved();
      $('#reset-dialog').close();
      if (previousLanguage !== state.settings.language) {
        location.reload();
        return;
      }
      toast('已恢复默认设置');
    } catch (error) {
      toast('恢复失败，请稍后再试', 'error');
    }
  });

  for (const button of $$('[data-close-dialog]')) {
    button.addEventListener('click', () => button.closest('dialog')?.close());
  }
  for (const dialog of $$('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  watchSystemTheme(() => {
    if (state.settings?.theme !== 'auto') return;
    applyVisual();
  });

  if (EXTENSION && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local' || !changes.settings) return;
      const previousLanguage = state.settings?.language;
      state.settings = await getSettings();
      if (previousLanguage && previousLanguage !== state.settings.language) {
        location.reload();
        return;
      }
      applyVisual();
      syncAll();
    });
  }
}

boot();

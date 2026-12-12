/**
 * Lite Down — 设置模型与持久化
 * 同时照顾扩展环境（chrome.storage）与静态预览（localStorage）。
 */

export const STORAGE_KEY = 'settings';

export const ACCENTS = {
  cobalt: { label: '钴蓝', light: '#2f5bff', dark: '#8ba4ff', glow: 'rgba(47, 91, 255, .28)' },
  jade:   { label: '青碧', light: '#0d8f74', dark: '#5ee0c0', glow: 'rgba(13, 143, 116, .26)' },
  ember:  { label: '朱砂', light: '#d94f2b', dark: '#ff9b78', glow: 'rgba(217, 79, 43, .26)' },
  violet: { label: '紫藤', light: '#7448e0', dark: '#b9a1ff', glow: 'rgba(116, 72, 224, .26)' }
};

export const DEFAULT_SETTINGS = Object.freeze({
  /* 外观 */
  theme: 'auto',          // auto | light | dark
  language: 'auto',       // auto | zh | en
  accent: 'cobalt',       // key of ACCENTS
  ambient: true,          // 动态环境光
  motion: true,           // 界面动效

  /* 功能 */
  replaceDownloads: true, // 接管 Ctrl+J / 使用自己的下载页
  hideBuiltInUi: true,    // 隐藏浏览器内置下载界面
  deleteFileOnRemove: false,
  doubleClickOpen: false, // 开启后需双击文件名才打开文件
  autoOpenPopup: false,   // 下载开始时自动打开弹窗
  notifyComplete: true,
  notifyError: true,
  soundComplete: true,
  soundError: true
});

const ENUMS = {
  theme: ['auto', 'light', 'dark'],
  language: ['auto', 'zh', 'en'],
  accent: Object.keys(ACCENTS)
};

const BOOLS = [
  'ambient', 'motion', 'replaceDownloads', 'hideBuiltInUi', 'deleteFileOnRemove', 'doubleClickOpen', 'autoOpenPopup',
  'notifyComplete', 'notifyError', 'soundComplete', 'soundError'
];

export function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const next = { ...DEFAULT_SETTINGS };
  if (ENUMS.theme.includes(source.theme)) next.theme = source.theme;
  if (ENUMS.language.includes(source.language)) next.language = source.language;
  if (ENUMS.accent.includes(source.accent)) next.accent = source.accent;
  for (const key of BOOLS) {
    if (typeof source[key] === 'boolean') next[key] = source[key];
  }
  return next;
}

function hasExtensionStorage() {
  return typeof chrome !== 'undefined' && !!chrome.storage && !!chrome.storage.local;
}

function previewStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export async function getSettings() {
  if (hasExtensionStorage()) {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    return normalizeSettings(stored && stored[STORAGE_KEY]);
  }
  const store = previewStorage();
  if (store) {
    try {
      return normalizeSettings(JSON.parse(store.getItem('ld:settings') || '{}'));
    } catch {
      /* ignore broken preview storage */
    }
  }
  return { ...DEFAULT_SETTINGS };
}

export async function setSettings(next) {
  const settings = normalizeSettings(next);
  if (hasExtensionStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: settings });
  }
  const store = previewStorage();
  if (store) {
    try {
      store.setItem('ld:settings', JSON.stringify(settings));
      store.setItem('ld:theme', settings.theme);
      store.setItem('ld:accent', settings.accent);
      store.setItem('ld:ambient', settings.ambient ? '1' : '0');
      store.setItem('ld:motion', settings.motion ? '1' : '0');
    } catch {
      /* storage may be unavailable */
    }
  }
  return settings;
}

export async function patchSettings(patch) {
  return setSettings({ ...(await getSettings()), ...patch });
}

export function resolveTheme(preference) {
  if (preference === 'light' || preference === 'dark') return preference;
  try {
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** 把设置映射到 <html> 的属性上；所有页面共用。 */
export function applyAppearance(settings, doc = document) {
  const root = doc.documentElement;
  const theme = resolveTheme(settings.theme);
  root.dataset.theme = theme;
  root.dataset.themePref = settings.theme;
  root.dataset.accent = settings.accent;
  root.dataset.ambient = settings.ambient ? 'on' : 'off';
  root.dataset.motion = settings.motion ? 'on' : 'off';
  root.style.colorScheme = theme;
  try {
    if (doc === document) {
      localStorage.setItem('ld:theme', settings.theme);
      localStorage.setItem('ld:accent', settings.accent);
      localStorage.setItem('ld:ambient', settings.ambient ? '1' : '0');
      localStorage.setItem('ld:motion', settings.motion ? '1' : '0');
    }
  } catch {
    /* ignore */
  }
}

/** 监听系统深浅色变化；返回取消函数。 */
export function watchSystemTheme(callback) {
  try {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const handler = () => callback(media.matches ? 'dark' : 'light');
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  } catch {
    return () => {};
  }
}

/** 校验扩展环境；预览页里返回 false。 */
export function hasDownloadsApi() {
  return typeof chrome !== 'undefined' && !!chrome.downloads && !!chrome.downloads.search;
}

export function isExtensionPage() {
  return typeof location !== 'undefined' && location.protocol === 'chrome-extension:';
}

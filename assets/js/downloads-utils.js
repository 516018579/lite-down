/** 下载条目的展示工具，页面与后台共用。 */

import { t, getLang } from './i18n.js';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export function formatBytes(bytes, { decimals } = {}) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), UNITS.length - 1);
  const size = value / Math.pow(1024, index);
  const digits = typeof decimals === 'number' ? decimals : (index === 0 ? 0 : size >= 100 ? 0 : size >= 10 ? 1 : 2);
  return `${size.toFixed(digits)} ${UNITS[index]}`;
}

export function formatSpeed(bytesPerSecond) {
  const value = Number(bytesPerSecond);
  if (!Number.isFinite(value) || value <= 0) return '—';
  return `${formatBytes(value, { decimals: 1 })}/s`;
}

export function formatEta(seconds) {
  const value = Math.round(Number(seconds));
  if (!Number.isFinite(value) || value <= 0) return t('即将完成');
  if (value < 60) return t('约 {n} 秒', { n: value });
  const minutes = Math.floor(value / 60);
  const rest = value % 60;
  if (minutes < 60) return rest ? t('约 {m} 分 {s} 秒', { m: minutes, s: rest }) : t('约 {m} 分', { m: minutes });
  const hours = Math.floor(minutes / 60);
  const min = minutes % 60;
  return min ? t('约 {h} 小时 {m} 分', { h: hours, m: min }) : t('约 {h} 小时', { h: hours });
}

export function formatShortEta(seconds) {
  const value = Math.round(Number(seconds));
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value < 60) return `${value}s`;
  const minutes = Math.floor(value / 60);
  if (minutes < 60) return `${minutes}m ${value % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function formatPercent(ratio) {
  if (!Number.isFinite(ratio)) return '—';
  return `${Math.min(100, Math.max(0, Math.round(ratio * 100)))}%`;
}

export function formatClock(timestamp) {
  if (!timestamp) return '';
  return new Intl.DateTimeFormat(getLang() === 'en' ? 'en-US' : 'zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(timestamp));
}

/** Chrome 的 startTime / endTime 是 ISO 字符串，本地演示数据是毫秒数；统一成可比较、可格式化的时间戳。 */
export function toTimestamp(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function dayBucket(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((start - target) / 86400000);
  if (diff <= 0) return { key: 'today', label: t('今天') };
  if (diff === 1) return { key: 'yesterday', label: t('昨天') };
  if (diff < 7) return { key: 'week', label: t('{n} 天前', { n: diff }) };
  return {
    key: 'earlier',
    label: new Intl.DateTimeFormat(getLang() === 'en' ? 'en-US' : 'zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
  };
}

export function formatMoment(timestamp) {
  if (!timestamp) return '—';
  const bucket = dayBucket(timestamp);
  return `${bucket.label} ${formatClock(timestamp)}`;
}

export function hostOf(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'blob:' || parsed.protocol === 'data:') return t('本地生成');
    return parsed.hostname.replace(/^www\./, '') || parsed.protocol.replace(':', '');
  } catch {
    return t('未知来源');
  }
}

export function basename(path) {
  if (!path) return t('未命名文件');
  const clean = String(path).split(/[?#]/)[0];
  const parts = clean.split(/[\\/]/).filter(Boolean);
  return decodeURIComponent(parts[parts.length - 1] || clean);
}

export function extensionOf(name) {
  const match = /\.([a-z0-9]{1,8})$/i.exec(String(name || '').trim());
  return match ? match[1].toLowerCase() : '';
}

const KIND_BY_EXTENSION = {
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'zst'],
  video: ['mp4', 'mkv', 'mov', 'avi', 'webm', 'flv', 'm4v', 'wmv', 'ts'],
  audio: ['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'opus', 'aiff', 'wma'],
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic', 'avif', 'bmp', 'tiff', 'psd'],
  doc: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv', 'epub', 'pages', 'numbers', 'key', 'rtf'],
  code: ['js', 'mjs', 'ts', 'tsx', 'jsx', 'json', 'html', 'css', 'py', 'java', 'c', 'cpp', 'h', 'go', 'rs', 'sh', 'zip?', 'sql', 'yaml', 'yml', 'toml', 'xml'],
  app: ['exe', 'pkg', 'dmg', 'msi', 'msix', 'apk', 'deb', 'rpm', 'appimage', 'ipa']
};

const KIND_LABELS = {
  archive: '压缩包',
  video: '视频',
  audio: '音频',
  image: '图片',
  doc: '文档',
  code: '代码',
  app: '安装包',
  file: '文件'
};

const KIND_ICONS = {
  archive: 'archive',
  video: 'video',
  audio: 'music',
  image: 'image',
  doc: 'fileText',
  code: 'code',
  app: 'package',
  file: 'fileDownload'
};

export function fileKind(name, mime) {
  const ext = extensionOf(name);
  let kind = 'file';
  for (const [key, list] of Object.entries(KIND_BY_EXTENSION)) {
    if (list.includes(ext)) { kind = key; break; }
  }
  if (kind === 'file' && typeof mime === 'string') {
    if (mime.startsWith('video/')) kind = 'video';
    else if (mime.startsWith('audio/')) kind = 'audio';
    else if (mime.startsWith('image/')) kind = 'image';
    else if (mime.includes('zip') || mime.includes('compressed') || mime.includes('tar')) kind = 'archive';
    else if (mime.includes('pdf') || mime.includes('word') || mime.includes('sheet') || mime.includes('presentation')) kind = 'doc';
  }
  return { kind, label: t(KIND_LABELS[kind]), icon: KIND_ICONS[kind], extension: ext };
}

const ERRORS = {
  NETWORK_FAILED: '网络连接失败',
  NETWORK_TIMEOUT: '网络超时',
  NETWORK_DISCONNECTED: '网络已断开',
  NETWORK_SERVER_DOWN: '服务器无响应',
  NETWORK_INVALID_REQUEST: '无效的下载请求',
  SERVER_FAILED: '服务器返回错误',
  SERVER_NO_RANGE: '服务器不支持断点续传',
  SERVER_BAD_CONTENT: '服务器返回了无法识别的内容',
  SERVER_UNAUTHORIZED: '需要登录或授权',
  SERVER_CERT_PROBLEM: '服务器证书有问题',
  SERVER_FORBIDDEN: '服务器拒绝访问',
  SERVER_UNREACHABLE: '无法连接服务器',
  FILE_FAILED: '写入文件失败',
  FILE_ACCESS_DENIED: '没有写入权限',
  FILE_NO_SPACE: '磁盘空间不足',
  FILE_NAME_TOO_LONG: '文件名过长',
  FILE_TOO_LARGE: '文件过大',
  FILE_VIRUS_INFECTED: '文件被安全软件拦截',
  FILE_TRANSIENT_ERROR: '文件暂时不可写',
  FILE_BLOCKED: '文件被阻止',
  FILE_SECURITY_CHECK_FAILED: '安全检查失败',
  FILE_TOO_SHORT: '内容长度不符',
  FILE_HASH_MISMATCH: '文件校验不通过',
  FILE_SAME_AS_SOURCE: '源文件与目标相同',
  USER_CANCELED: '已取消',
  USER_SHUTDOWN: '浏览器已关闭',
  CRASH: '下载进程意外退出',
  INVALID_URL: '下载地址无效',
  DANGEROUS_FILE: '文件类型可能存在风险'
};

export function errorText(error) {
  if (!error) return t('未知错误');
  return t(ERRORS[error]) || String(error).replace(/_/g, ' ').toLowerCase();
}

export function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
